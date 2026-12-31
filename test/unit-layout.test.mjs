//排版與檢核(src/layout.mjs, Node 端純函式)之規則測試: 截圖 1600×900, 預設樣式與排版; 字寬以注入之確定函數(字數 × 字級)代替瀏覽器量測, 不受字型影響
//  每條斷言註明對應之帳本條目(sgud/rule/rulebook.md); 原型 test/ 之 11 案移植為 R-GC-LAYOUT-01～11
import assert from 'assert'
import layout from '../src/layout.mjs'
import genSvg from '../src/genSvg.mjs'
import parseConf from '../src/parseConf.mjs'
import { defaultStyle, defaultLayout } from '../src/defaults.mjs'


let W0 = 1600
let H0 = 900
let wOf = (rs, fs = 36) => new Map(rs.map((r) => [r.label, [...r.label].length * fs]))
let lay = (regions, layOver = {}, stOver = {}) => {
    let st = { ...defaultStyle, ...stOver }
    return layout({ W0, H0, regions, widths: wOf(regions, st.fs), st, lay: { ...defaultLayout, ...layOver } })
}
let R = (label, x1, y1, x2, y2, ovr = {}) => ({ label, box: { x1, y1, x2, y2 }, ...ovr })
let dec = (L, label) => L.decisions.find((d) => d.label === label)
let codes = (xs) => xs.map((x) => x.code)
let anchorX = (r, d) => {
    let b = r.box
    if (d.anchor.edge === 'left') {
        return b.x1
    }
    if (d.anchor.edge === 'right') {
        return b.x2
    }
    return b.x1 + (b.x2 - b.x1) * d.anchor.at
}


describe('unit-layout', function() {

    it('R-GC-LAYOUT-02 同層間距平分且左右對稱: 排於截圖寬內, 首尾距截圖邊 edge', function() {
        let regions = [R('甲功能', 100, 100, 300, 150), R('乙功能區', 500, 100, 700, 150), R('丙', 900, 100, 1100, 150), R('丁功能', 1300, 100, 1500, 150)]
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        let ds = regions.map((r) => dec(L, r.label)).sort((a, b) => a.x - b.x)
        ds.forEach((d) => assert.strictEqual(d.side, 'top'))
        assert.ok(Math.abs(ds[0].x - defaultLayout.edge) <= 1, `首端 ${ds[0].x}`) //首端距截圖左緣 edge
        let last = ds[ds.length - 1]
        assert.ok(Math.abs(last.x + last.len - (W0 - defaultLayout.edge)) <= 1, `尾端 ${last.x + last.len}`) //尾端距截圖右緣 edge
        let gaps = ds.slice(1).map((d, k) => d.x - (ds[k].x + ds[k].len))
        assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 2, `間距 ${gaps}`) //間距平分
    })

    it('R-GC-LAYOUT-03 文字區總寬＋最低間距超過可用寬時, 才往左右對稱擴展且不超過 ext', function() {
        let names = ['甲甲甲甲甲甲甲甲', '乙乙乙乙乙乙乙乙', '丙丙丙丙丙丙丙丙', '丁丁丁丁丁丁丁丁', '戊戊戊戊戊戊戊戊']
        let regions = names.map((s, k) => R(s, 60 + k * 310, 100, 300 + k * 310, 150))
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        let ds = regions.map((r) => dec(L, r.label)).sort((a, b) => a.x - b.x)
        let lo = ds[0].x
        let hi = ds[ds.length - 1].x + ds[ds.length - 1].len
        assert.ok(lo < defaultLayout.edge && hi > W0 - defaultLayout.edge, `已擴展 ${lo}～${hi}`) //超過可用寬才擴展
        assert.ok(lo >= -defaultLayout.ext - 1 && hi <= W0 + defaultLayout.ext + 1, `不超過 ext ${lo}～${hi}`) //至多截圖寬＋2×ext
        assert.ok(Math.abs((0 - lo) - (hi - W0)) <= 2, `左右對稱 ${lo}～${hi}`) //左右對稱
    })

    it('R-GC-LAYOUT-01 一律優先往上排: 畫面下方之框不過擠時亦排上方', function() {
        let regions = [R('上方功能', 200, 100, 400, 150), R('下方功能', 1000, 780, 1300, 880)]
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        assert.strictEqual(dec(L, '下方功能').side, 'top')
    })

    it('R-GC-LAYOUT-04 上方過擠才換至下方, 且換後無問題', function() {
        let names = ['甲甲甲甲甲甲甲甲甲', '乙乙乙乙乙乙乙乙乙', '丙丙丙丙丙丙丙丙丙', '丁丁丁丁丁丁丁丁丁', '戊戊戊戊戊戊戊戊戊', '己己己己己己己己己']
        let regions = names.map((s, k) => R(s, 40 + k * 260, k % 2 === 0 ? 100 : 700, 240 + k * 260, k % 2 === 0 ? 150 : 760))
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        let sides = L.decisions.map((d) => d.side)
        assert.ok(sides.includes('top') && sides.includes('bottom'), `側別 ${sides}`) //過擠時部分換至下方
        let nBottom = sides.filter((s) => s === 'bottom').length
        assert.ok(nBottom >= 1 && nBottom <= 3, `換 1～3 個 ${nBottom}`) //換向之組合為 1～3 個
    })

    it('R-GC-LAYOUT-08 引線預設接於水平線之左端(灰線往右轉)', function() {
        let L = lay([R('甲功能', 300, 300, 600, 400), R('乙功能', 900, 300, 1200, 400)])
        L.decisions.forEach((d) => assert.strictEqual(d.join, 'l'))
    })

    it('R-GC-LAYOUT-06 框緣優先序: 上緣可行用上緣; 上緣之引線(含斜拉)皆被他框擋住時改用右緣而不用左緣', function() {
        //丙緊貼於甲之正下方(同寬、間隔 6 像素): 丙之上緣任一點往上皆貼著甲, 右側開闊 → 丙用右緣
        let regions = [R('甲上方框', 200, 100, 600, 200), R('丙下方框', 200, 206, 600, 300)]
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        assert.strictEqual(dec(L, '甲上方框').anchor.edge, 'top')
        assert.strictEqual(dec(L, '丙下方框').anchor.edge, 'right')
        assert.ok(!L.notes.some((s) => /丙下方框/.test(s.msg)), '丙不須穿框')
    })

    it('R-GC-LAYOUT-05、10 同層順序依引線自紅框出發之位置由左往右(以總成本比較各順序)', function() {
        let regions = [R('左下框', 100, 500, 400, 600), R('右上框', 800, 100, 1100, 200), R('中框', 500, 300, 700, 400)]
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        let top = regions.map((r) => ({ r, d: dec(L, r.label) })).filter((o) => o.d.side === 'top').sort((a, b) => a.d.x - b.d.x)
        let xs = top.map((o) => anchorX(o.r, o.d))
        xs.slice(1).forEach((x, k) => assert.ok(x >= xs[k] - 2, `起點 x ${xs}`))
    })

    it('R-GC-LAYOUT-10 超過 6 個時以相鄰對調改良: 8 個功能區之同層順序仍依起點由左往右且無問題', function() {
        let regions = []
        for (let k = 0; k < 8; k++) {
            let x1 = 40 + (k % 6) * 260
            let y1 = 80 + Math.floor(k / 6) * 260 + ((k % 6) % 2) * 90
            regions.push(R(`功能${k + 1}`, x1, y1, x1 + 200, y1 + 70))
        }
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        for (let side of ['top', 'bottom']) {
            for (let t of [0, 1, 2, 3]) {
                let mem = regions.map((r) => ({ r, d: dec(L, r.label) })).filter((o) => o.d.side === side && o.d.tier === t).sort((a, b) => a.d.x - b.d.x)
                let xs = mem.map((o) => anchorX(o.r, o.d))
                xs.slice(1).forEach((x, k) => assert.ok(x >= xs[k] - 2, `${side}${t} 起點 x ${xs}`))
            }
        }
    })

    it('R-GC-LAYOUT-09 下方層之斜線不遮住其功能文字(文字避讓並加長水平線)', function() {
        let regions = [R('左邊下方功能', 1300, 600, 1500, 700, { side: 'bottom' }), R('右邊下方功能文字', 1350, 750, 1550, 820, { side: 'bottom' })]
        let L = lay(regions)
        assert.ok(!codes(L.issues).includes('LEAD_COVERS_TEXT'), JSON.stringify(L.issues))
        let d = dec(L, '左邊下方功能')
        assert.ok(d.len > 6 * 36 + 2 * defaultLayout.pad, `水平線已加長 ${d.len}`) //避讓使水平線長於文字寬＋2×pad
    })

    it('R-GC-LAYOUT-07 灰線原則上不穿過他框; 上下皆被擋者才穿過並列為注意', function() {
        let regions = [R('頁首', 20, 20, 1580, 120), R('分頁列', 600, 140, 1000, 180), R('內容', 20, 200, 1580, 880)]
        let L = lay(regions)
        assert.deepStrictEqual(L.issues, [])
        let n = L.notes.find((s) => s.code === 'LEAD_THROUGH_BOX' && /分頁列/.test(s.msg))
        assert.ok(n, JSON.stringify(L.notes))
        assert.strictEqual(n.regions[0], 1) //注意之對象為分頁列(索引 1)
        assert.ok(!L.notes.some((s) => /「頁首」之引線穿過/.test(s.msg)), '頁首不須穿框')
    })

    it('R-GC-CHECK-01 框太近或相疊列為問題 BOX_TOO_CLOSE, 帶兩區之索引', function() {
        let L = lay([R('甲', 100, 100, 300, 200), R('乙', 302, 100, 500, 200)])
        let x = L.issues.find((s) => s.code === 'BOX_TOO_CLOSE')
        assert.ok(x)
        assert.deepStrictEqual(x.regions, [0, 1])
        assert.strictEqual(x.msg, '框太近或相疊: 「甲」與「乙」') //msg 保留原型之中文句
    })

    it('R-GC-OVR-01 逐標籤覆寫: side、anchor、dx 生效', function() {
        let L0 = lay([R('甲功能', 300, 300, 600, 400), R('乙功能', 900, 300, 1200, 400)])
        let L1 = lay([R('甲功能', 300, 300, 600, 400, { side: 'bottom', anchor: { edge: 'right', at: 0.5 } }), R('乙功能', 900, 300, 1200, 400, { dx: -50 })])
        assert.strictEqual(dec(L1, '甲功能').side, 'bottom')
        assert.deepStrictEqual(dec(L1, '甲功能').anchor, { edge: 'right', at: 0.5 })
        assert.notStrictEqual(dec(L1, '乙功能').x, dec(L0, '乙功能').x)
    })

    it('R-GC-OVR-01 tier、x、join(r、auto)、左右側之覆寫生效; 左側之接點在水平線右端', function() {
        let L = lay([
            R('甲功能', 300, 300, 600, 400, { tier: 1 }),
            R('乙功能', 900, 300, 1200, 400, { x: 700 }),
            R('丙功能', 100, 600, 300, 700, { side: 'left' }),
            R('丁功能', 1300, 600, 1500, 700, { side: 'right' }),
        ])
        assert.strictEqual(dec(L, '甲功能').tier, 1)
        assert.strictEqual(dec(L, '乙功能').x, 700)
        assert.strictEqual(dec(L, '丙功能').side, 'left')
        assert.strictEqual(dec(L, '丙功能').join, 'r') //左側接於右端(R-GC-LAYOUT-11 之左右側)
        assert.strictEqual(dec(L, '丁功能').side, 'right')
        let Lr = lay([R('甲功能', 300, 300, 600, 400), R('乙功能', 900, 300, 1200, 400)], { join: 'r' })
        Lr.decisions.forEach((d) => assert.strictEqual(d.join, 'r'))
        let La = lay([R('甲功能', 300, 300, 600, 400, { join: 'auto' }), R('乙功能', 900, 300, 1200, 400)])
        assert.ok(['l', 'r'].includes(dec(La, '甲功能').join))
        assert.strictEqual(dec(La, '乙功能').join, 'l')
    })

    //左右側之覆寫: 一區 300～600 × 200～400, 標籤寬 36(水平線長 52)
    let sideLay = (ovr, layOver) => {
        let L = lay([R('甲', 300, 200, 600, 400, ovr)], layOver)
        return { L, d: dec(L, '甲'), p: L.placed[0], issues: codes(L.issues), notes: codes(L.notes) }
    }

    it('R-GC-OVR-01 左右側之 ax、anchor 生效: 引線起點依之, 結果之 anchor 即給定值; 未給者為該側框緣之中點', function() {
        for (let [side, xe] of [['left', 300], ['right', 600]]) {
            let a = sideLay({ side })
            assert.deepStrictEqual(a.d.anchor, { edge: side, at: 0.5 })
            assert.deepStrictEqual(a.p.A, { x: xe, y: 300 })
            assert.deepStrictEqual([a.issues, a.notes], [[], []])
            let b = sideLay({ side, ax: 0.1 })
            assert.deepStrictEqual(b.d.anchor, { edge: side, at: 0.1 })
            assert.deepStrictEqual(b.p.A, { x: xe, y: 220 })
            assert.strictEqual(b.p.J.y, 196) //水平線較起點高 24
            let c = sideLay({ side, anchor: { edge: 'top', at: 0.25 } })
            assert.deepStrictEqual(c.d.anchor, { edge: 'top', at: 0.25 })
            assert.deepStrictEqual(c.p.A, { x: 375, y: 200 })
            assert.strictEqual(c.p.J.y, 176)
            let e = sideLay({ side, anchor: { edge: 'bottom', at: 0.75 } })
            assert.deepStrictEqual(e.p.A, { x: 525, y: 400 })
            assert.strictEqual(e.p.J.y, 424) //起點在底緣者低 24, 引線不穿入自身之框
            assert.deepStrictEqual([c.issues, e.issues, c.notes, e.notes], [[], [], [], []])
            //anchor 與 ax 並給時用 anchor
            assert.deepStrictEqual(sideLay({ side, ax: 0.1, anchor: { edge: side, at: 0.9 } }).p.A, { x: xe, y: 380 })
        }
    })

    it('R-GC-OVR-01 左右側之 anchor 使引線穿入自身之框者列為問題 NO_PATH(不靜默照畫)', function() {
        //起點在遠側之緣、距上緣 d 像素: 引線穿入框內約 d; 不逾 3 像素者仍在框線之寬度內, 不計
        for (let [d, want] of [[3, []], [3.6, ['NO_PATH']]]) {
            assert.deepStrictEqual(sideLay({ side: 'left', anchor: { edge: 'right', at: d / 200 } }).issues, want, `${d}`)
        }
        for (let [side, far] of [['left', 'right'], ['right', 'left']]) {
            let a = sideLay({ side, anchor: { edge: far, at: 0.5 } })
            assert.deepStrictEqual(a.issues, ['NO_PATH'])
            assert.deepStrictEqual(a.L.issues[0], { code: 'NO_PATH', msg: '「甲」之引線無可用之路徑(過於平躺或須穿入自身之框), 請以 anchor、x、dx、side 調整', regions: [0] })
        }
    })

    it('R-GC-OVR-01 左右側之 x、dx 生效: x 為水平線之左端, dx 為自動位置再位移; 並給時用 x', function() {
        let L0 = sideLay({ side: 'left' })
        let R0 = sideLay({ side: 'right' })
        assert.deepStrictEqual([L0.d.x, L0.d.len, L0.p.J.x], [-98, 52, -46]) //轉折點距截圖邊 sideGap 46
        assert.deepStrictEqual([R0.d.x, R0.d.len, R0.p.J.x], [1646, 52, 1646])
        for (let [ovr, x] of [[{ dx: 10 }, -88], [{ dx: -20 }, -118], [{ x: -80 }, -80], [{ x: -80, dx: 7 }, -80], [{ x: 0 }, 0]]) {
            let a = sideLay({ side: 'left', ...ovr }, { ext: 400 })
            assert.strictEqual(a.p.tx, x + defaultLayout.pad, JSON.stringify(ovr)) //文字起於水平線之左端加 pad
            assert.deepStrictEqual([a.d.x, a.p.J.x, a.p.E.x], [x, x + 52, x], JSON.stringify(ovr))
            assert.deepStrictEqual(a.notes, [])
        }
        for (let [ovr, x] of [[{ dx: 10 }, 1656], [{ dx: -20 }, 1626], [{ x: 1640 }, 1640], [{ x: 1640, dx: 7 }, 1640]]) {
            let a = sideLay({ side: 'right', ...ovr }, { ext: 400 })
            assert.strictEqual(a.p.tx, x + defaultLayout.pad, JSON.stringify(ovr)) //文字起於水平線之左端加 pad
            assert.deepStrictEqual([a.d.x, a.p.J.x, a.p.E.x], [x, x, x + 52], JSON.stringify(ovr))
            assert.deepStrictEqual(a.notes, [])
        }
    })

    it('R-GC-OVR-01 左右側不適用之 tier、join 列為注意 OVERRIDE_UNUSED(指出鍵名與功能區), 不靜默忽略; 給定值與結果一致者不列', function() {
        for (let [side, name, end, other] of [['left', '左', 'r', 'l'], ['right', '右', 'l', 'r']]) {
            let msg = (keys) => `「甲」之 ${keys} 於${name}側無作用(左右側只有 1 層, 引線固定接於水平線靠截圖之端)`
            for (let [ovr, keys] of [[{ tier: 2 }, 'tier'], [{ join: other }, 'join'], [{ tier: 1, join: other }, 'tier、join']]) {
                let a = sideLay({ side, ...ovr })
                assert.deepStrictEqual(a.L.notes, [{ code: 'OVERRIDE_UNUSED', msg: msg(keys), regions: [0] }], JSON.stringify(ovr))
                assert.deepStrictEqual(a.issues, [])
                assert.deepStrictEqual([a.d.tier, a.d.join], [0, end])
            }
            for (let ovr of [{ tier: 0 }, { join: end }, { join: 'auto' }]) {
                assert.deepStrictEqual(sideLay({ side, ...ovr }).notes, [], JSON.stringify(ovr))
            }
        }
    })

    it('R-GC-CHECK-01 無路可走之功能區只列一則 NO_PATH, 亦不因它改變同層之排法(無 TIER_NEAR, 其他標籤仍平分)', function() {
        let stuck = { side: 'top', anchor: { edge: 'bottom', at: 0.5 } } //強制上方而起點在底緣: 引線必穿入自身之框
        let one = lay([R('甲', 300, 200, 600, 400, stuck)])
        assert.deepStrictEqual(one.issues, [{ code: 'NO_PATH', msg: '「甲」之引線無可用之路徑(過於平躺或須穿入自身之框), 請以 anchor、side 調整', regions: [0] }])
        assert.deepStrictEqual(one.notes, [])
        let L = lay([R('甲', 300, 200, 600, 400, stuck), R('乙', 700, 200, 1000, 400), R('丙', 1100, 200, 1400, 400)])
        assert.deepStrictEqual(L.issues.map((x) => [x.code, x.regions]), [['NO_PATH', [0]]])
        assert.deepStrictEqual(L.notes, [])
        let ds = L.decisions.slice().sort((a, b) => a.x - b.x)
        assert.deepStrictEqual([ds[0].x, ds[2].x + ds[2].len], [defaultLayout.edge, W0 - defaultLayout.edge]) //首尾貼齊可用寬
    })

    it('R-GC-CHECK-01 平分後無路可走而改為靠近落點仍不可行者(x 固定於遠端): NO_PATH 一則, 該側有 TIER_NEAR 一則', function() {
        let L = lay([R('甲', 100, 100, 200, 200, { x: 1500 }), R('乙', 300, 100, 400, 200)])
        assert.deepStrictEqual(L.issues.filter((x) => x.code === 'NO_PATH').map((x) => x.regions), [[0]])
        assert.deepStrictEqual(codes(L.notes).filter((c) => c === 'TIER_NEAR'), ['TIER_NEAR'])
    })

    it('R-GC-CHECK-01 decisions 照抄為覆寫值不產生任何警告; 無路可走者沒有選定之起點, 不列 anchor, 其餘各鍵照列', function() {
        let stuck = { side: 'top', anchor: { edge: 'bottom', at: 0.5 } } //強制上方而起點在底緣
        for (let [tag, regions, lost] of [
            ['x 固定於遠端', [R('甲', 100, 100, 200, 200, { x: 1500 }), R('乙', 300, 100, 400, 200)], '甲'],
            ['上下方皆到不了', [R('甲', 300, 200, 600, 400, stuck), R('乙', 700, 200, 1000, 400)], '甲'],
            ['左右側與下方', [R('甲', 300, 200, 600, 400, { side: 'left' }), R('乙', 700, 200, 1000, 400, { side: 'right' }), R('丙', 700, 600, 1000, 700, { side: 'bottom', tier: 1 })], null],
        ]) {
            let L = lay(regions)
            assert.deepStrictEqual(codes(L.issues).filter((c) => c === 'NO_PATH'), lost ? ['NO_PATH'] : [], tag)
            for (let d of L.decisions) {
                assert.deepStrictEqual(Object.keys(d), ['label', 'side', 'tier', ...(d.label === lost ? [] : ['anchor']), 'x', 'len', 'join'], `${tag} ${d.label}`)
            }
            let P = parseConf({ dirWork: 'x', env: { launchBrowser: () => null }, views: [{ name: 'a', open: () => {}, regions: L.decisions.map((d) => ({ ...d, find: { sel: '#a' } })) }] }, { debug: true })
            assert.deepStrictEqual([P.err, P.warns], [null, []], tag)
            P.cfg.views[0].regions.forEach((r, k) => {
                let { label, len, ...ovr } = L.decisions[k]
                assert.deepStrictEqual(r.ovr, ovr, `${tag} ${label} ${len}`)
            })
        }
        //起點之比例取至小數 2 位
        let one = lay([R('甲', 700, 600, 1000, 700, { side: 'bottom', anchor: { edge: 'bottom', at: 0.876 } })])
        assert.deepStrictEqual(one.decisions[0].anchor, { edge: 'bottom', at: 0.88 })
    })

    it('R-GC-LAYOUT-11 TIER_NEAR 之訊息與實際範圍一致: 「該側」之全部層改為靠近落點, regions 為該側全部標籤; 另一側不受影響', function() {
        //上方兩層(tier 0、1)各二: 右上角密集之二(甲、乙, 第 0 層)平分後無路可走; 丙、丁(第 1 層)本可平分
        //戊、己置於另一側之兩端, 平分後仍有路可走; flip 為上下對調之同一組
        let mk = (flip) => [
            ['甲', 1400, 150, 1480, 200, 'top', 0], ['乙', 1500, 150, 1580, 200, 'top', 0],
            ['丙', 500, 400, 600, 500, 'top', 1], ['丁', 900, 400, 1000, 500, 'top', 1],
            ['戊', 20, 700, 120, 800, 'bottom', 0], ['己', 1450, 700, 1550, 800, 'bottom', 0],
        ].map(([s, x1, y1, x2, y2, side, tier]) => (flip ? R(s, x1, H0 - y2, x2, H0 - y1, { side: side === 'top' ? 'bottom' : 'top', tier }) : R(s, x1, y1, x2, y2, { side, tier })))
        for (let [flip, name] of [[false, '上方'], [true, '下方']]) {
            let L = lay(mk(flip))
            assert.deepStrictEqual(L.notes.filter((x) => x.code === 'TIER_NEAR'), [{ code: 'TIER_NEAR', msg: `${name}層平分間距後有引線無可用之路徑, 該側改為靠近引線落點`, regions: [0, 1, 2, 3] }])
            let edgeX = (a, b) => [dec(L, a), dec(L, b)].map((d) => d.x).sort((p, q) => p - q)
            assert.ok(edgeX('丙', '丁')[0] > 400, JSON.stringify(edgeX('丙', '丁'))) //同側之第 1 層亦改為靠近落點(平分者之首端為 20)
            assert.strictEqual(edgeX('戊', '己')[0], defaultLayout.edge) //另一側仍平分
        }
    })

    it('R-GC-LAYOUT-05 rayM 只影響估算之引線落點: 單獨一個標籤之位置隨之避開鄰框, 側別不變', function() {
        //乙(強制左側)之左緣在甲之中心右方 50: rayM 小於 50 者落點在甲之正上方, 較大者左移避開
        let run = (rayM) => {
            let L = lay([R('甲', 700, 600, 900, 700), R('乙', 850, 200, 1000, 400, { side: 'left' })], { rayM })
            return dec(L, '甲')
        }
        let [a, b, c] = [run(0), run(12), run(60)]
        assert.deepStrictEqual([a.side, b.side, c.side], ['top', 'top', 'top'])
        assert.strictEqual(a.x, b.x)
        assert.strictEqual(b.x, 800)
        assert.strictEqual(defaultLayout.rayM, 12)
        assert.strictEqual(c.x, 750) //起點 (800, 600) 至 y=-90: 於乙外擴 60 之左下角 (790, 460) 處須在其左, 得落點 ≤750.7(每 10 像素一候選)
    })

    it('R-GC-SVG-01 陰影濾鏡之範圍為整張畫布(陰影之邊界已計入畫布尺寸): 寬高隨排版結果, 不隨截圖之比例; 無陰影者無濾鏡', function() {
        for (let [w, h, blur] of [[1600, 900, 10], [800, 60, 10], [1600, 900, 60]]) {
            let st = { ...defaultStyle, shadow: { ...defaultStyle.shadow, blur } }
            let rs = []
            let L = layout({ W0: w, H0: h, regions: rs, widths: new Map(), st, lay: defaultLayout })
            let svg = genSvg({ L, regions: rs, st, W0: w, H0: h, b64: 'AA==' })
            assert.ok(svg.includes(`<filter id="shot-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="${L.w}" height="${L.h}" color-interpolation-filters="sRGB">`), svg.slice(0, 400))
            //畫布含陰影之全部邊界(上下各 2.5 倍 blur)
            assert.ok(L.oy >= blur * 2.5 - 4 && L.h - L.oy - h >= blur * 2.5 + 4, `${L.oy} ${L.h}`)
            let svg0 = genSvg({ L, regions: rs, st: { ...st, shadow: null }, W0: w, H0: h, b64: 'AA==' })
            assert.ok(!svg0.includes('filter'), svg0.slice(0, 400))
        }
    })

    it('R-GC-SVG-01 style.shadow 之 dx、dy、blur、color、opacity 逐一寫入濾鏡', function() {
        let st = { ...defaultStyle, shadow: { dx: 3, dy: 7, blur: 11, color: '#123456', opacity: 0.4 } }
        let L = layout({ W0, H0, regions: [], widths: new Map(), st, lay: defaultLayout })
        let svg = genSvg({ L, regions: [], st, W0, H0, b64: 'AA==' })
        for (let s of ['<feOffset in="SourceAlpha" dx="3" dy="7"/><feGaussianBlur stdDeviation="11" result="ob"/>', '<feFlood flood-color="#123456" flood-opacity="0.4"/>']) {
            assert.ok(svg.includes(s), `${s} ${svg.slice(0, 600)}`)
        }
    })

    it('R-GC-LAYOUT-11 平分後無路可走之層改為靠近引線落點, 列為注意 TIER_NEAR', function() {
        //兩框集中於右上: 平分時左端之標籤之引線過於平躺(超過 maxSlope) → 該層改為靠近落點
        let L = lay([R('甲', 1400, 150, 1480, 200), R('乙', 1500, 150, 1580, 200)])
        assert.ok(L.notes.some((s) => s.code === 'TIER_NEAR'), JSON.stringify(L.notes))
        assert.deepStrictEqual(L.issues, [])
    })

    it('R-GC-LAYOUT-02 spread near: 各自靠近引線落點(不平分)', function() {
        let regions = [R('甲功能', 100, 300, 300, 400), R('乙功能', 400, 300, 600, 400)]
        let Le = lay(regions)
        let Ln = lay(regions, { spread: 'near' })
        let last = (L) => Math.max(...L.decisions.map((d) => d.x + d.len))
        assert.ok(Math.abs(last(Le) - (W0 - defaultLayout.edge)) <= 1) //even 尾端貼齊右側可用寬
        assert.ok(last(Ln) < W0 / 2, `near 靠近落點 ${last(Ln)}`) //near 留在功能區附近
    })

    it('R-GC-CHECK-01 4 層仍排不下者列為問題 TIER_OVERFLOW', function() {
        let regions = []
        for (let k = 0; k < 20; k++) {
            regions.push(R(`很長之功能名稱第${k + 1}`, 20 + (k % 10) * 158, 300 + Math.floor(k / 10) * 200, 160 + (k % 10) * 158, 360 + Math.floor(k / 10) * 200, { side: 'top' }))
        }
        let L = lay(regions)
        let x = L.issues.find((s) => s.code === 'TIER_OVERFLOW')
        assert.ok(x, JSON.stringify(codes(L.issues)))
        assert.strictEqual(x.regions.length, 20)
    })

    it('R-GC-CHECK-01 canvasW: 較窄者左右補白至 canvasW; 超過者列為問題 CANVAS_TOO_WIDE', function() {
        let regions = [R('甲功能', 300, 300, 600, 400)]
        let L = lay(regions, { canvasW: 2000 })
        assert.strictEqual(L.w, 2000)
        let L2 = lay(regions, { canvasW: 1700 })
        assert.ok(L2.issues.some((s) => s.code === 'CANVAS_TOO_WIDE'))
        let L3 = lay(regions)
        assert.strictEqual(L3.w, W0 + 2 * defaultLayout.ext) //預設畫布寬＝截圖寬＋2×ext
    })

    it('R-GC-ARG-03 style.shadow 只給 blur 時逐鍵合併, 畫布寬高為有限數(原型為 NaN)', function() {
        let P = parseConf({ dirWork: 'x', env: { launchBrowser: () => null }, style: { shadow: { blur: 5 } }, views: [{ name: 'a', open: () => {}, regions: [] }] })
        let st = P.cfg.views[0].st
        assert.deepStrictEqual(st.shadow, { ...defaultStyle.shadow, blur: 5 })
        let L = layout({ W0, H0, regions: [R('甲', 300, 300, 600, 400)], widths: wOf([R('甲', 0, 0, 0, 0)]), st, lay: defaultLayout })
        assert.ok(Number.isFinite(L.w) && Number.isFinite(L.h), `${L.w}x${L.h}`)
    })

    it('R-GC-ARG-04 數字字串與數值之結果相同(K4): layout.ext 為 \'100\'、minGap 為 \' 40 \'', function() {
        let mkP = (layout) => parseConf({ dirWork: 'x', env: { launchBrowser: () => null }, layout, views: [{ name: 'a', open: () => {}, regions: [] }] }).cfg.views[0].lay
        let rs = [R('甲功能', 100, 100, 300, 150), R('乙功能區', 500, 100, 700, 150)]
        let a = layout({ W0, H0, regions: rs, widths: wOf(rs), st: defaultStyle, lay: mkP({ ext: '100', minGap: ' 40 ' }) })
        let b = layout({ W0, H0, regions: rs, widths: wOf(rs), st: defaultStyle, lay: mkP({ ext: 100, minGap: 40 }) })
        assert.deepStrictEqual(a, b)
        assert.strictEqual(a.w, 1800) //原型為 1600200(字串串接)
    })

    it('R-GC-SVG-01 標籤含 & < > " \' 時 svg 經跳脫且可解析; 屬性值經跳脫', function() {
        let rs = [R('甲&乙<丙>"丁\'', 300, 300, 600, 400)]
        let L = layout({ W0, H0, regions: rs, widths: wOf(rs), st: defaultStyle, lay: defaultLayout })
        let svg = genSvg({ L, regions: rs, st: defaultStyle, W0, H0, b64: 'AA==' })
        let t = svg.match(/<text[^>]*>([^<]*)<\/text>/)
        assert.ok(t, svg)
        assert.ok(!/[<>"']/.test(t[1]) && !/&(?!#x[0-9A-F]+;|[a-z]+;)/i.test(t[1]), t[1]) //文字內無未跳脫之 < > " ' &
        assert.ok(/font-family="&#x22;Microsoft JhengHei&#x22;, 微軟正黑體, sans-serif"/.test(svg.replace(/&#x([0-9A-F]{4});/g, (s, h) => String.fromCharCode(parseInt(h, 16)))))
        assert.ok(/stroke="#FF0606"/.test(svg))
    })

    it('R-GC-ORDER-01 regions 之順序不影響結果(原則 2): 多組固定種子之隨機排列後, 依 label 對應之 decisions、issues、notes、w、h 相同', function() {
        let rng = (seed) => () => {
            seed |= 0
            seed = (seed + 0x6D2B79F5) | 0
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296
        }
        let shuffle = (a, r) => {
            let b = a.slice()
            for (let i = b.length - 1; i > 0; i--) {
                let j = Math.floor(r() * (i + 1))
                let tmp = b[i]
                b[i] = b[j]
                b[j] = tmp
            }
            return b
        }
        let sig = (L) => ({
            dec: Object.fromEntries(L.decisions.map((d) => [d.label, d])),
            iss: L.issues.map((x) => x.msg).sort(),
            not: L.notes.map((x) => x.msg).sort(),
            wh: [L.w, L.h],
        })
        let sets = [
            [R('甲功能', 100, 100, 300, 150), R('乙功能區', 500, 100, 700, 150), R('丙', 900, 100, 1100, 150), R('丁功能', 1300, 100, 1500, 150)],
            ['甲甲甲甲甲甲甲甲甲', '乙乙乙乙乙乙乙乙乙', '丙丙丙丙丙丙丙丙丙', '丁丁丁丁丁丁丁丁丁', '戊戊戊戊戊戊戊戊戊', '己己己己己己己己己'].map((s, k) => R(s, 40 + k * 260, k % 2 === 0 ? 100 : 700, 240 + k * 260, k % 2 === 0 ? 150 : 760)),
            [R('左下框', 100, 500, 400, 600), R('右上框', 800, 100, 1100, 200), R('中框', 500, 300, 700, 400)],
            [R('頁首', 20, 20, 1580, 120), R('分頁列', 600, 140, 1000, 180), R('內容', 20, 200, 1580, 880)],
        ]
        for (let rs of sets) {
            let base = sig(lay(rs))
            for (let s = 1; s <= 4; s++) {
                assert.deepStrictEqual(sig(lay(shuffle(rs, rng(s * 104729)))), base)
            }
        }
    })

})
