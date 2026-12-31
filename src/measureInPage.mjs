//功能指引圖之量框(內部模組; 於瀏覽器頁面內執行, 以 page.evaluate(measureInPage, find) 呼叫)
//  規則 R-GC-PAGE-01: 本函式只能用參數與頁面全域, 不得引用模組層識別字; 本模組只放本函式之 export; 不用會被轉譯之語法(展開、??、?.、async)
//find 為 Node 端已檢測並正規化者:
//  { sel: 'css', mode, pad }                第一個可見之符合元素
//  { at: [x, y], minW, minH, mode, pad }     該點之元素往上第一個寬高皆達門檻之祖先
//  { rect: {x1,y1,x2,y2}, pad }              Node 端先以 page.evaluate(find.fn, find.arg) 得出之矩形
//  { union: [find, ...], mode, pad }         各者之聯集(任一成員量不到即整個量不到)
//  mode: 'fit'(取可見內容之聯集, 不含空白, 亦不含被裁切容器遮去之部分) | 'box'(元素之外框); pad: 外擴之像素(只用最外層者)
//    聯集之成員各帶其生效之 mode(未給者於 Node 端已沿用其所屬聯集者)
//回傳 { box: { x1, y1, x2, y2 } }(視窗座標, 已含內距並夾於視窗內, 距視窗邊至少 3) 或 { box: null, why: 'selector' | 'none' | 'empty' }
function measureInPage(find) {
    let VW = window.innerWidth
    let VH = window.innerHeight
    let why = 'none'
    let toR = function(r) {
        return { x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }
    }
    let vis = function(e) {
        let cs = getComputedStyle(e)
        let r = e.getBoundingClientRect()
        return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && r.width > 0 && r.height > 0
    }
    let uni = function(rs) {
        let a = null
        for (let i = 0; i < rs.length; i++) {
            let b = rs[i]
            a = a ? { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) } : b
        }
        return a
    }
    let clipV = function(r) {
        return r ? { x1: Math.max(0, r.x1), y1: Math.max(0, r.y1), x2: Math.min(VW, r.x2), y2: Math.min(VH, r.y2) } : null
    }
    //外層 svg 之版面寬高(未縮放, 含內距與邊框): 沒有 offsetWidth、offsetHeight, 由計算樣式得出(content-box 者之 width、height 不含內距與邊框)
    let sizeOfSvg = function(cs) {
        let sum = function(ks) {
            return ks.reduce(function(s, k) {
                return s + (parseFloat(cs[k]) || 0)
            }, 0)
        }
        let inner = cs.boxSizing === 'border-box'
        return {
            w: sum(inner ? ['width'] : ['width', 'paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']),
            h: sum(inner ? ['height'] : ['height', 'paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']),
        }
    }
    //元素之裁切資訊(每元素只算一次): box 為其 overflow 或 contain 之 paint 裁切之範圍(內距框, 不含捲軸; 逐軸, 不裁切之軸為無限)或 null;
    //  pos 為其定位方式('absolute'、'fixed' 或 ''); abs、fix 為其是否為絕對定位、固定定位之後代之包含塊
    let infos = new Map()
    let infoOf = function(e) {
        let v = infos.get(e)
        if (v) {
            return v
        }
        let cs = getComputedStyle(e)
        let flat = cs.display === 'inline' || cs.display === 'contents'
        let isSvg = e.tagName.toLowerCase() === 'svg' && !e.ownerSVGElement
        //overflow 與 contain 不適用於行內(非置換)元素、不產生框者、表格之列與欄, 以及 svg 內之元素
        let use = isSvg || (!(e instanceof SVGElement) && !flat && !/^table-(row|column|header|footer)/.test(cs.display))
        //contain 之 paint(含 content、strict)與 content-visibility: auto 於 overflow 為 visible 時亦裁切兩軸
        let cp = use && (/paint|strict|content/.test(cs.contain) || cs.contentVisibility === 'auto')
        let cx = cp || (use && cs.overflowX !== 'visible')
        let cy = cp || (use && cs.overflowY !== 'visible')
        let box = null
        if (cx || cy) {
            let r = e.getBoundingClientRect()
            //clientLeft、clientWidth 等為未縮放之值, 依外框之比例換算
            let sz = isSvg ? sizeOfSvg(cs) : { w: e.offsetWidth, h: e.offsetHeight }
            let kx = sz.w > 0 ? r.width / sz.w : 1
            let ky = sz.h > 0 ? r.height / sz.h : 1
            let x1 = r.left + e.clientLeft * kx
            let y1 = r.top + e.clientTop * ky
            box = { x1: cx ? x1 : -Infinity, y1: cy ? y1 : -Infinity, x2: cx ? x1 + e.clientWidth * kx : Infinity, y2: cy ? y1 + e.clientHeight * ky : Infinity }
        }
        let fix = !flat && ([cs.transform, cs.translate, cs.rotate, cs.scale, cs.perspective, cs.filter, cs.backdropFilter].some(function(s) {
            return !!s && s !== 'none'
        }) || /transform|translate|rotate|scale|perspective|filter/.test(cs.willChange) || /paint|layout|strict|content/.test(cs.contain) || cs.contentVisibility === 'auto')
        let pos = cs.display !== 'contents' && (cs.position === 'absolute' || cs.position === 'fixed') ? cs.position : ''
        v = { box, pos, fix, abs: fix || (cs.display !== 'contents' && cs.position !== 'static') }
        infos.set(e, v)
        return v
    }
    //矩形 r 扣除 root 以內會裁切它之祖先所遮去者: e 為該矩形之元素(文字則為其所在元素, own 為 true, 該元素本身亦裁切其文字);
    //  絕對、固定定位者只受其包含塊以上之祖先裁切, 其間之祖先略過; root 本身另以外框計
    let clipA = function(r, e, own, root) {
        let c = r
        let need = own ? '' : infoOf(e).pos
        let a = own ? e : e.parentElement
        while (a && a !== root) {
            let v = infoOf(a)
            if (need === '' || (need === 'absolute' ? v.abs : v.fix)) {
                if (v.box) {
                    c = { x1: Math.max(c.x1, v.box.x1), y1: Math.max(c.y1, v.box.y1), x2: Math.min(c.x2, v.box.x2), y2: Math.min(c.y2, v.box.y2) }
                }
                need = v.pos
            }
            a = a.parentElement
        }
        return c
    }
    //可見內容之聯集: 文字、替換元素(圖片、svg、canvas、輸入框)、字型圖示, 以及有底色、漸層底、邊框或陰影而小於容器一半之元素
    let fitOf = function(root) {
        let rr = root.getBoundingClientRect()
        let area = rr.width * rr.height
        let rs = []
        let tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        while (tw.nextNode()) {
            let n = tw.currentNode
            if (!n.textContent.trim() || !vis(n.parentElement)) {
                continue
            }
            let rg = document.createRange()
            rg.selectNodeContents(n)
            let crs = rg.getClientRects()
            for (let i = 0; i < crs.length; i++) {
                if (crs[i].width > 0 && crs[i].height > 0) {
                    rs.push(clipA(toR(crs[i]), n.parentElement, true, root))
                }
            }
        }
        let els = root.querySelectorAll('*')
        let tags = ['img', 'svg', 'canvas', 'input', 'select', 'textarea', 'button']
        for (let k = 0; k < els.length; k++) {
            let e = els[k]
            if (!vis(e)) {
                continue
            }
            let r = e.getBoundingClientRect()
            let tag = e.tagName.toLowerCase()
            let cs = getComputedStyle(e)
            //漸層底(background-image)之圖示底塊亦為可見內容
            let deco = (cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) || (cs.backgroundImage && cs.backgroundImage !== 'none') || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0 || cs.boxShadow !== 'none'
            //分隔線(高或寬不足 4 像素)不算內容, 否則框會被拉至整列寬; 字型圖示(<i>、mdi)以 ::before 繪製, 無文字節點, 須另計
            let icon = tag === 'i' || /\bmdi\b|\bv-icon\b/.test(typeof e.className === 'string' ? e.className : '')
            if (tags.indexOf(tag) >= 0 || icon || (deco && r.width * r.height < area * 0.5 && r.width > 3 && r.height > 3)) {
                rs.push(clipA(toR(r), e, false, root))
            }
        }
        //只計容器內之部分(完全被遮去者寬或高不為正, 於此排除)
        let cut = []
        for (let j = 0; j < rs.length; j++) {
            let c = { x1: Math.max(rs[j].x1, rr.left), y1: Math.max(rs[j].y1, rr.top), x2: Math.min(rs[j].x2, rr.right), y2: Math.min(rs[j].y2, rr.bottom) }
            if (c.x2 > c.x1 && c.y2 > c.y1) {
                cut.push(c)
            }
        }
        let u = clipV(uni(cut))
        if (!u) {
            why = 'empty'
        }
        return u
    }
    let elOf = function(f) {
        if (f.sel) {
            let list = null
            try {
                list = document.querySelectorAll(f.sel)
            }
            catch (err) {
                why = 'selector'
                return null
            }
            for (let i = 0; i < list.length; i++) {
                if (vis(list[i])) {
                    return list[i]
                }
            }
            return null
        }
        if (f.at) {
            let e = document.elementFromPoint(f.at[0], f.at[1])
            while (e && e !== document.body) {
                let r = e.getBoundingClientRect()
                if (r.width >= f.minW && r.height >= f.minH) {
                    return e
                }
                e = e.parentElement
            }
            return null
        }
        return null
    }
    let one = function(f) {
        if (f.union) {
            let rs = []
            for (let i = 0; i < f.union.length; i++) {
                let r = one(f.union[i])
                if (!r) {
                    return null
                }
                rs.push(r)
            }
            return uni(rs)
        }
        if (f.rect) {
            return clipV(f.rect)
        }
        let e = elOf(f)
        if (!e) {
            return null
        }
        return f.mode === 'box' ? clipV(toR(e.getBoundingClientRect())) : fitOf(e)
    }
    let r = one(find)
    if (!r) {
        return { box: null, why }
    }
    let pad = find.pad
    let m = 3
    return { box: { x1: Math.max(m, r.x1 - pad), y1: Math.max(m, r.y1 - pad), x2: Math.min(VW - m, r.x2 + pad), y2: Math.min(VH - m, r.y2 + pad) } }
}


export default measureInPage
