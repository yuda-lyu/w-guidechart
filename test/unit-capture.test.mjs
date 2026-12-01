//取景之 find.fn 回傳值之判定(src/capture.mjs; 帳本 R-GC-ARG-02 O1、回呼之回傳值表「find.fn 經 page.evaluate 之回傳」; 第 795 項)
//  回傳須為 null／undefined 或一般物件(O1, wsemi isPlainObj: 原型為 Object.prototype 或 null, 不讀 Symbol.toStringTag)
//  經公開入口 WGuidechart, 注入非 Playwright 之瀏覽器與頁面替身(Playwright 之序列化回傳不會出現類別實例, 只有替身會); 不啟動真瀏覽器
//  通過判定之正向證據: 流程走到下一步「量框」(替身之量框一律拋錯 → E_BROWSER measuring failed), 不以「不是 E_BOX_NOT_FOUND」斷言
import fs from 'fs'
import path from 'path'
import vm from 'vm'
import assert from 'assert'
import WGuidechart from '../src/WGuidechart.mjs'
import measureInPage from '../src/measureInPage.mjs'


let fdTmp = path.resolve('./test/_tmp/capture')
let W = 1600
let H = 900

//只有檔頭與 IHDR 之 png(寬高等於視窗; 取景只讀其寬高)
let pngHead = () => {
    let b = Buffer.alloc(33)
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]).copy(b, 0)
    b.writeUInt32BE(13, 8)
    b.write('IHDR', 12, 'latin1')
    b.writeUInt32BE(W, 16)
    b.writeUInt32BE(H, 20)
    return b
}

//瀏覽器與頁面之替身: find.fn 之 evaluate 回傳 ret; 量框(measureInPage)一律拋錯; 其餘頁面操作(等字型、等影格)回 true
let mkBrowser = (findFn, ret) => {
    let st = { closed: 0, measured: 0 }
    let page = {
        evaluate: async (fn) => {
            if (fn === findFn) {
                return ret
            }
            if (fn === measureInPage) {
                st.measured++
                throw new Error('stub measuring')
            }
            return true
        },
        screenshot: async () => pngHead(),
        viewportSize: () => ({ width: W, height: H }),
        mouse: { move: async () => {} },
        context: () => ({ close: async () => {} }),
    }
    let browser = {
        newPage: async () => page,
        close: async () => {
            st.closed++
        },
    }
    return { st, browser }
}

let run = async (name, ret) => {
    let findFn = () => null
    let b = mkBrowser(findFn, ret)
    let conf = {
        dirWork: path.join(fdTmp, name),
        env: { launchBrowser: () => b.browser },
        capture: { settle: 'fonts' },
        views: [{ name: 'a', open: () => {}, regions: [{ label: '甲', find: { fn: findFn } }] }],
    }
    let err = await WGuidechart(conf, { capture: true }).then(() => null, (e) => e)
    return { err, st: b.st }
}

let BAD = 'find.fn must return { x1, y1, x2, y2 } of finite numbers or null: conf.views[0].regions[0].find'
let PASSED = 'measuring failed: conf.views[0].regions[0].find'


describe('unit-capture', function() {

    before(function() {
        fs.rmSync(fdTmp, { recursive: true, force: true })
    })

    after(function() {
        fs.rmSync(fdTmp, { recursive: true, force: true })
        try {
            fs.rmdirSync(path.resolve('./test/_tmp')) //尚有其他測試之暫存時非空, 略過
        }
        catch (err) {} // eslint-disable-line no-empty
    })

    it('find.fn 之回傳為類別實例(四值皆有效)→ 非一般物件 → reject E_BOX_NOT_FOUND, 不量框; 瀏覽器恰關閉一次', async function() {
        //O1: 類別實例非一般物件(舊判定 wsemi isobj 以 Object.prototype.toString 判而接受之)
        class Box {
            constructor() {
                this.x1 = 10
                this.y1 = 10
                this.x2 = 200
                this.y2 = 100
            }
        }
        for (let [k, ret] of [new Box(), Object.create(new Box())].entries()) {
            let r = await run(`klass${k}`, ret)
            assert.ok(r.err, 'must reject')
            assert.strictEqual(r.err.code, 'E_BOX_NOT_FOUND')
            assert.strictEqual(r.err.message, BAD)
            assert.strictEqual(r.st.measured, 0)
            assert.strictEqual(r.st.closed, 1)
        }
    })

    it('find.fn 之回傳為一般物件(Symbol.toStringTag 偽稱他種類、原型為 null、他 realm)→ 通過判定, 走到量框(替身拋錯 → E_BROWSER)', async function() {
        //O1: 不讀 Symbol.toStringTag(舊判定 isobj 讀之而判為無效); 原型為 null 與他 realm 之一般物件皆有效
        let rets = [
            { x1: 10, y1: 10, x2: 200, y2: 100, [Symbol.toStringTag]: 'Box' },
            Object.assign(Object.create(null), { x1: 10, y1: 10, x2: 200, y2: 100 }),
            vm.runInNewContext('({ x1: 10, y1: 10, x2: 200, y2: 100 })'),
        ]
        for (let [k, ret] of rets.entries()) {
            let r = await run(`plain${k}`, ret)
            assert.ok(r.err, 'must reject')
            assert.strictEqual(r.err.code, 'E_BROWSER', `case ${k}`)
            assert.strictEqual(r.err.message, PASSED)
            assert.strictEqual(r.st.measured, 1)
            assert.strictEqual(r.st.closed, 1)
        }
    })

    it('find.fn 之回傳為陣列、Map、函數 → E_BOX_NOT_FOUND', async function() {
        let rets = [[10, 10, 200, 100], new Map([['x1', 10]]), () => 1]
        for (let [k, ret] of rets.entries()) {
            let r = await run(`other${k}`, ret)
            assert.ok(r.err, 'must reject')
            assert.strictEqual(r.err.code, 'E_BOX_NOT_FOUND')
            assert.strictEqual(r.err.message, BAD)
            assert.strictEqual(r.st.measured, 0)
        }
    })

})
