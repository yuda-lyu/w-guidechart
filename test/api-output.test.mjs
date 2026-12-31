//輸出檔之就位、指紋、輸出位置與繪製結果之測試(公開入口 WGuidechart; 真 Chromium 與真檔案系統): 帳本 R-GC-OUT-01、R-GC-DATA-01、R-GC-ARG-06、R-GC-MEASURE-02／03、R-GC-SVG-01
//  瀏覽器整檔共用一個(注入之 close 只計次數), 以縮短啟動時間; 啟動與關閉之次數另於 api-WGuidechart 以真啟動測
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import assert from 'assert/strict'
import WGuidechart from '../src/WGuidechart.mjs'
import { launchTestBrowser } from './tools/launch.mjs'
import { pngSizeOf } from './tools/png.mjs'


let fdTmp = path.resolve('./test/_tmp/output')
//頁面: 一個灰底方塊(left 可變)與一個 canvas
let html = (left = 300) => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}#a{position:absolute;left:${left}px;top:200px;width:300px;height:200px;background:#ccc}</style></head><body><div id="a">TEXT</div><canvas id="c" width="200" height="100" style="position:absolute;left:1000px;top:200px"></canvas></body></html>`
let FILES = (nm) => [`data/${nm}.json`, `data/${nm}.layout.json`, `png/${nm}.png`, `shots/${nm}.png`, `svg/${nm}.svg`]
let hashOf = (fp) => crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex')
//資料夾下全部檔案(相對路徑 → 內容雜湊): 多一檔、少一檔、改任一檔皆使結果不同
let tree = (fd) => {
    let out = {}
    for (let ent of fs.readdirSync(fd, { withFileTypes: true, recursive: true })) {
        if (ent.isFile()) {
            let fp = path.join(ent.parentPath, ent.name)
            out[path.relative(fd, fp).split(path.sep).join('/')] = hashOf(fp)
        }
    }
    return out
}
let readJson = (fp) => JSON.parse(fs.readFileSync(fp, 'utf8'))
let rejectOf = (pm) => pm.then(() => {
    throw new Error('must reject')
}, (e) => e)


describe('api-output', function() {

    let real = null
    let st = { launched: 0, closed: 0 }
    let launchBrowser = () => {
        st.launched++
        return {
            newPage: (o) => real.newPage(o),
            close: async () => {
                st.closed++
            },
        }
    }
    let view = (name, left, more = {}) => ({ name, open: (page) => page.setContent(html(left)), regions: [{ label: '甲', find: { sel: '#a', mode: 'box' } }], ...more })
    let mk = (tag, views, more = {}) => ({ dirWork: path.join(fdTmp, tag), env: { launchBrowser }, views, ...more })
    let BAD_HASH = 'screenshot is not the one the data file was captured with, run with opt.capture: conf.views[0]'

    before(async function() {
        fs.rmSync(fdTmp, { recursive: true, force: true })
        fs.mkdirSync(fdTmp, { recursive: true })
        real = await launchTestBrowser()
    })

    after(async function() {
        await real.close()
        fs.rmSync(fdTmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
        try {
            fs.rmdirSync(path.resolve('./test/_tmp')) //尚有其他測試之暫存時非空, 略過
        }
        catch (err) {} // eslint-disable-line no-empty
    })

    describe('R-GC-OUT-01 各圖之輸出檔於該圖全部步驟成功後才一併就位', function() {

        it('重新取景成功: 5 檔皆更新, 工作資料夾內不多任何檔; 資料檔之 shotHash 為截圖之 sha256', async function() {
            let c = mk('ok', [view('v', 300)])
            await WGuidechart(c, { capture: true })
            let t0 = tree(c.dirWork)
            assert.deepEqual(Object.keys(t0).sort(), FILES('v'))
            await WGuidechart(mk('ok', [view('v', 700)]), { capture: true })
            let t1 = tree(c.dirWork)
            assert.deepEqual(Object.keys(t1).sort(), FILES('v'))
            for (let k of FILES('v')) {
                assert.notEqual(t1[k], t0[k], k)
            }
            assert.equal(readJson(path.join(c.dirWork, 'data/v.json')).shotHash, `sha256:${t1['shots/v.png']}`)
        })

        it('重新取景後於繪製階段失敗(E_CROP)、輸出檔無法寫入(E_FS)→ reject, 既有之檔逐位元組不變, 不多任何檔', async function() {
            let c = mk('fail', [view('v', 300)])
            await WGuidechart(c, { capture: true })
            let t0 = tree(c.dirWork)
            let e1 = await rejectOf(WGuidechart(mk('fail', [view('v', 700, { crop: [0, 0, 5000, 900] })]), { capture: true }))
            assert.equal(e1.code, 'E_CROP')
            assert.deepEqual(tree(c.dirWork), t0)
            //svg 之位置被同名資料夾占用: 截圖與資料檔亦不得就位
            fs.rmSync(path.join(c.dirWork, 'svg/v.svg'))
            fs.mkdirSync(path.join(c.dirWork, 'svg/v.svg'))
            let t1 = tree(c.dirWork)
            let e2 = await rejectOf(WGuidechart(mk('fail', [view('v', 700)]), { capture: true }))
            assert.equal(e2.code, 'E_FS')
            assert.equal(e2.message, 'writing rendered files failed: conf.views[0]')
            assert.deepEqual(tree(c.dirWork), t1)
        })

        it('首次取景即失敗 → 不留任何檔(含暫存檔); 前一圖取景成功而後一圖取景失敗 → 前一圖之既有檔不變', async function() {
            let c = mk('first', [view('v', 300, { crop: [0, 0, 5000, 900] })])
            let e = await rejectOf(WGuidechart(c, { capture: true }))
            assert.equal(e.code, 'E_CROP')
            assert.deepEqual(tree(c.dirWork), {})
            let ok = mk('two', [view('a', 300), view('b', 300)])
            await WGuidechart(ok, { capture: true })
            let t0 = tree(ok.dirWork)
            assert.equal(Object.keys(t0).length, 10)
            let bad = mk('two', [view('a', 700), view('b', 300, { regions: [{ label: '甲', find: { sel: '#none' } }] })])
            let e2 = await rejectOf(WGuidechart(bad, { capture: true }))
            assert.equal(e2.code, 'E_BOX_NOT_FOUND')
            assert.deepEqual(tree(ok.dirWork), t0)
        })

        it('多張圖中後一圖繪製失敗: 已完成之前一圖其 5 檔皆為新, 失敗之圖其 5 檔皆為舊, 不多任何檔', async function() {
            let c = mk('multi', [view('a', 300), view('b', 300)])
            await WGuidechart(c, { capture: true })
            let t0 = tree(c.dirWork)
            let e = await rejectOf(WGuidechart(mk('multi', [view('a', 700), view('b', 700, { crop: [0, 0, 5000, 900] })]), { capture: true }))
            assert.equal(e.code, 'E_CROP')
            let t1 = tree(c.dirWork)
            assert.deepEqual(Object.keys(t1).sort(), Object.keys(t0).sort())
            FILES('a').forEach((k) => assert.notEqual(t1[k], t0[k], k))
            FILES('b').forEach((k) => assert.equal(t1[k], t0[k], k))
        })

        it('取景之事件先後: captured 時既有之截圖與資料檔尚為舊檔, rendered 時皆已為新檔', async function() {
            let c = mk('when', [view('v', 300)])
            await WGuidechart(c, { capture: true })
            let t0 = tree(c.dirWork)
            let seen = {}
            await WGuidechart(mk('when', [view('v', 700)]), {
                capture: true,
                onTrace: (e) => {
                    if (e.type === 'captured' || e.type === 'rendered') {
                        let t = tree(c.dirWork)
                        seen[e.type] = FILES('v').map((k) => t[k] === t0[k])
                    }
                },
            })
            assert.deepEqual(seen, { captured: [true, true, true, true, true], rendered: [false, false, false, false, false] })
        })

    })

    describe('R-GC-DATA-01 截圖與資料檔須為同一次取景所得', function() {
        let c = null
        let olds = null
        let news = null
        let put = (m) => Object.entries(m).forEach(([k, b]) => fs.writeFileSync(path.join(c.dirWork, k), b))
        let take = () => Object.fromEntries(['shots/v.png', 'data/v.json'].map((k) => [k, fs.readFileSync(path.join(c.dirWork, k))]))

        before(async function() {
            c = mk('pair', [view('v', 300)])
            await WGuidechart(c, { capture: true })
            olds = take()
            c.views = [view('v', 700)]
            await WGuidechart(c, { capture: true })
            news = take()
        })

        it('兩檔就位之間中斷(先後兩種次序)→ 只繪製時 reject E_DATA 並指出須重新取景, 不起瀏覽器, 不寫任何檔; 對照: 成對者可繪製', async function() {
            for (let mix of [
                { 'data/v.json': news['data/v.json'], 'shots/v.png': olds['shots/v.png'] },
                { 'data/v.json': olds['data/v.json'], 'shots/v.png': news['shots/v.png'] },
            ]) {
                put(mix)
                let t0 = tree(c.dirWork)
                let n0 = st.launched
                let e = await rejectOf(WGuidechart(c))
                assert.equal(e.code, 'E_DATA')
                assert.equal(e.message, BAD_HASH)
                assert.equal(st.launched, n0)
                assert.deepEqual(tree(c.dirWork), t0)
            }
            for (let pair of [olds, news]) {
                put(pair)
                assert.equal((await WGuidechart(c)).length, 1)
            }
        })

        it('資料檔之任一欄單獨無效(其餘皆有效)→ E_DATA(固定訊息), 不起瀏覽器; 尺寸與框為數字字串者可用', async function() {
            put(news)
            let good = news['data/v.json'].toString()
            let n0 = st.launched
            let bads = {
                'size': [undefined, null, [], 5],
                'size.width': [undefined, null, 0, -1, 1.5, 100001, 'x', true],
                'size.height': [undefined, null, 0, -1, 1.5, 100001, 'x', true],
                'regions': [undefined, null, {}, 'x'],
                'regions.0': [null, [], 5],
                'regions.0.findKey': [undefined, null, 5],
                'regions.0.box': [undefined, null, []],
                ...Object.fromEntries(['x1', 'y1', 'x2', 'y2'].map((k) => [`regions.0.box.${k}`, [undefined, null, 'x', true]])),
            }
            let run = (text) => {
                put({ 'data/v.json': text })
                return rejectOf(WGuidechart(c))
            }
            let set = (key, v) => {
                let d = JSON.parse(good)
                let ks = key.split('.')
                let o = ks.slice(0, -1).reduce((p, k) => p[k], d)
                o[ks[ks.length - 1]] = v
                return JSON.stringify(d)
            }
            for (let [key, vs] of Object.entries(bads)) {
                for (let v of vs) {
                    let e = await run(set(key, v))
                    assert.deepEqual([e.code, e.message], ['E_DATA', 'invalid data file: conf.views[0]'], `${key} ${JSON.stringify(v)}`)
                }
            }
            for (let text of ['null', '5', '[]', '"x"']) {
                assert.equal((await run(text)).message, 'invalid data file: conf.views[0]', text)
            }
            assert.equal(st.launched, n0)
            put({ 'data/v.json': set('size.width', '1600') })
            assert.equal((await WGuidechart(c)).length, 1)
            put({ 'data/v.json': set('regions.0.box.x1', '698') })
            assert.equal((await WGuidechart(c)).length, 1)
        })

        it('沒有 shotHash 之舊資料檔只比尺寸: 截圖尺寸相同者照繪, 不同者 E_DATA; shotHash 非字串者為無效之資料檔', async function() {
            let d = JSON.parse(news['data/v.json'].toString())
            delete d.shotHash
            put({ 'data/v.json': JSON.stringify(d), 'shots/v.png': olds['shots/v.png'] })
            assert.equal((await WGuidechart(c)).length, 1)
            put({ 'data/v.json': JSON.stringify({ ...d, size: { width: 1600, height: 899 } }) })
            let e1 = await rejectOf(WGuidechart(c))
            assert.deepEqual([e1.code, e1.message], ['E_DATA', 'screenshot does not match the data file: conf.views[0]'])
            for (let v of [5, null, {}, true]) {
                put({ 'data/v.json': JSON.stringify({ ...d, shotHash: v }) })
                let e2 = await rejectOf(WGuidechart(c))
                assert.deepEqual([e2.code, e2.message], ['E_DATA', 'invalid data file: conf.views[0]'], JSON.stringify(v))
            }
            put({ 'data/v.json': JSON.stringify({ ...d, shotHash: '' }) })
            assert.equal((await rejectOf(WGuidechart(c))).message, BAD_HASH)
        })

    })

    it('R-GC-ARG-06 dirPng 與 <dirWork>/shots 為同一位置或互為上下層(依實際位置: 含大小寫與目錄連結)→ reject E_ARG, 先於任何寫檔與啟動', async function() {
        let msg = 'invalid conf.dirPng: must be separate from the shots folder in conf.dirWork'
        let fdLink = path.join(fdTmp, 'dirs-link')
        fs.mkdirSync(path.join(fdTmp, 'dirs-real/shots'), { recursive: true })
        fs.symlinkSync(path.join(fdTmp, 'dirs-real'), fdLink, 'junction')
        let W = path.join(fdTmp, 'dirs')
        let list = [
            [W, path.join(W, 'shots')], [W, path.join(W, 'shots', 'x', 'y')], [W, W], [W, path.dirname(W)], [W, path.join(W, 'x', '..', 'shots')],
            [path.join(fdTmp, 'dirs-real'), path.join(fdLink, 'shots')], [fdLink, path.join(fdTmp, 'dirs-real', 'shots', 'x')],
        ]
        if (process.platform === 'win32') {
            list.push([W, path.join(W, 'SHOTS')])
        }
        for (let [dirWork, dirPng] of list) {
            let t0 = tree(fdTmp)
            let n0 = st.launched
            for (let opt of [{ capture: true }, {}]) {
                let e = await rejectOf(WGuidechart({ ...mk('dirs', [view('v', 300)]), dirWork, dirPng }, opt))
                assert.deepEqual([e.code, e.message], ['E_ARG', msg], dirPng)
            }
            assert.equal(st.launched, n0)
            assert.deepEqual(tree(fdTmp), t0)
            assert.equal(fs.existsSync(W), false)
        }
        fs.rmdirSync(fdLink) //先拆連結, 只移除連結本身
        assert.ok(fs.existsSync(path.join(fdTmp, 'dirs-real/shots')))
    })

    it('R-GC-OUT-02 輸出夾為指向資料夾之連結者可用; 輸出夾之位置已有檔案者 reject E_FS(固定訊息, cause 為 Error), 不啟動瀏覽器', async function() {
        let c = mk('mkdir', [view('v', 300)])
        let fdReal = path.join(fdTmp, 'mkdir-real')
        fs.mkdirSync(fdReal)
        fs.mkdirSync(c.dirWork)
        fs.symlinkSync(fdReal, path.join(c.dirWork, 'svg'), 'junction')
        assert.equal((await WGuidechart(c, { capture: true })).length, 1)
        assert.deepEqual(Object.keys(tree(fdReal)), ['v.svg'])
        fs.rmdirSync(path.join(c.dirWork, 'svg')) //只移除連結本身
        fs.writeFileSync(path.join(c.dirWork, 'svg'), 'file')
        let n0 = st.launched
        let t0 = tree(c.dirWork)
        for (let opt of [{ capture: true }, {}]) {
            let e = await rejectOf(WGuidechart(c, opt))
            assert.deepEqual([e.code, e.message, e.cause instanceof Error, e.cause.code], ['E_FS', 'creating output folders failed', true, 'ENOTDIR'])
        }
        assert.equal(st.launched, n0)
        assert.deepEqual(tree(c.dirWork), t0)
    })

    it('R-GC-OUT-02 輸出位置無法判定(經指向不存在位置之目錄連結)→ reject E_FS(固定訊息, 原錯誤為 cause), 先於任何寫檔與啟動', async function() {
        let fdLink = path.join(fdTmp, 'dangling')
        fs.symlinkSync(path.join(fdTmp, 'no-such'), fdLink, 'junction')
        let n0 = st.launched
        let t0 = tree(fdTmp)
        for (let dirs of [{ dirWork: fdLink }, { dirPng: path.join(fdLink, 'x') }]) {
            for (let opt of [{ capture: true }, {}]) {
                let e = await rejectOf(WGuidechart({ ...mk('dangling-work', [view('v', 300)]), ...dirs }, opt))
                assert.deepEqual([e.code, e.message, e.cause instanceof Error], ['E_FS', 'resolving output folders failed', true])
            }
        }
        assert.equal(st.launched, n0)
        assert.deepEqual(tree(fdTmp), t0)
        assert.equal(fs.existsSync(path.join(fdTmp, 'no-such')), false)
        assert.equal(fs.existsSync(path.join(fdTmp, 'dangling-work')), false)
        fs.rmdirSync(fdLink)
    })

    it('R-GC-ARG-06 其餘位置之 dirPng 不拒: 預設、工作資料夾下之他夾(含名稱以 shots 起首者)、工作資料夾之外、與 svg 或 data 同夾; 取景後可再只繪製', async function() {
        for (let [k, sub] of [undefined, 'png', 'shots2', '../sep-out/report', 'svg', 'data'].entries()) {
            let c = mk(`sep${k}`, [view('v', 300)])
            if (sub) {
                c.dirPng = path.join(c.dirWork, sub)
            }
            let r = await WGuidechart(c, { capture: true })
            assert.equal(r[0].files.png, path.join(c.dirPng || path.join(c.dirWork, 'png'), 'v.png'))
            assert.deepEqual(pngSizeOf(r[0].files.shot), { width: 1600, height: 900 })
            let r2 = await WGuidechart(c)
            assert.deepEqual(r2[0].decisions, r[0].decisions)
        }
    })

    it('R-GC-DATA-01 圖名與物件之內建鍵同名(constructor、toString、valueOf、hasOwnProperty)者照常取景與只繪製', async function() {
        let names = ['constructor', 'toString', 'valueOf', 'hasOwnProperty']
        let c = mk('names', names.map((s, k) => view(s, 100 + k * 100)))
        let r = await WGuidechart(c, { capture: true })
        assert.deepEqual(r.map((v) => v.name), names)
        let r2 = await WGuidechart(c)
        assert.deepEqual(r2.map((v) => v.decisions), r.map((v) => v.decisions))
        assert.deepEqual(r.map((v) => readJson(v.files.data).regions[0].box.x1), [98, 198, 298, 398]) //各圖用自己之資料
    })

    it('R-GC-FLOW-04 資料檔、layout.json 與 funLog 之內容逐欄相符; 兩檔皆以 2 空白縮排', async function() {
        let evs = []
        let c = mk('content', [view('v', 300)])
        let [r] = await WGuidechart(c, { capture: true, funLog: (label, info) => evs.push([label, info]) })
        let box = { x1: 298, y1: 198, x2: 602, y2: 402 } //元素外框 300～600 × 200～400 外擴 2
        let raw = (rel) => fs.readFileSync(path.join(c.dirWork, rel), 'utf8')
        let d = JSON.parse(raw('data/v.json'))
        assert.equal(typeof d.regions[0].findKey, 'string')
        assert.deepEqual(d, { name: 'v', shot: 'shots/v.png', shotHash: `sha256:${hashOf(r.files.shot)}`, size: { width: 1600, height: 900 }, regions: [{ label: '甲', findKey: d.regions[0].findKey, box }] })
        let { files, ...rest } = r
        assert.deepEqual(Object.keys(files).sort(), ['data', 'layout', 'png', 'shot', 'svg'])
        assert.deepEqual(JSON.parse(raw('data/v.layout.json')), rest)
        assert.deepEqual(Object.keys(rest).sort(), ['decisions', 'h', 'issues', 'name', 'notes', 'w'])
        for (let rel of ['data/v.json', 'data/v.layout.json']) {
            assert.equal(raw(rel), JSON.stringify(JSON.parse(raw(rel)), null, 2))
        }
        let { name, ...info } = rest
        assert.deepEqual(evs, [['capture', { view: 'v', regions: [{ label: '甲', box }] }], ['render', { view: name, ...info }]])
    })

    it('R-GC-FLOW-04 交給 funLog 之內容為複本: 接收端改動它不影響回傳值、layout.json 與資料檔', async function() {
        let run = async (tag, funLog) => {
            let r = await WGuidechart(mk(tag, [view('v', 300)]), { capture: true, funLog })
            return { r: { ...r[0], files: null }, lay: readJson(r[0].files.layout), data: readJson(r[0].files.data) }
        }
        let labels = []
        let a = await run('log-a', (label, info) => {
            labels.push([label, info.view])
            if (label === 'render') {
                info.decisions[0].label = 'CHANGED'
                info.decisions[0].anchor.at = 9
                info.issues.push('X')
                info.notes.push('X')
            }
            else {
                info.regions[0].box.x1 = 9999
                info.regions[0].label = 'CHANGED'
            }
        })
        let b = await run('log-b', () => {})
        assert.deepEqual(labels, [['capture', 'v'], ['render', 'v']])
        assert.deepEqual(a, b)
        assert.equal(a.r.decisions[0].label, '甲')
    })

    it('R-GC-MEASURE-02 聯集外層給 mode: box 時, 本身無子內容之 canvas 成員量得外框(未給 mode 之成員沿用外層)', async function() {
        let one = (find, tag) => WGuidechart(mk(tag, [view('v', 300, { regions: [{ label: '甲', find }] })]), { capture: true })
        let r = await one({ union: [{ sel: '#a' }, { sel: '#c' }], mode: 'box' }, 'union-box')
        assert.deepEqual(readJson(r[0].files.data).regions[0].box, { x1: 298, y1: 198, x2: 1202, y2: 402 })
        let e = await rejectOf(one({ union: [{ sel: '#a' }, { sel: '#c' }] }, 'union-fit')) //外層未給者維持 fit
        assert.equal(e.code, 'E_BOX_NOT_FOUND')
    })

    it('R-GC-MEASURE-03 量得之字寬即繪製之字寬: 名稱含逗號者為單一字型名稱(不在者列 FONT_FALLBACK), 通用關鍵字為該通用字型', async function() {
        let label = 'MMMMWWWWiiii'
        for (let [k, [font, note]] of [['Arial, Georgia', true], ['monospace', false], ['serif', false], ['Microsoft JhengHei', process.platform === 'win32' ? false : null]].entries()) {
            let c = mk(`font${k}`, [view('v', 300, { regions: [{ label, find: { sel: '#a', mode: 'box' } }] })], { style: { font } })
            let r = await WGuidechart(c, { capture: true })
            let p = await real.newPage({ viewport: { width: 1800, height: 1200 }, deviceScaleFactor: 1 })
            await p.setContent(`<html><body style="margin:0">${fs.readFileSync(r[0].files.svg, 'utf8')}</body></html>`)
            let drawn = await p.evaluate(() => document.querySelector('text').getComputedTextLength())
            await p.close()
            assert.equal(r[0].decisions[0].len - 2 * WGuidechart.defaultLayout.pad, Math.ceil(drawn - 0.01), `${font} ${drawn}`)
            if (note !== null) {
                assert.equal(r[0].notes.some((n) => n.code === 'FONT_FALLBACK'), note, font)
            }
        }
    })

    it('R-GC-SVG-01 陰影之位移大於畫布留白時亦連續而無硬邊: 上下(低矮之圖)、左右(狹窄之圖)各兩向', async function() {
        let blur = 30
        let p = await real.newPage()
        for (let [tag, dx, dy, crop] of [['down', 0, 100, [0, 0, 1600, 60]], ['up', 0, -100, [0, 0, 1600, 60]], ['right', 100, 0, [0, 0, 60, 900]], ['left', -100, 0, [0, 0, 60, 900]]]) {
            let c = mk(`shadow-${tag}`, [view('v', 300, { regions: [], crop })], { style: { shadow: { dx, dy, blur, color: '#000000', opacity: 1 } }, layout: { ext: 0 } })
            let r = await WGuidechart(c, { capture: true })
            let m = fs.readFileSync(r[0].files.svg, 'utf8').match(/<image x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/).slice(1).map(Number)
            //自截圖之邊緣朝位移方向往外至畫布邊緣, 各像素之暗度(255 減亮度)
            let a = await p.evaluate(async ({ b64, m, dx, dy }) => {
                let img = new Image()
                img.src = `data:image/png;base64,${b64}`
                await img.decode()
                let cv = document.createElement('canvas')
                cv.width = img.width
                cv.height = img.height
                let g = cv.getContext('2d')
                g.drawImage(img, 0, 0)
                let px = g.getImageData(0, 0, img.width, img.height).data
                let [x, y, w, h] = m
                let sx = Math.sign(dx)
                let sy = Math.sign(dy)
                let cx = sx === 0 ? Math.round(x + w / 2) : (sx > 0 ? Math.ceil(x + w) : Math.floor(x) - 1)
                let cy = sy === 0 ? Math.round(y + h / 2) : (sy > 0 ? Math.ceil(y + h) : Math.floor(y) - 1)
                let out = []
                while (cx >= 0 && cy >= 0 && cx < img.width && cy < img.height) {
                    out.push(255 - px[(cy * img.width + cx) * 4])
                    cx += sx
                    cy += sy
                }
                return out
            }, { b64: fs.readFileSync(r[0].files.png).toString('base64'), m, dx, dy })
            assert.ok(a.length >= 100 + blur * 2.5, `${tag}: ${a.length}`)
            assert.ok(Math.max(...a) > 120, `${tag}: ${Math.max(...a)}`) //陰影在截圖之外
            assert.ok(a[a.length - 1] <= 3, `${tag}: ${a.slice(-5)}`)
            //相鄰像素之差不超過高斯模糊之最大斜率(1／(blur×√(2π)))之 2 倍
            let lim = Math.ceil(255 / (blur * Math.sqrt(2 * Math.PI)) * 2)
            a.slice(1).forEach((v, k) => assert.ok(Math.abs(a[k] - v) <= lim, `${tag} ${k}: ${a[k]} -> ${v}`))
        }
        await p.close()
    })

    it('R-GC-SVG-01 陰影於畫布內不被截斷: 低矮之圖、大 blur 之圖, 陰影之各邊逐列遞減至 0 而無斷階', async function() {
        for (let [tag, crop, blur] of [['low', [0, 0, 1600, 60], 10], ['blur', [0, 0, 1600, 900], 60]]) {
            //無功能區, 只有截圖與陰影; 陰影不位移以使上下對稱
            let c = mk(`shadow-${tag}`, [view('v', 300, { regions: [], crop })], { style: { shadow: { dx: 0, dy: 0, blur, color: '#000000', opacity: 1 } } })
            let r = await WGuidechart(c, { capture: true })
            let svg = fs.readFileSync(r[0].files.svg, 'utf8')
            let y = Number(svg.match(/<image x="[^"]+" y="([^"]+)"/)[1])
            let p = await real.newPage()
            //截圖寬度中央之一行: 由截圖上緣往上、下緣往下各列之暗度(255 減亮度)
            let dark = await p.evaluate(async ({ b64, y, h }) => {
                let img = new Image()
                img.src = `data:image/png;base64,${b64}`
                await img.decode()
                let cv = document.createElement('canvas')
                cv.width = img.width
                cv.height = img.height
                let g = cv.getContext('2d')
                g.drawImage(img, 0, 0)
                let px = g.getImageData(Math.round(img.width / 2), 0, 1, img.height).data
                let at = (k) => 255 - px[k * 4]
                let up = []
                for (let k = y - 1; k >= 0; k--) {
                    up.push(at(k))
                }
                let down = []
                for (let k = y + h; k < img.height; k++) {
                    down.push(at(k))
                }
                return { up, down }
            }, { b64: fs.readFileSync(r[0].files.png).toString('base64'), y, h: crop[3] })
            await p.close()
            for (let [side, a] of Object.entries(dark)) {
                assert.ok(a.length >= blur * 2.5, `${tag} ${side}: ${a.length}`)
                assert.ok(a[0] > 60, `${tag} ${side}: ${a.slice(0, 5)}`) //緊鄰截圖處有陰影
                //2 倍 blur 以內皆尚有陰影(被截斷者於其處驟降為 0)
                assert.ok(a.slice(0, Math.floor(blur * 1.8)).every((v) => v > 0), `${tag} ${side}: ${a.slice(0, 40)}`)
                //相鄰列之降幅不超過高斯模糊之最大斜率(1／(blur×√(2π)))之 2 倍
                let lim = Math.ceil(255 / (blur * Math.sqrt(2 * Math.PI)) * 2)
                a.slice(1).forEach((v, k) => assert.ok(a[k] - v <= lim, `${tag} ${side} row ${k}: ${a[k]} -> ${v}`))
            }
        }
    })

})
