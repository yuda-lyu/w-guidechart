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

    it('find.fn 之回傳之四值須為有限之原始 number(N3): 任一值為數字字串、NaN、Infinity、Number 物件、BigInt 或未給 → reject E_BOX_NOT_FOUND, 不量框', async function() {
        let good = { x1: 10, y1: 10, x2: 200, y2: 100 }
        let k = 0
        for (let key of Object.keys(good)) {
            for (let v of [String(good[key]), NaN, Infinity, Object(good[key]), BigInt(good[key]), undefined]) {
                let r = await run(`n3-${k++}`, { ...good, [key]: v })
                assert.deepStrictEqual([r.err && r.err.code, r.err && r.err.message, r.st.measured, r.st.closed], ['E_BOX_NOT_FOUND', BAD, 0, 1], `${key} ${typeof v} ${String(v)}`)
            }
        }
    })

    //R-GC-ARG-07: 瀏覽器(newPage、close)與頁面(screenshot、evaluate、viewportSize)之方法亦以 isUsableFun 判定
    //  不屬之者: async generator 函數(close 之函式體不執行即不關閉瀏覽器)、已撤銷之函數 Proxy(呼叫即拋 TypeError)、讀取標籤即拋錯之函數
    let revoked = (f) => {
        let r = Proxy.revocable(f, {})
        r.revoke()
        return r.proxy
    }
    //async generator 之呼叫次數以參數預設值計(呼叫時求值; 函式體不執行, 無法在內計數)
    let NOT_FUN = (called) => [
        ['generator', function * (a, b, c, n = called.n++) {}],
        ['async generator', async function * (a, b, c, n = called.n++) {}],
        ['已撤銷之函數 Proxy', revoked(() => {})],
        ['標籤讀取拋錯之函數', Object.defineProperty(() => {}, Symbol.toStringTag, {
            get: () => {
                throw new Error('tag secret')
            }
        })],
    ]

    //取景一圖(無功能區); 回 { err, opened, closed }; mut 改寫替身之瀏覽器與頁面
    let runStub = async (name, mut) => {
        let st = { closed: 0, opened: 0 }
        let page = {
            evaluate: async () => true,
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
        if (mut) {
            mut(browser, page)
        }
        let conf = {
            dirWork: path.join(fdTmp, name),
            env: { launchBrowser: () => browser },
            capture: { settle: 'fonts' },
            views: [{
                name: 'a',
                open: () => {
                    st.opened++
                },
                regions: [],
            }],
        }
        let err = await WGuidechart(conf, { capture: true }).then(() => null, (e) => e)
        return { err, st }
    }

    //通過判定之正向證據: 取景執行過 view.open, 走到繪製(替身無 setContent → E_BROWSER rendering failed)
    let PASSED_STUB = 'rendering failed: conf.views[0]'

    it('R-GC-ARG-07 替身之方法皆屬函數(原樣、bound、Proxy 包裝)→ 通過判定, 走到繪製(對照組)', async function() {
        let wraps = [
            (f) => f,
            (f) => f.bind(null),
            (f) => new Proxy(f, {}),
        ]
        for (let [k, wrap] of wraps.entries()) {
            let r = await runStub(`ok${k}`, (browser, page) => {
                browser.newPage = wrap(browser.newPage)
                browser.close = wrap(browser.close)
                page.screenshot = wrap(page.screenshot)
                page.evaluate = wrap(page.evaluate)
                page.viewportSize = wrap(page.viewportSize)
            })
            assert.ok(r.err && r.err.code === 'E_BROWSER' && r.err.message === PASSED_STUB, `wrap ${k}: ${r.err && r.err.message}`)
            assert.ok(r.st.opened === 1 && r.st.closed === 1, `wrap ${k}: ${JSON.stringify(r.st)}`)
        }
    })

    for (let [m, closedWant] of [['newPage', 1], ['close', 0]]) {
        it(`R-GC-ARG-07 launchBrowser 回傳之 ${m} 不屬函數 → E_BROWSER, 不呼叫它、不取景${closedWant ? ', 仍呼叫 close' : ''}`, async function() {
            let called = { n: 0 }
            for (let [k, [tag, v]] of NOT_FUN(called).entries()) {
                let r = await runStub(`${m}${k}`, (browser) => {
                    browser[m] = v
                })
                assert.ok(r.err, `${tag}: must reject`)
                assert.ok(r.err.code === 'E_BROWSER', `${tag}: code ${r.err.code}`)
                assert.ok(r.err.message === 'conf.env.launchBrowser must resolve to a browser with newPage and close', `${tag}: ${r.err.message}`)
                assert.ok(r.st.opened === 0 && r.st.closed === closedWant && called.n === 0, `${tag}: ${JSON.stringify(r.st)} called ${called.n}`)
            }
        })
    }

    for (let m of ['screenshot', 'evaluate', 'viewportSize']) {
        it(`R-GC-ARG-07 openPage 回傳之 page.${m} 不屬函數 → E_OPEN, 不呼叫它、不執行 view.open, 瀏覽器恰關閉一次`, async function() {
            let called = { n: 0 }
            for (let [k, [tag, v]] of NOT_FUN(called).entries()) {
                let r = await runStub(`${m}${k}`, (browser, page) => {
                    page[m] = v
                })
                assert.ok(r.err, `${tag}: must reject`)
                assert.ok(r.err.code === 'E_OPEN', `${tag}: code ${r.err.code}`)
                assert.ok(r.err.message === 'openPage must resolve to a page: conf.views[0]', `${tag}: ${r.err.message}`)
                assert.ok(r.st.opened === 0 && r.st.closed === 1 && called.n === 0, `${tag}: ${JSON.stringify(r.st)} called ${called.n}`)
            }
        })
    }

    //注入之頁面: 讀取方法或呼叫 viewportSize 拋錯者, 與缺方法者同一處置(帶 code, 頁面之 context 關閉, 瀏覽器恰關閉一次)
    let boom = () => {
        throw new Error('page secret')
    }
    let ctxCount = (page) => {
        let n = { v: 0 }
        page.context = () => ({
            close: async () => {
                n.v++
            },
        })
        return n
    }

    for (let m of ['screenshot', 'evaluate', 'viewportSize']) {
        it(`R-GC-ARG-07 openPage 回傳之 page.${m} 讀取拋錯 → E_OPEN(固定訊息, 原錯誤為 cause), 不執行 view.open, 頁面與瀏覽器皆關閉`, async function() {
            let n = null
            let r = await runStub(`get-${m}`, (browser, page) => {
                n = ctxCount(page)
                Object.defineProperty(page, m, { get: boom })
            })
            assert.ok(r.err, 'must reject')
            assert.strictEqual(r.err.code, 'E_OPEN')
            assert.strictEqual(r.err.message, 'openPage must resolve to a page: conf.views[0]')
            assert.strictEqual(r.err.cause && r.err.cause.message, 'page secret')
            assert.deepStrictEqual([r.st.opened, r.st.closed, n.v], [0, 1, 1])
        })
    }

    it('R-GC-CAP-01 page.viewportSize 呼叫拋錯、回傳物件之寬高讀取拋錯 → E_OPEN(固定訊息, 原錯誤為 cause); 回傳 null → E_OPEN; 頁面與瀏覽器皆關閉', async function() {
        let BAD_VP = 'reading the viewport failed: conf.views[0]'
        for (let [tag, fn, msg] of [
            ['throw', boom, BAD_VP],
            ['width', () => Object.defineProperty({ height: H }, 'width', { get: boom }), BAD_VP],
            ['null', () => null, 'page must have a fixed viewport: conf.views[0]'],
        ]) {
            let n = null
            let r = await runStub(`vp-${tag}`, (browser, page) => {
                n = ctxCount(page)
                page.viewportSize = fn
            })
            assert.ok(r.err, tag)
            assert.strictEqual(r.err.code, 'E_OPEN', tag)
            assert.strictEqual(r.err.message, msg, tag)
            assert.strictEqual(r.err.cause ? r.err.cause.message : null, msg === BAD_VP ? 'page secret' : null, tag)
            assert.deepStrictEqual([r.st.opened, r.st.closed, n.v], [1, 1, 1], tag)
        }
    })

    it('R-GC-ARG-07 關閉瀏覽器不經該函數自己之 call、apply: 其 call 被改寫者仍以瀏覽器為 this 恰關閉一次', async function() {
        let selfOk = 0
        let r = await runStub('close-call', (browser) => {
            let close0 = browser.close
            browser.close = function() {
                selfOk += this === browser ? 1 : 0
                return close0()
            }
            browser.close.call = boom
            browser.close.apply = boom
        })
        assert.strictEqual(r.err && r.err.message, PASSED_STUB)
        assert.deepStrictEqual([selfOk, r.st.closed], [1, 1])
    })

    it('R-GC-ERR-01 瀏覽器關閉完成後才了結(成功與失敗之路徑同一處); close 之 rejection 不取代原錯誤', async function() {
        let seq = []
        let r = await runStub('close-order', (browser) => {
            browser.close = async () => {
                await new Promise((resolve) => setTimeout(resolve, 30))
                seq.push('closed')
                throw new Error('close failed')
            }
        })
        seq.push('settled')
        assert.deepStrictEqual(seq, ['closed', 'settled'])
        assert.deepStrictEqual([r.err.code, r.err.message], ['E_BROWSER', PASSED_STUB])
    })

    it('R-GC-CAP-01 截圖為較大緩衝區之區段(byteOffset 不為 0)→ 讀得正確之寬高, 流程照走', async function() {
        let r = await runStub('offset', (browser, page) => {
            page.screenshot = async () => {
                let b = pngHead()
                let u = new Uint8Array(b.length + 7)
                u.set(b, 7)
                return u.subarray(7)
            }
        })
        assert.strictEqual(r.err && r.err.message, PASSED_STUB)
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
