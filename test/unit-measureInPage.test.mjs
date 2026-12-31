//頁面內之函式(量框 measureInPage、字寬 measureTextInPage、裁切 cropInPage)之測試: 真 Chromium, 以 page.evaluate 執行 src 之函式
//  (函式若引用模組層識別字, 於頁面內即 ReferenceError, 故本檔亦證其自足, R-GC-PAGE-01); 頁面為合成之示範頁(視窗 1600×900)
import fs from 'fs'
import path from 'path'
import assert from 'assert'
import measureInPage from '../src/measureInPage.mjs'
import measureTextInPage from '../src/measureTextInPage.mjs'
import cropInPage from '../src/cropInPage.mjs'
import fontCss from '../src/fontCss.mjs'
import isColorName from '../src/isColorName.mjs'
import { demoHtml } from './tools/demoPage.mjs'
import { launchTestBrowser } from './tools/launch.mjs'


describe('unit-measureInPage', function() {

    let browser = null
    let page = null
    let rectOf = (sel) => page.evaluate((s) => {
        let r = document.querySelector(s).getBoundingClientRect()
        return { x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }
    }, sel)
    let m = (find) => page.evaluate(measureInPage, find)

    before(async function() {
        browser = await launchTestBrowser()
        page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
        await page.setContent(demoHtml())
    })

    after(async function() {
        await browser.close()
    })

    it('R-GC-MEASURE-01 fit 取可見內容之聯集而不含空白: 清單之框遠窄於其容器', async function() {
        let r = await m({ sel: '#list', mode: 'fit', pad: 6 })
        let c = await rectOf('#list')
        assert.ok(r.box)
        assert.ok(r.box.x2 - r.box.x1 < (c.x2 - c.x1) / 2, JSON.stringify(r.box)) //不含右側空白
        assert.ok(r.box.y2 - r.box.y1 < (c.y2 - c.y1) / 2, JSON.stringify(r.box)) //不含下方空白
    })

    it('R-GC-MEASURE-01 fit 含漸層底之圖示鈕與字型圖示 <i class="mdi">, 不含不足 4 像素之分隔線', async function() {
        let r = await m({ sel: '#tool', mode: 'fit', pad: 6 })
        let mdi = await rectOf('#tool i.mdi')
        let ib = await rectOf('#tool .ib')
        let tool = await rectOf('#tool')
        assert.ok(r.box.x2 >= mdi.x2 && r.box.x1 <= ib.x1, JSON.stringify(r.box)) //含圖示
        assert.ok(r.box.x2 < tool.x2 - 300, JSON.stringify(r.box)) //分隔線(寬 1264、高 2)不算內容
        assert.ok(r.box.y2 < tool.y2 - 1, JSON.stringify(r.box))
    })

    it('R-GC-MEASURE-01 fit 含 svg; canvas 本身無子內容時 fit 量不到(why empty), 改用 box 量得', async function() {
        let r = await m({ sel: '#info', mode: 'fit', pad: 6 })
        let ico = await rectOf('#ico')
        assert.ok(r.box.x2 >= ico.x2 && r.box.y2 >= ico.y2, JSON.stringify(r.box))
        let e = await m({ sel: '#chart', mode: 'fit', pad: 6 })
        assert.deepStrictEqual(e, { box: null, why: 'empty' })
        let b = await m({ sel: '#chart', mode: 'box', pad: 2 })
        let c = await rectOf('#chart')
        assert.deepStrictEqual(b.box, { x1: c.x1 - 2, y1: c.y1 - 2, x2: c.x2 + 2, y2: c.y2 + 2 })
    })

    describe('R-GC-MEASURE-01 fit 不含被裁切容器遮去之部分', function() {
        let p2 = null
        //量測根 #p 為 20,20 起之 500×200; 內容為 16px 等寬字之長字串或固定尺寸之色塊
        let fit = async (html) => {
            await p2.setContent(`<style>html,body{margin:0;background:#fff}#p{position:absolute;left:20px;top:20px;width:500px;height:200px}.b{background:#c00}</style><div id="p">${html}</div>`)
            return (await p2.evaluate(measureInPage, { sel: '#p', mode: 'fit', pad: 0 })).box
        }
        let near = (a, b) => Object.keys(b).every((k) => Math.abs(a[k] - b[k]) <= 0.01)
        let M = 'M'.repeat(40)

        before(async function() {
            p2 = await browser.newPage({ viewport: { width: 800, height: 400 }, deviceScaleFactor: 1 })
        })

        after(async function() {
            await p2.close()
        })

        it('單行截斷之文字: 框止於截斷容器之右緣', async function() {
            let b = await fit(`<div style="width:100px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:16px monospace">${M}</div>`)
            assert.ok(Math.abs(b.x1 - 20) <= 0.01 && Math.abs(b.x2 - 120) <= 0.01, JSON.stringify(b))
        })

        it('巢狀兩層裁切: 取兩層之交集(寬由內層、高由外層決定)', async function() {
            let b = await fit(`<div style="width:300px;height:30px;overflow:hidden"><div style="width:80px;height:150px;overflow:hidden"><div class="b" style="width:250px;height:120px"></div></div></div>`)
            assert.ok(near(b, { x1: 20, y1: 20, x2: 100, y2: 50 }), JSON.stringify(b))
        })

        it('絕對定位而包含塊在裁切容器之外者不被裁切; 包含塊即裁切容器或在其內者被裁切', async function() {
            let abs = '<div class="b" style="position:absolute;left:0;top:0;width:200px;height:80px"></div>'
            let out = await fit(`<div style="width:100px;height:40px;overflow:hidden">${abs}</div>`)
            assert.ok(near(out, { x1: 20, y1: 20, x2: 220, y2: 100 }), JSON.stringify(out))
            let inn = await fit(`<div style="position:relative;width:100px;height:40px;overflow:hidden">${abs}</div>`)
            assert.ok(near(inn, { x1: 20, y1: 20, x2: 120, y2: 60 }), JSON.stringify(inn))
            let mid = await fit(`<div style="width:100px;height:40px;overflow:hidden"><div style="position:relative;height:30px">${abs}</div></div>`)
            assert.ok(near(mid, { x1: 20, y1: 20, x2: 120, y2: 60 }), JSON.stringify(mid))
            //其內之文字同此(以所在元素之定位判)
            let txt = await fit(`<div style="width:50px;height:40px;overflow:hidden"><div style="position:absolute;left:0;top:0;white-space:nowrap;font:16px monospace">${'M'.repeat(20)}</div></div>`)
            assert.ok(txt.x2 - txt.x1 > 150, JSON.stringify(txt))
        })

        it('固定定位者只受以轉換等成為其包含塊者以上之祖先裁切', async function() {
            let fx = '<div class="b" style="position:fixed;left:30px;top:30px;width:200px;height:80px"></div>'
            let out = await fit(`<div style="position:relative;width:100px;height:40px;overflow:hidden">${fx}</div>`)
            assert.ok(near(out, { x1: 30, y1: 30, x2: 230, y2: 110 }), JSON.stringify(out))
            for (let css of ['transform:translate(0,0)', 'filter:blur(0px)', 'will-change:transform', 'contain:paint', 'perspective:100px', 'translate:0px', 'content-visibility:auto']) {
                let inn = await fit(`<div style="${css};width:100px;height:60px;overflow:hidden">${fx}</div>`)
                assert.ok(near(inn, { x1: 50, y1: 50, x2: 120, y2: 80 }), `${css} ${JSON.stringify(inn)}`)
            }
        })

        it('overflow: visible 之容器不裁切; 只裁一軸者(overflow-x: clip)另一軸不裁切', async function() {
            let box = '<div class="b" style="width:200px;height:80px"></div>'
            let vis = await fit(`<div style="width:100px;height:40px;overflow:visible">${box}</div>`)
            assert.ok(near(vis, { x1: 20, y1: 20, x2: 220, y2: 100 }), JSON.stringify(vis))
            let one = await fit(`<div style="width:100px;height:40px;overflow-x:clip;overflow-y:visible">${box}</div>`)
            assert.ok(near(one, { x1: 20, y1: 20, x2: 120, y2: 100 }), JSON.stringify(one))
            let two = await fit(`<div style="width:100px;height:40px;overflow-y:clip;overflow-x:visible">${box}</div>`)
            assert.ok(near(two, { x1: 20, y1: 20, x2: 220, y2: 60 }), JSON.stringify(two))
        })

        it('contain 之 paint(含 content、strict)與 content-visibility: auto 於 overflow 為 visible 時亦裁切; layout、style 不裁切', async function() {
            let box = '<div class="b" style="width:300px;height:150px"></div>'
            for (let css of ['contain:paint', 'contain:content', 'contain:strict', 'contain:layout paint', 'content-visibility:auto']) {
                let b = await fit(`<div style="width:100px;height:40px;${css}">${box}</div>`)
                assert.deepEqual([Math.round(b.x2 - b.x1), Math.round(b.y2 - b.y1)], [100, 40], css)
            }
            for (let css of ['contain:layout', 'contain:style', 'contain:none']) {
                let b = await fit(`<div style="width:100px;height:40px;${css}">${box}</div>`)
                assert.deepEqual([Math.round(b.x2 - b.x1), Math.round(b.y2 - b.y1)], [300, 150], css)
            }
            let inl = await fit('<span style="contain:paint;font:16px monospace"><span class="b" style="display:inline-block;width:200px;height:80px"></span></span>')
            assert.deepEqual([Math.round(inl.x2 - inl.x1), Math.round(inl.y2 - inl.y1)], [200, 80], '行內元素不適用')
        })

        it('overflow 對行內元素與表格列無作用, 不視為裁切', async function() {
            let inl = await fit(`<span style="overflow:hidden;white-space:nowrap;font:16px monospace"><span class="b" style="display:inline-block;width:200px;height:80px"></span></span>`)
            assert.ok(Math.abs(inl.x2 - 220) <= 0.01, JSON.stringify(inl))
            let row = await fit('<table style="border-spacing:0"><tr style="overflow:hidden;height:10px"><td style="padding:0"><div class="b" style="width:200px;height:80px;margin-right:-150px"></div></td></tr></table>')
            assert.ok(Math.abs(row.x2 - 220) <= 0.01, JSON.stringify(row))
        })

        it('裁切之範圍為內距框(不含邊框), 經縮放者依比例', async function() {
            let box = '<div class="b" style="width:300px;height:150px"></div>'
            let a = await fit(`<div style="width:100px;height:40px;border:0 solid #fff;border-left:10px solid #fff;overflow:hidden">${box}</div>`)
            assert.ok(near(a, { x1: 30, y1: 20, x2: 130, y2: 60 }), JSON.stringify(a))
            let s = await fit(`<div style="transform:scale(2);transform-origin:0 0;width:100px;height:40px;overflow:hidden">${box.replace('300px', '120px').replace('150px', '45px')}</div>`)
            assert.ok(near(s, { x1: 20, y1: 20, x2: 220, y2: 100 }), JSON.stringify(s))
        })

        it('裁切容器之外框只有 1 像素高或寬而經放大者, 仍依比例', async function() {
            let b = await fit('<div style="transform:scale(20);transform-origin:0 0;width:10px;height:1px;overflow:hidden"><div class="b" style="width:20px;height:5px"></div></div>')
            assert.ok(near(b, { x1: 20, y1: 20, x2: 220, y2: 40 }), JSON.stringify(b))
            b = await fit('<div style="transform:scale(20);transform-origin:0 0;width:1px;height:5px;overflow:hidden"><div class="b" style="width:5px;height:10px"></div></div>')
            assert.ok(near(b, { x1: 20, y1: 20, x2: 40, y2: 120 }), JSON.stringify(b))
        })

        it('裁切容器為沒有 offsetWidth 之元素(math)而未縮放者, 以其內距框裁切', async function() {
            let b = await fit('<math style="display:block;width:100px;height:60px;overflow:hidden"><mtext><div class="b" style="width:300px;height:150px"></div></mtext></math>')
            assert.ok(near(b, { x1: 20, y1: 20, x2: 120, y2: 80 }), JSON.stringify(b))
        })

        it('外層 svg 經縮小者, 其裁切範圍依比例(版面寬高含邊框、內距, 依 box-sizing; 單軸 overflow 者只裁該軸): 被遮去之內容不計入', async function() {
            //svg 內之色塊 400×300 起於 (-10, -10), 超出 svg; svg 200×100 縮為一半
            let svg = (css, more = '') => fit(`<svg style="display:block;width:200px;height:100px;transform:scale(.5);transform-origin:0 0;${css}"><foreignObject x="-10" y="-10" width="400" height="300"><div class="b" style="width:400px;height:300px;${more}"></div></foreignObject></svg>`)
            for (let [css, want] of [
                ['', { x1: 20, y1: 20, x2: 120, y2: 70 }],
                ['transform:scale(.5,1)', { x1: 20, y1: 20, x2: 120, y2: 120 }],
                ['border:6px solid #fff;padding:10px', { x1: 20, y1: 20, x2: 136, y2: 86 }],
                ['border:solid #fff;border-width:2px 4px 6px 8px;padding:10px 12px 14px 16px', { x1: 20, y1: 20, x2: 140, y2: 86 }],
                ['border:6px solid #fff;padding:10px;box-sizing:border-box', { x1: 20, y1: 20, x2: 120, y2: 70 }],
                ['overflow-x:clip;overflow-y:visible', { x1: 20, y1: 20, x2: 120, y2: 165 }],
                ['overflow-x:visible;overflow-y:clip', { x1: 20, y1: 20, x2: 215, y2: 70 }],
            ]) {
                let b = await svg(css)
                assert.ok(near(b, want), `${css} ${JSON.stringify(b)}`)
            }
            //svg 本身不可見而其內容可見: 只剩內容之可見部分(邊框以內)
            for (let [css, want] of [['border:10px solid #fff', { x1: 25, y1: 25, x2: 125, y2: 75 }], ['border:10px solid #fff;box-sizing:border-box', { x1: 25, y1: 25, x2: 115, y2: 65 }]]) {
                let b = await svg(`visibility:hidden;${css}`, 'visibility:visible')
                assert.ok(near(b, want), `${css} ${JSON.stringify(b)}`)
            }
        })

        it('各元素之裁切資訊只算一次: 60 層巢狀時, 讀取樣式之次數與元素數成正比', async function() {
            let n = 60
            await fit(`${'<div style="overflow:hidden">M'.repeat(n)}${'</div>'.repeat(n)}`)
            await p2.evaluate(() => {
                let real = window.getComputedStyle
                window.nGcs = 0
                window.getComputedStyle = (...a) => {
                    window.nGcs++
                    return real.apply(window, a)
                }
            })
            let r = await p2.evaluate(measureInPage, { sel: '#p', mode: 'fit', pad: 0 })
            let k = await p2.evaluate(() => window.nGcs)
            assert.ok(r.box && k >= n && k <= n * 5, `${k}`) //逐一往上重算者逾 3600 次
        })

        it('完全被遮去者不計; 全部內容皆被遮去時量不到(why empty)', async function() {
            let hid = `<div style="width:100px;height:40px;overflow:hidden"><div style="height:40px"></div><div class="b" style="width:200px;height:80px"></div></div>`
            let a = await fit(`${hid}<div class="b" style="width:30px;height:20px"></div>`)
            assert.ok(near(a, { x1: 20, y1: 60, x2: 50, y2: 80 }), JSON.stringify(a))
            await p2.setContent(`<style>html,body{margin:0}</style><div id="p" style="width:500px;height:200px">${hid.replace('class="b"', 'style="background:#c00"')}</div>`)
            assert.strictEqual(await fit(hid), null)
        })
    })

    it('R-GC-ARG-02 套件收受之 CSS 色名皆為瀏覽器所認(148 個具名顏色, 另加 transparent、currentcolor)', async function() {
        let names = fs.readFileSync(path.resolve('./src/isColorName.mjs'), 'utf8').match(/`([^`]+)`/)[1].trim().split(/\s+/)
        assert.strictEqual(new Set(names).size, 150)
        assert.strictEqual(names.length, 150)
        assert.ok(names.every((s) => isColorName(s)))
        let r = await page.evaluate((ns) => ns.filter((s) => !CSS.supports('color', s)), names)
        assert.deepStrictEqual(r, [])
        //對照: 不收者為瀏覽器所不認(或非顏色之關鍵字)
        assert.strictEqual(await page.evaluate(() => CSS.supports('color', 'burntsienna') || CSS.supports('color', 'notacolor')), false)
    })

    it('R-GC-MEASURE-01 box 為元素外框加 pad; 框夾於視窗內且距邊至少 3', async function() {
        let c = await rectOf('#list')
        let b = await m({ sel: '#list', mode: 'box', pad: 10 })
        assert.deepStrictEqual(b.box, { x1: c.x1 - 10, y1: c.y1 - 10, x2: c.x2 + 10, y2: c.y2 + 10 })
        let h = await m({ sel: '#hdr', mode: 'box', pad: 2 })
        assert.deepStrictEqual(h.box, { x1: 3, y1: 3, x2: 1597, y2: 66 })
    })

    it('R-GC-MEASURE-01 at 取該點元素往上第一個寬高皆達 minW、minH 之祖先', async function() {
        let c = await rectOf('#list')
        let b = await m({ at: [60, 160], minW: 200, minH: 300, mode: 'box', pad: 0 })
        assert.deepStrictEqual(b.box, c)
        let n = await m({ at: [60, 160], minW: 5000, minH: 0, mode: 'box', pad: 0 })
        assert.strictEqual(n.box, null)
    })

    it('R-GC-MEASURE-02 union 為各者之聯集; 任一成員量不到即整個量不到(原型為靜默略過)', async function() {
        let u = await m({ union: [{ sel: '#hdr .user', mode: 'fit' }, { sel: '#hdr .logout', mode: 'box' }], mode: 'fit', pad: 0 })
        let a = await rectOf('#hdr .user')
        let b = await rectOf('#hdr .logout')
        assert.ok(u.box.x1 <= a.x1 + 1 && u.box.x2 >= b.x2 - 0.01, JSON.stringify(u.box))
        let miss = await m({ union: [{ sel: '#hdr .user', mode: 'fit' }, { sel: '#none', mode: 'fit' }], mode: 'fit', pad: 0 })
        assert.strictEqual(miss.box, null)
    })

    it('R-GC-MEASURE-01 rect 葉(find.fn 於 Node 端先求得之矩形)夾於視窗後加 pad; 無效之選擇器回 why selector; 不存在者回 why none', async function() {
        let r = await m({ rect: { x1: -50, y1: 100, x2: 200, y2: 300 }, pad: 2 })
        assert.deepStrictEqual(r.box, { x1: 3, y1: 98, x2: 202, y2: 302 })
        assert.deepStrictEqual(await m({ sel: '##bad', mode: 'fit', pad: 6 }), { box: null, why: 'selector' })
        assert.deepStrictEqual(await m({ sel: '#none', mode: 'fit', pad: 6 }), { box: null, why: 'none' })
    })

    it('R-GC-MEASURE-03 measureTextInPage: 字寬隨字數遞增且為整數; 不存在之字型 fontOk 為 false', async function() {
        let r = await page.evaluate(measureTextInPage, { ...fontCss('Microsoft JhengHei'), fs: 36, labels: ['甲', '甲乙', '甲乙丙丁'] })
        assert.ok(r.widths[0] > 0 && r.widths[0] < r.widths[1] && r.widths[1] < r.widths[2], JSON.stringify(r))
        r.widths.forEach((w) => assert.ok(Number.isInteger(w)))
        let n = await page.evaluate(measureTextInPage, { ...fontCss('NoSuchFontXyz123'), fs: 36, labels: ['甲'] })
        assert.strictEqual(n.fontOk, false)
        if (process.platform === 'win32') {
            let a = await page.evaluate(measureTextInPage, { ...fontCss('Arial'), fs: 36, labels: ['甲'] }) //Windows 必有 Arial
            assert.strictEqual(a.fontOk, true)
        }
    })

    it('R-GC-RENDER-02 cropInPage: 裁切結果之像素與同區之截圖逐位元組相同', async function() {
        let full = await page.screenshot()
        let clip = await page.screenshot({ clip: { x: 100, y: 50, width: 300, height: 200 } })
        let b64 = await page.evaluate(cropInPage, { b64: full.toString('base64'), x: 100, y: 50, w: 300, h: 200 })
        let p2 = await browser.newPage()
        let nDiff = await p2.evaluate(([a, b]) => {
            let load = (s) => new Promise((resolve) => {
                let img = new Image()
                img.onload = () => resolve(img)
                img.src = 'data:image/png;base64,' + s
            })
            return Promise.all([load(a), load(b)]).then(([ia, ib]) => {
                let px = (img) => {
                    let c = document.createElement('canvas')
                    c.width = img.width
                    c.height = img.height
                    let g = c.getContext('2d')
                    g.drawImage(img, 0, 0)
                    return { w: img.width, h: img.height, d: g.getImageData(0, 0, img.width, img.height).data }
                }
                let x = px(ia)
                let y = px(ib)
                if (x.w !== y.w || x.h !== y.h) {
                    return -1
                }
                let n = 0
                for (let i = 0; i < x.d.length; i++) {
                    if (x.d[i] !== y.d[i]) {
                        n++
                    }
                }
                return n
            })
        }, [b64, clip.toString('base64')])
        await p2.close()
        assert.strictEqual(nDiff, 0)
    })

})
