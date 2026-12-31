//輸入檢測之測試(表驅動; dspec〈輸入參數之檢測機制〉V24): R-GC-ARG-01～05
//  必給鍵無效: 經公開入口 WGuidechart, 斷言 reject E_ARG 與訊息全文, 且無副作用(資料夾未建、launchBrowser 未被呼叫)
//  選填鍵無效: 經 parseConf(入口之檢測模組)斷言改用預設(K3)、數字字串轉為數值(K4); debug 之警告經入口斷言恰一次且不含值(K9)
import fs from 'fs'
import path from 'path'
import vm from 'vm'
import assert from 'assert'
import chkPath from 'wsemi/src/chkPath.mjs'
import WGuidechart from '../src/WGuidechart.mjs'
import parseConf from '../src/parseConf.mjs'
import { defaultStyle, defaultLayout } from '../src/defaults.mjs'


let fdTmp = path.resolve('./test/_tmp/conf')
let spy = () => {
    let st = { n: 0 }
    let launchBrowser = () => {
        st.n++
        throw new Error('must not launch')
    }
    return { st, launchBrowser }
}
let base = (dirWork, launchBrowser) => ({
    dirWork,
    env: { launchBrowser },
    views: [{ name: 'a', open: () => {}, regions: [{ label: '甲', find: { sel: '#x' } }] }],
})
let pc = (mut, opt) => {
    let c = base('./test/_tmp/conf/pc', () => null)
    if (mut) {
        mut(c)
    }
    return parseConf(c, opt)
}
let v0 = (P) => P.cfg.views[0]
let r0 = (P) => P.cfg.views[0].regions[0]

//必給鍵之無效輸入: [說明, 改寫, 訊息]
let NAME = 'invalid conf.views[0].name: must be a safe file name (letters, digits, . _ -; not reserved)'
let FIND = 'invalid conf.views[0].regions[0].find: must be a find object with exactly one of sel, at, fn, union'
class Klass {}
//路徑鍵(conf.dirWork、conf.dirPng)之訊息: 判定與訊息之單一實作為 wsemi chkPath(非空字串、不含 NUL 之二分; 第 795 項裁定改以之為底), 另本套件限至多 4096 字元
let STR = (p) => `invalid ${p}: must be a non-empty string`
let NUL = (p) => `invalid ${p}: must not contain a NUL character`
let LONG = (p) => `invalid ${p}: must be at most 4096 characters`
let WIN = (p) => `invalid ${p}: must not contain a name that is reserved on Windows or ends with a dot or space`
//Windows 上其他程式無法開啟或刪除之資料夾名(任一段); 只於 Windows 拒收
let WIN_BADS = ['./png.', './png ', 'wk./png', './nul/x', 'CON', 'a/com1']
let bads = [
    ['conf 為 null', (c) => null, 'invalid conf: must be a plain object'],
    ['conf 為陣列', (c) => [], 'invalid conf: must be a plain object'],
    ['conf 為類別實例', (c) => new Klass(), 'invalid conf: must be a plain object'],
    ['dirWork 未給', (c) => {
        delete c.dirWork
    }, STR('conf.dirWork')],
    ['dirWork 為 null', (c) => {
        c.dirWork = null
    }, STR('conf.dirWork')],
    ['dirWork 為空字串', (c) => {
        c.dirWork = ''
    }, STR('conf.dirWork')],
    ['dirWork 為數字', (c) => {
        c.dirWork = 5
    }, STR('conf.dirWork')],
    ['dirWork 含 NUL', (c) => {
        c.dirWork = 'a\0b'
    }, NUL('conf.dirWork')],
    ['dirWork 超過 4096 字元', (c) => {
        c.dirWork = 'a'.repeat(4097)
    }, LONG('conf.dirWork')],
    ['dirWork 為包裝字串', (c) => {
        c.dirWork = new String('x') // eslint-disable-line no-new-wrappers
    }, STR('conf.dirWork')],
    ['dirWork 之讀取拋錯', (c) => {
        Object.defineProperty(c, 'dirWork', {
            get() {
                throw new Error('x')
            },
            enumerable: true
        })
    }, STR('conf.dirWork')],
    //conf.dirPng 為寫入目標(K3 之例外; dspec §11〈寫入或刪除目標之路徑 opt 比照〉, 第 795 項): 給了而無效即拒, 不改用預設 <dirWork>/png
    ['dirPng 為數字', (c) => {
        c.dirPng = 5
    }, STR('conf.dirPng')],
    ['dirPng 為空字串', (c) => {
        c.dirPng = ''
    }, STR('conf.dirPng')],
    ['dirPng 含 NUL', (c) => {
        c.dirPng = 'a\0b'
    }, NUL('conf.dirPng')],
    ['dirPng 超過 4096 字元', (c) => {
        c.dirPng = 'a'.repeat(4097)
    }, LONG('conf.dirPng')],
    ['dirPng 為包裝字串', (c) => {
        c.dirPng = new String('x') // eslint-disable-line no-new-wrappers
    }, STR('conf.dirPng')],
    ['dirPng 之讀取拋錯', (c) => {
        Object.defineProperty(c, 'dirPng', {
            get() {
                throw new Error('x')
            },
            enumerable: true
        })
    }, STR('conf.dirPng')],
    ['env 未給', (c) => {
        delete c.env
    }, 'invalid conf.env: must be a plain object'],
    ['env 為陣列', (c) => {
        c.env = []
    }, 'invalid conf.env: must be a plain object'],
    ['launchBrowser 未給', (c) => {
        c.env = {}
    }, 'invalid conf.env.launchBrowser: must be a function'],
    ['launchBrowser 為字串', (c) => {
        c.env = { launchBrowser: 'chromium' }
    }, 'invalid conf.env.launchBrowser: must be a function'],
    ['views 未給', (c) => {
        delete c.views
    }, 'invalid conf.views: must be a non-empty array of plain objects'],
    ['views 為空陣列', (c) => {
        c.views = []
    }, 'invalid conf.views: must be a non-empty array of plain objects'],
    ['views 為物件', (c) => {
        c.views = {}
    }, 'invalid conf.views: must be a non-empty array of plain objects'],
    ['views[0] 為 null', (c) => {
        c.views = [null]
    }, 'invalid conf.views[0]: must be a plain object'],
    ['views[0] 為字串', (c) => {
        c.views = ['a']
    }, 'invalid conf.views[0]: must be a plain object'],
    ['name 未給', (c) => {
        delete c.views[0].name
    }, NAME],
    ['name 為空字串', (c) => {
        c.views[0].name = ''
    }, NAME],
    ['name 含 ..', (c) => {
        c.views[0].name = '../x'
    }, NAME],
    ['name 含斜線', (c) => {
        c.views[0].name = 'a/b'
    }, NAME],
    ['name 含反斜線', (c) => {
        c.views[0].name = 'a\\b'
    }, NAME],
    ['name 為保留名', (c) => {
        c.views[0].name = 'con'
    }, NAME],
    ['name 為帶副檔名之保留名', (c) => {
        c.views[0].name = 'NUL.txt'
    }, NAME],
    ['name 以 . 結尾', (c) => {
        c.views[0].name = 'x.'
    }, NAME],
    ['name 以 .layout 結尾', (c) => {
        c.views[0].name = 'x.Layout'
    }, NAME],
    ['name 以 . 開頭', (c) => {
        c.views[0].name = '.x'
    }, NAME],
    ['name 超過 100 字元', (c) => {
        c.views[0].name = 'a'.repeat(101)
    }, NAME],
    ['name 為數字', (c) => {
        c.views[0].name = 5
    }, NAME],
    ['name 重複(不分大小寫)', (c) => {
        c.views.push({ name: 'A', open: () => {}, regions: [] })
    }, 'invalid conf.views[1].name: must be unique among conf.views (case-insensitive)'],
    ['open 未給', (c) => {
        delete c.views[0].open
    }, 'invalid conf.views[0].open: must be a function'],
    ['open 為字串', (c) => {
        c.views[0].open = 'page.goto()'
    }, 'invalid conf.views[0].open: must be a function'],
    ['regions 未給', (c) => {
        delete c.views[0].regions
    }, 'invalid conf.views[0].regions: must be an array of plain objects'],
    ['regions 為物件', (c) => {
        c.views[0].regions = {}
    }, 'invalid conf.views[0].regions: must be an array of plain objects'],
    ['regions[0] 為數字', (c) => {
        c.views[0].regions = [5]
    }, 'invalid conf.views[0].regions[0]: must be a plain object'],
    ['label 未給', (c) => {
        delete c.views[0].regions[0].label
    }, 'invalid conf.views[0].regions[0].label: must be a non-empty well-formed string without control characters'],
    ['label 為空字串', (c) => {
        c.views[0].regions[0].label = ''
    }, 'invalid conf.views[0].regions[0].label: must be a non-empty well-formed string without control characters'],
    ['label 含換行', (c) => {
        c.views[0].regions[0].label = '甲\n乙'
    }, 'invalid conf.views[0].regions[0].label: must be a non-empty well-formed string without control characters'],
    ['label 含孤立代理字元', (c) => {
        c.views[0].regions[0].label = '甲\uD800乙'
    }, 'invalid conf.views[0].regions[0].label: must be a non-empty well-formed string without control characters'],
    ['label 為數字', (c) => {
        c.views[0].regions[0].label = 5
    }, 'invalid conf.views[0].regions[0].label: must be a non-empty well-formed string without control characters'],
    ['find 未給', (c) => {
        delete c.views[0].regions[0].find
    }, FIND],
    ['find 為空物件', (c) => {
        c.views[0].regions[0].find = {}
    }, FIND],
    ['find 給兩種', (c) => {
        c.views[0].regions[0].find = { sel: '#a', at: [1, 2] }
    }, FIND],
    ['find 為字串', (c) => {
        c.views[0].regions[0].find = '#a'
    }, FIND],
    ['find.sel 為空字串', (c) => {
        c.views[0].regions[0].find = { sel: '' }
    }, 'invalid conf.views[0].regions[0].find.sel: must be a non-empty string'],
    ['find.at 長度 1', (c) => {
        c.views[0].regions[0].find = { at: [1] }
    }, 'invalid conf.views[0].regions[0].find.at: must be an array of two non-negative numbers'],
    ['find.at 含負數', (c) => {
        c.views[0].regions[0].find = { at: [-1, 2] }
    }, 'invalid conf.views[0].regions[0].find.at: must be an array of two non-negative numbers'],
    ['find.at 含非數字字串', (c) => {
        c.views[0].regions[0].find = { at: ['a', 2] }
    }, 'invalid conf.views[0].regions[0].find.at: must be an array of two non-negative numbers'],
    ['find.fn 為字串(原型之函式本體)', (c) => {
        c.views[0].regions[0].find = { fn: 'return {x1:0,y1:0,x2:9,y2:9}' }
    }, 'invalid conf.views[0].regions[0].find.fn: must be a function'],
    ['find.union 為空陣列', (c) => {
        c.views[0].regions[0].find = { union: [] }
    }, 'invalid conf.views[0].regions[0].find.union: must be a non-empty array of find objects'],
    ['find.union 之成員無效', (c) => {
        c.views[0].regions[0].find = { union: [{ sel: '#a' }, {}] }
    }, 'invalid conf.views[0].regions[0].find.union[1]: must be a find object with exactly one of sel, at, fn, union'],
    ['find.union 自我參照', (c) => {
        let f = { union: [] }
        f.union.push(f)
        c.views[0].regions[0].find = f
    }, 'invalid conf.views[0].regions[0].find.union[0]: must be a find object nested at most 8 levels without cycles'],
]


describe('unit-conf', function() {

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

    describe('R-GC-ARG-01 必給鍵無效即 reject E_ARG(訊息不含值), 且無副作用', function() {
        bads.forEach(([title, mut, msg], k) => {
            it(title, async function() {
                let dirWork = path.join(fdTmp, `bad${k}`)
                let s = spy()
                let c = base(dirWork, s.launchBrowser)
                let r = mut(c)
                if (r !== undefined) {
                    c = r
                }
                let err = null
                try {
                    await WGuidechart(c, { capture: true })
                }
                catch (e) {
                    err = e
                }
                assert.ok(err, 'must reject')
                assert.strictEqual(err.code, 'E_ARG')
                assert.strictEqual(err.message, msg)
                assert.strictEqual(s.st.n, 0) //未起瀏覽器
                assert.strictEqual(fs.existsSync(dirWork), false) //未建資料夾(V17)
            })
        })

        it('WGuidechart 不同步拋錯(回傳 Promise 之入口一律 reject)', function() {
            let p = WGuidechart(undefined)
            assert.ok(p instanceof Promise)
            return p.then(() => assert.fail('must reject'), (e) => assert.strictEqual(e.code, 'E_ARG'))
        })

        it('opt.names 含不存在之圖名 → reject E_VIEW_NOT_FOUND(帶索引不帶值), 且無副作用', async function() {
            let dirWork = path.join(fdTmp, 'names')
            let s = spy()
            let err = await WGuidechart(base(dirWork, s.launchBrowser), { names: ['a', 'secretName'] }).catch((e) => e)
            assert.strictEqual(err.code, 'E_VIEW_NOT_FOUND')
            assert.strictEqual(err.message, 'view not found: opt.names[1]')
            assert.strictEqual(s.st.n, 0)
            assert.strictEqual(fs.existsSync(dirWork), false)
        })
    })

    describe('R-GC-ARG-02 選填鍵無效視為未給、改用預設(K3); 數字字串轉為數值(K4)', function() {
        let rows = [
            ['dirPng 未給 → <dirWork>/png', null, (P) => P.cfg.dirs.png, path.resolve('./test/_tmp/conf/pc/png')],
            ['dirPng 為 null → 預設(未給)', (c) => {
                c.dirPng = null
            }, (P) => P.cfg.dirs.png, path.resolve('./test/_tmp/conf/pc/png')],
            ['dirPng 有效', (c) => {
                c.dirPng = './test/_tmp/conf/out'
            }, (P) => P.cfg.dirs.png, path.resolve('./test/_tmp/conf/out')],
            ['style 為字串 → 整份預設', (c) => {
                c.style = 'red'
            }, (P) => v0(P).st, defaultStyle],
            ['style.frame 屬性斷開之字串 → 預設', (c) => {
                c.style = { frame: '#f00" data-x="1' }
            }, (P) => v0(P).st.frame, '#FF0606'],
            ['style.frame 英文色名有效', (c) => {
                c.style = { frame: 'red' }
            }, (P) => v0(P).st.frame, 'red'],
            ['style.frame #abc 有效', (c) => {
                c.style = { frame: '#abc' }
            }, (P) => v0(P).st.frame, '#abc'],
            ['style.font 含引號 → 預設', (c) => {
                c.style = { font: 'A"B' }
            }, (P) => v0(P).st.font, 'Microsoft JhengHei'],
            ['style.font 含 < → 預設', (c) => {
                c.style = { font: 'A<B' }
            }, (P) => v0(P).st.font, 'Microsoft JhengHei'],
            ['style.font 含孤立代理字元 → 預設', (c) => {
                c.style = { font: 'A\uDC00B' }
            }, (P) => v0(P).st.font, 'Microsoft JhengHei'],
            ['label 含擴充平面字元(成對代理)有效', (c) => {
                c.views[0].regions[0].label = '甲𠀀'
            }, (P) => r0(P).label, '甲𠀀'],
            ['style.font 有效', (c) => {
                c.style = { font: 'Arial' }
            }, (P) => v0(P).st.font, 'Arial'],
            ['style.fs 數字字串 → 數值', (c) => {
                c.style = { fs: ' 30 ' }
            }, (P) => v0(P).st.fs, 30],
            ['style.fs 為 0 → 預設', (c) => {
                c.style = { fs: 0 }
            }, (P) => v0(P).st.fs, 36],
            ['style.fs 超過 400 → 預設', (c) => {
                c.style = { fs: 401 }
            }, (P) => v0(P).st.fs, 36],
            ['style.fs 為 true → 預設', (c) => {
                c.style = { fs: true }
            }, (P) => v0(P).st.fs, 36],
            ['style.fs 為包裝數字 → 預設', (c) => {
                c.style = { fs: new Number(30) } // eslint-disable-line no-new-wrappers
            }, (P) => v0(P).st.fs, 36],
            ['style.fs 為 BigInt → 預設', (c) => {
                c.style = { fs: 30n }
            }, (P) => v0(P).st.fs, 36],
            ['style.fs 為 NaN → 預設', (c) => {
                c.style = { fs: NaN }
            }, (P) => v0(P).st.fs, 36],
            ['style.fs 為 \'0x10\' → 預設', (c) => {
                c.style = { fs: '0x10' }
            }, (P) => v0(P).st.fs, 36],
            ['style.shadow 為 null → 不加陰影', (c) => {
                c.style = { shadow: null }
            }, (P) => v0(P).st.shadow, null],
            ['style.shadow 只給 blur → 逐鍵合併', (c) => {
                c.style = { shadow: { blur: 5 } }
            }, (P) => v0(P).st.shadow, { ...defaultStyle.shadow, blur: 5 }],
            ['style.shadow 之 opacity 超出 → 該鍵預設', (c) => {
                c.style = { shadow: { opacity: 2 } }
            }, (P) => v0(P).st.shadow, defaultStyle.shadow],
            ['style.shadow 為字串 → 預設', (c) => {
                c.style = { shadow: 'x' }
            }, (P) => v0(P).st.shadow, defaultStyle.shadow],
            ['各圖之 style 覆寫全域', (c) => {
                c.style = { fs: 30 }
                c.views[0].style = { frame: 'blue' }
            }, (P) => [v0(P).st.fs, v0(P).st.frame], [30, 'blue']],
            ['layout.ext 數字字串 → 數值', (c) => {
                c.layout = { ext: '100' }
            }, (P) => v0(P).lay.ext, 100],
            ['layout.ext 為 Infinity → 預設', (c) => {
                c.layout = { ext: Infinity }
            }, (P) => v0(P).lay.ext, 100],
            ['layout.minGap 含空白之數字字串 → 數值', (c) => {
                c.layout = { minGap: ' 40 ' }
            }, (P) => v0(P).lay.minGap, 40],
            ['layout.tierGap 為 null → null', (c) => {
                c.layout = { tierGap: null }
            }, (P) => v0(P).lay.tierGap, null],
            ['layout.tierGap 為 0 → 預設 null', (c) => {
                c.layout = { tierGap: 0 }
            }, (P) => v0(P).lay.tierGap, null],
            ['layout.tierGap 有效', (c) => {
                c.layout = { tierGap: 60 }
            }, (P) => v0(P).lay.tierGap, 60],
            ['layout.spread 非列舉 → 預設', (c) => {
                c.layout = { spread: 'wide' }
            }, (P) => v0(P).lay.spread, 'even'],
            ['layout.join 大寫 → 預設', (c) => {
                c.layout = { join: 'L' }
            }, (P) => v0(P).lay.join, 'l'],
            ['layout.sideEdges 為 \'false\' → 預設(B1 只收布林)', (c) => {
                c.layout = { sideEdges: 'false' }
            }, (P) => v0(P).lay.sideEdges, true],
            ['layout.sideEdges 為 false 有效', (c) => {
                c.layout = { sideEdges: false }
            }, (P) => v0(P).lay.sideEdges, false],
            ['layout.canvasW 為小數 → 預設', (c) => {
                c.layout = { canvasW: 1.5 }
            }, (P) => v0(P).lay.canvasW, 0],
            ['layout.canvasW 數字字串 → 數值', (c) => {
                c.layout = { canvasW: '2000' }
            }, (P) => v0(P).lay.canvasW, 2000],
            ['layout 為陣列 → 整份預設', (c) => {
                c.layout = []
            }, (P) => v0(P).lay, defaultLayout],
            ['capture 未給 → 預設', null, (P) => P.cfg.capture, { mousePark: [1000, 4], settle: 'stable', settleMs: 5000 }],
            ['capture.mousePark 為 null → 不停放', (c) => {
                c.capture = { mousePark: null }
            }, (P) => P.cfg.capture.mousePark, null],
            ['capture.mousePark 長度 1 → 預設', (c) => {
                c.capture = { mousePark: [1] }
            }, (P) => P.cfg.capture.mousePark, [1000, 4]],
            ['capture.mousePark 數字字串 → 數值', (c) => {
                c.capture = { mousePark: ['10', '20'] }
            }, (P) => P.cfg.capture.mousePark, [10, 20]],
            ['capture.settle 非列舉 → 預設', (c) => {
                c.capture = { settle: 'none' }
            }, (P) => P.cfg.capture.settle, 'stable'],
            ['capture.settle 為 fonts', (c) => {
                c.capture = { settle: 'fonts' }
            }, (P) => P.cfg.capture.settle, 'fonts'],
            ['capture.settleMs 為 0 → 預設', (c) => {
                c.capture = { settleMs: 0 }
            }, (P) => P.cfg.capture.settleMs, 5000],
            ['capture.settleMs 超過計時上限 → 預設', (c) => {
                c.capture = { settleMs: 2147483648 }
            }, (P) => P.cfg.capture.settleMs, 5000],
            ['capture.settleMs 數字字串 → 數值', (c) => {
                c.capture = { settleMs: '300' }
            }, (P) => P.cfg.capture.settleMs, 300],
            ['crop 長度 3 → 預設(全畫面)', (c) => {
                c.views[0].crop = [0, 0, 10]
            }, (P) => v0(P).crop, null],
            ['crop x1 ≥ x2 → 預設', (c) => {
                c.views[0].crop = [10, 0, 5, 5]
            }, (P) => v0(P).crop, null],
            ['crop 含小數 → 預設', (c) => {
                c.views[0].crop = [0, 0, 10.5, 10]
            }, (P) => v0(P).crop, null],
            ['crop 數字字串 → 數值', (c) => {
                c.views[0].crop = ['0', '0', '100', '100']
            }, (P) => v0(P).crop, [0, 0, 100, 100]],
            ['覆寫 side 非列舉 → 視為未給', (c) => {
                c.views[0].regions[0].side = 'up'
            }, (P) => r0(P).ovr, {}],
            ['覆寫 ax 超出 0～1 → 視為未給', (c) => {
                c.views[0].regions[0].ax = 2
            }, (P) => r0(P).ovr, {}],
            ['覆寫 anchor 缺 at → 整個 anchor 視為未給', (c) => {
                c.views[0].regions[0].anchor = { edge: 'top' }
            }, (P) => r0(P).ovr, {}],
            ['覆寫 anchor 有效', (c) => {
                c.views[0].regions[0].anchor = { edge: 'right', at: '0.5' }
            }, (P) => r0(P).ovr, { anchor: { edge: 'right', at: 0.5 } }],
            ['覆寫 tier 為 4 → 視為未給(至多 3)', (c) => {
                c.views[0].regions[0].tier = 4
            }, (P) => r0(P).ovr, {}],
            ['覆寫 tier 數字字串 → 數值', (c) => {
                c.views[0].regions[0].tier = '1'
            }, (P) => r0(P).ovr, { tier: 1 }],
            ['覆寫 x 非數字 → 視為未給; dx 有效', (c) => {
                c.views[0].regions[0].x = 'a'
                c.views[0].regions[0].dx = -50
            }, (P) => r0(P).ovr, { dx: -50 }],
            ['覆寫 join 非列舉 → 視為未給', (c) => {
                c.views[0].regions[0].join = 'x'
            }, (P) => r0(P).ovr, {}],
            ['find.mode 非列舉 → fit; pad 預設 fit 為 6', (c) => {
                c.views[0].regions[0].find = { sel: '#a', mode: 'x' }
            }, (P) => [r0(P).find.mode, r0(P).find.pad], ['fit', 6]],
            ['find.mode 為 box → pad 預設 2', (c) => {
                c.views[0].regions[0].find = { sel: '#a', mode: 'box' }
            }, (P) => r0(P).find.pad, 2],
            ['find.fn → pad 預設 2, arg 原樣', (c) => {
                c.views[0].regions[0].find = { fn: () => null, arg: { k: 1 } }
            }, (P) => [r0(P).find.pad, r0(P).find.arg], [2, { k: 1 }]],
            ['find.pad 為負 → 預設', (c) => {
                c.views[0].regions[0].find = { sel: '#a', pad: -1 }
            }, (P) => r0(P).find.pad, 6],
            ['find.minW 非數字 → 0; at 數字字串 → 數值', (c) => {
                c.views[0].regions[0].find = { at: ['10', 20], minW: 'a', minH: '30' }
            }, (P) => [r0(P).find.at, r0(P).find.minW, r0(P).find.minH], [[10, 20], 0, 30]],
            ['未宣告之鍵忽略(V7)', (c) => {
                c.views[0].cap = '某圖'
                c.views[0].openOpt = { a: 1 }
            }, (P) => v0(P).src.cap, '某圖'],
            //opt 本身與 opt.names 為 K3 之例外(第 795 項裁定): 給了而無效即拒, 見〈R-GC-ARG-06〉; 此表只列未給與維持 K3 之 opt.capture
            ['opt 未給(undefined) → 整份預設', null, (P) => P.o, { capture: false, debug: false, names: null, funLog: null, onTrace: null }, undefined],
            ['opt 為 null → 整份預設', null, (P) => P.o, { capture: false, debug: false, names: null, funLog: null, onTrace: null }, null],
            ['opt.capture 為 \'true\' → 預設 false(維持 K3: 只繪製, 不擴大寫入或執行範圍)', null, (P) => P.o.capture, false, { capture: 'true' }],
            ['opt.names 為 undefined、null → 預設(全部)', null, (P) => [P.o.names, pc(null, { names: null }).o.names], [null, null], { names: undefined }],
            ['opt.names 為空陣列 → 有效(解析為空陣列; 處理零張圖見〈R-GC-ARG-06〉)', null, (P) => P.o.names, [], { names: [] }],
            ['opt.names 有效 → 快照', null, (P) => P.o.names, ['a', 'b'], { names: ['a', 'b'] }],
            ['opt.funLog、onTrace 非函數 → 預設', null, (P) => [P.o.funLog, P.o.onTrace], [null, null], { funLog: 5, onTrace: 'x' }],
            ['選填鍵之讀取拋錯 → 預設(V11)', (c) => {
                c.style = {}
                Object.defineProperty(c.style, 'fs', {
                    get() {
                        throw new Error('x')
                    },
                    enumerable: true
                })
            }, (P) => v0(P).st.fs, 36],
        ]
        rows.forEach(([title, mut, get, want, opt]) => {
            it(title, function() {
                let P = pc(mut, opt)
                assert.strictEqual(P.err, null, P.err && P.err.message)
                assert.deepStrictEqual(get(P), want)
            })
        })

        it('不改寫呼叫端之物件(V9): 深凍結之 conf 可解析且解析結果為新物件', function() {
            let deepFreeze = (o) => {
                if (o && typeof o === 'object' && !Object.isFrozen(o)) {
                    Object.freeze(o)
                    Object.values(o).forEach(deepFreeze)
                }
                return o
            }
            let c = base('./test/_tmp/conf/pc', () => null)
            c.style = { shadow: { blur: 5 } }
            c.layout = { ext: '100' }
            deepFreeze(c)
            let P = parseConf(c)
            assert.strictEqual(P.err, null)
            assert.notStrictEqual(v0(P).st.shadow, c.style.shadow)
            assert.strictEqual(c.layout.ext, '100')
        })
    })

    describe('R-GC-ARG-03 opt.debug 之警告: 每鍵恰一次、不含值, 經 funLog 或 console.warn', function() {

        it('debug 為 true 且有 funLog: 經公開入口, 兩個無效鍵各警告一次(訊息全文), 不含值', async function() {
            let logs = []
            let c = base(path.join(fdTmp, 'warn1'), spy().launchBrowser)
            c.style = { fs: 'secret-value-1', frame: 'secret-value-2' }
            delete c.views //使入口於檢測後 reject, 不起瀏覽器
            let err = await WGuidechart(c, { debug: true, funLog: (label, info) => logs.push([label, info]) }).catch((e) => e)
            assert.strictEqual(err.code, 'E_ARG')
            assert.deepStrictEqual(logs, [
                ['warn', { msg: '[w-guidechart] invalid conf.style.frame: must be a color #rgb, #rrggbb or a color name, using the default' }],
                ['warn', { msg: '[w-guidechart] invalid conf.style.fs: must be a positive number up to 400, using the default' }],
            ])
            assert.ok(!JSON.stringify(logs).includes('secret-value'))
        })

        it('debug 為 true 而無 funLog: 經 console.warn; debug 為 false: 不警告', async function() {
            let got = []
            let w0 = console.warn
            console.warn = (m) => got.push(m)
            try {
                let c = base(path.join(fdTmp, 'warn2'), spy().launchBrowser)
                c.layout = { ext: 'x' }
                delete c.views
                await WGuidechart(c, { debug: true }).catch(() => {})
                assert.deepStrictEqual(got, ['[w-guidechart] invalid conf.layout.ext: must be a non-negative number up to 10000, using the default'])
                got.length = 0
                await WGuidechart(c, { debug: false }).catch(() => {})
                await WGuidechart(c).catch(() => {})
                assert.deepStrictEqual(got, [])
            }
            finally {
                console.warn = w0
            }
        })

        it('debug 非布林視為 false', function() {
            let P = pc((c) => {
                c.style = { fs: 'x' }
            }, { debug: 'true' })
            assert.deepStrictEqual(P.warns, [])
        })
    })

    //R-GC-ARG-07: 本套件之函數皆以「呼叫後 await」使用; async generator 函數(呼叫只回傳產生器物件, 函式體不執行)與
    //  讀取即拋錯之函數(已撤銷之函數 Proxy、陷阱或標籤讀取拋錯者; dspec §4 V11)不屬之。必給鍵 → E_ARG, 選填鍵 → 視為未給(dspec §4 V5、§11 K3)
    //  斷言之實際值可能不可讀, 一律 assert.ok 加固定訊息(失敗時不對該值做 inspect)
    describe('R-GC-ARG-07 函數之判定: 7 個函數鍵 × 各類函數', function() {
        let revoked = (f) => {
            let r = Proxy.revocable(f, {})
            r.revoke()
            return r.proxy
        }
        let thr = () => {
            throw new Error('trap secret')
        }
        let bads = [
            ['generator 函數', function * () {}],
            ['generator 之 bound', function * () {}.bind(null)], // eslint-disable-line no-extra-bind
            ['generator 之 Proxy', new Proxy(function * () {}, {})],
            ['他 realm 之 generator', vm.runInNewContext('(function * () {})')],
            ['async generator 函數', async function * () {}],
            ['async generator 之 bound', async function * () {}.bind(null)], // eslint-disable-line no-extra-bind
            ['async generator 之 Proxy', new Proxy(async function * () {}, {})],
            ['他 realm 之 async generator', vm.runInNewContext('(async function * () {})')],
            ['已撤銷之函數 Proxy', revoked(() => {})],
            ['已撤銷之 async generator Proxy', revoked(async function * () {})],
            ['標籤讀取拋錯之函數', Object.defineProperty(() => {}, Symbol.toStringTag, { get: thr })],
            ['has 陷阱拋錯之函數 Proxy', new Proxy(() => {}, { has: thr })],
            ['get 陷阱拋錯之函數 Proxy', new Proxy(() => {}, { get: thr })],
            ['描述子陷阱拋錯之 async 函數 Proxy(原型鏈帶標籤)', new Proxy(async () => {}, { getOwnPropertyDescriptor: thr })],
            ['偽稱 [object Function] 之非函數物件', Object.defineProperty({}, Symbol.toStringTag, { value: 'Function' })],
        ]
        let goods = [
            ['一般函數', function () {}],
            ['箭頭函數', () => {}],
            ['async 函數', async () => {}],
            ['bound 函數', (() => {}).bind(null)], // eslint-disable-line no-extra-bind
            ['函數之 Proxy(未撤銷)', new Proxy(() => {}, {})],
            ['class', class {}],
            ['他 realm 之函數', vm.runInNewContext('(function () {})')],
            ['帶不可寫偽標籤之函數(F1 以 typeof 判)', Object.defineProperty(() => {}, Symbol.toStringTag, { value: 'Object' })],
        ]
        let set = {
            'conf.env.launchBrowser': (c, v) => {
                c.env.launchBrowser = v
            },
            'conf.views[0].open': (c, v) => {
                c.views[0].open = v
            },
            'conf.views[0].regions[0].find.fn': (c, v) => {
                c.views[0].regions[0].find = { fn: v }
            },
            'conf.env.openPage': (c, v) => {
                c.env.openPage = v
            },
            'conf.env.afterCapture': (c, v) => {
                c.env.afterCapture = v
            },
        }
        let got = {
            'conf.env.launchBrowser': (P) => P.cfg.env.launchBrowser,
            'conf.views[0].open': (P) => P.cfg.views[0].open,
            'conf.views[0].regions[0].find.fn': (P) => r0(P).find.fn,
            'conf.env.openPage': (P) => P.cfg.env.openPage,
            'conf.env.afterCapture': (P) => P.cfg.env.afterCapture,
            'opt.funLog': (P) => P.o.funLog,
            'opt.onTrace': (P) => P.o.onTrace,
        }
        let required = ['conf.env.launchBrowser', 'conf.views[0].open', 'conf.views[0].regions[0].find.fn']
        let optional = ['conf.env.openPage', 'conf.env.afterCapture', 'opt.funLog', 'opt.onTrace']
        let parse = (p, v) => {
            if (p.startsWith('opt.')) {
                return pc(null, { debug: true, [p.slice(4)]: v })
            }
            return pc((c) => set[p](c, v), { debug: true })
        }

        required.forEach((p) => {
            it(`必給 ${p}: 不屬函數者經公開入口 reject E_ARG, 無任何副作用`, async function() {
                for (let [k, [tag, v]] of bads.entries()) {
                    let s = spy()
                    let dirWork = path.join(fdTmp, `fun${required.indexOf(p)}-${k}`)
                    let c = base(dirWork, s.launchBrowser)
                    set[p](c, v)
                    let err = await WGuidechart(c, { capture: true }).then(() => null, (e) => e)
                    assert.ok(err, `${tag}: must reject`)
                    assert.ok(err.code === 'E_ARG', `${tag}: code ${err.code}`)
                    assert.ok(err.message === `invalid ${p}: must be a function`, `${tag}: ${err.message}`)
                    assert.ok(s.st.n === 0 && !fs.existsSync(dirWork), `${tag}: 不得起瀏覽器、不得建資料夾`)
                }
            })
        })

        optional.forEach((p) => {
            it(`選填 ${p}: 不屬函數者視為未給(null), debug 警告恰一則`, function() {
                for (let [tag, v] of bads) {
                    let P = parse(p, v)
                    assert.ok(P.err === null, `${tag}: must not reject`)
                    assert.ok(got[p](P) === null, `${tag}: must be treated as not given`)
                    assert.ok(P.warns.length === 1 && P.warns[0] === `[w-guidechart] invalid ${p}: must be a function, using the default`, `${tag}: ${P.warns.join(' | ')}`)
                }
            })
        })

        it('屬函數者(含 bound、Proxy、他 realm、帶偽標籤之函數)於 7 個函數鍵皆原樣採用', function() {
            for (let p of [...required, ...optional]) {
                for (let [tag, v] of goods) {
                    let P = parse(p, v)
                    assert.ok(P.err === null, `${p} ${tag}: must not reject`)
                    assert.ok(got[p](P) === v, `${p} ${tag}: must be used as given`)
                    assert.ok(P.warns.length === 0, `${p} ${tag}: ${P.warns.join(' | ')}`)
                }
            }
        })

        it('opt.funLog 為 async generator 函數時視為未給: 不呼叫它, 警告改經 console.warn(否則警告靜默丟失)', async function() {
            let got = []
            let n = 0
            let funLog = async function * (label, info, count = n++) {} //參數預設值於每次呼叫時求值(函式體則不執行), 以此計呼叫次數
            let w0 = console.warn
            console.warn = (m) => got.push(m)
            try {
                let c = base(path.join(fdTmp, 'funlog-ag'), spy().launchBrowser)
                c.layout = { ext: 'x' }
                delete c.views
                await WGuidechart(c, { debug: true, funLog }).catch(() => {})
            }
            finally {
                console.warn = w0
            }
            assert.ok(got.includes('[w-guidechart] invalid opt.funLog: must be a function, using the default'), got.join(' | '))
            assert.ok(got.includes('[w-guidechart] invalid conf.layout.ext: must be a non-negative number up to 10000, using the default'), got.join(' | '))
            assert.ok(n === 0)
        })
    })

    describe('R-GC-ARG-02 宣告表之逐鍵接線: style、layout 每鍵之無效值改用預設、有效值採用(含 debug 警告恰一則)', function() {
        let all = [
            ...Object.keys(defaultStyle).filter((k) => k !== 'shadow').map((k) => ['style', k, defaultStyle[k]]),
            ...Object.keys(defaultLayout).map((k) => ['layout', k, defaultLayout[k]]),
        ]
        all.forEach(([grp, key, def]) => {
            it(`${grp}.${key}`, function() {
                let bad = pc((c) => {
                    c[grp] = { [key]: 'zz"bad' } //非數字、非列舉、非布林、非顏色, 字型亦不收引號
                }, { debug: true })
                assert.strictEqual(bad.err, null)
                let got = grp === 'style' ? v0(bad).st[key] : v0(bad).lay[key]
                assert.deepStrictEqual(got, def) //無效 → 預設
                assert.strictEqual(bad.warns.length, 1)
                assert.ok(bad.warns[0].startsWith(`[w-guidechart] invalid conf.${grp}.${key}: must be `) && !bad.warns[0].includes('zz'))
                let valid = typeof def === 'number' ? def + (key === 'canvasW' ? 100 : 1) : typeof def === 'boolean' ? !def : def === null ? 50 : def
                if (key === 'spread') {
                    valid = 'near'
                }
                if (key === 'join') {
                    valid = 'auto'
                }
                if (['frame', 'lead', 'textColor'].includes(key)) {
                    valid = 'blue'
                }
                if (key === 'font') {
                    valid = 'Arial'
                }
                let g = pc((c) => {
                    c[grp] = { [key]: valid }
                })
                assert.deepStrictEqual(grp === 'style' ? v0(g).st[key] : v0(g).lay[key], valid) //有效 → 採用
            })
        })
    })

    describe('R-GC-ARG-01、02 外審補案: 偽陣列、空洞、可撤銷之 Proxy、拋錯之 Symbol.toStringTag、F1、XML 字元、find.arg', function() {
        let rejects = async (c, msg) => {
            let s = spy()
            let err = await WGuidechart(c, { capture: true }).then(() => null, (e) => e)
            assert.ok(err, 'must reject')
            assert.strictEqual(err.code, 'E_ARG')
            assert.strictEqual(err.message, msg)
            assert.strictEqual(s.st.n, 0)
        }
        let view = () => ({ name: 'a', open: () => {}, regions: [{ label: '甲', find: { sel: '#x' } }] })

        it('views 為偽陣列(Symbol.toStringTag 為 Array)→ E_ARG; views 有空洞 → E_ARG', async function() {
            let c = base(path.join(fdTmp, 'pseudo'), spy().launchBrowser)
            c.views = { 0: view(), length: 1, [Symbol.toStringTag]: 'Array' }
            await rejects(c, 'invalid conf.views: must be a non-empty array of plain objects')
            let c2 = base(path.join(fdTmp, 'hole'), spy().launchBrowser)
            c2.views = [, view()] // eslint-disable-line no-sparse-arrays
            await rejects(c2, 'invalid conf.views[0]: must be a plain object')
        })

        it('conf 之 Symbol.toStringTag 為拋錯之存取器 → 仍為一般物件、正常解析(不讀 toStringTag, 存取器未被呼叫, 原錯誤不逸出); conf 為可撤銷之 Proxy(已撤銷)→ E_ARG', async function() {
            //dspec §4 V4、§3.6 O1: 一般物件只看原型(Object.prototype 或 null), 不讀 Symbol.toStringTag(第 789 項改用 wsemi isPlainObj; 舊自寫版讀之而判為無效)
            let n = 0
            let P = pc((c) => {
                Object.defineProperty(c, Symbol.toStringTag, {
                    get() {
                        n++
                        throw new Error('tag secret')
                    }
                })
            })
            assert.strictEqual(P.err, null)
            assert.strictEqual(n, 0)
            assert.strictEqual(v0(P).name, 'a')
            let pr = Proxy.revocable(base(path.join(fdTmp, 'rev'), spy().launchBrowser), {})
            pr.revoke()
            await rejects(pr.proxy, 'invalid conf: must be a plain object')
        })

        it('選填之 style 為已撤銷之 Proxy → 預設; env.openPage 非函數 → 預設; env.afterCapture 非函數 → 預設', function() {
            let pr = Proxy.revocable({ fs: 30 }, {})
            pr.revoke()
            let P = pc((c) => {
                c.style = pr.proxy
                c.env.openPage = 'x'
                c.env.afterCapture = 5
            })
            assert.strictEqual(P.err, null)
            assert.deepStrictEqual(v0(P).st, defaultStyle)
            assert.strictEqual(P.cfg.env.openPage, null)
            assert.strictEqual(P.cfg.env.afterCapture, null)
        })

        it('R-GC-ARG-07 之簡例: async generator 函數作 onTrace → 預設 null; async 函數作 open 有效', function() {
            let P = pc((c) => {
                c.views[0].open = async () => {}
            }, { onTrace: async function * () {} })
            assert.strictEqual(P.err, null)
            assert.strictEqual(P.o.onTrace, null)
        })

        it('label 含 U+FFFE、C1 控制字元 U+0085 → E_ARG; font 含 U+0085 → 預設', async function() {
            for (let s of ['甲\uFFFE', '甲\u0085']) {
                let c = base(path.join(fdTmp, 'xml'), spy().launchBrowser)
                c.views[0].regions[0].label = s
                await rejects(c, 'invalid conf.views[0].regions[0].label: must be a non-empty well-formed string without control characters')
            }
            let P = pc((c) => {
                c.style = { font: 'A\u0085B' }
            })
            assert.strictEqual(v0(P).st.font, 'Microsoft JhengHei')
        })

        it('R-GC-FIND-01 聯集之成員未給 mode 者沿用其所屬聯集之 mode(逐層), 自己給者用自己之值; pad 之預設依生效之 mode', function() {
            let f = (find) => r0(pc((c) => {
                c.views[0].regions[0].find = find
            })).find
            let a = f({ union: [{ sel: '#a' }, { sel: '#b', mode: 'fit' }, { at: [1, 2] }], mode: 'box' })
            assert.deepStrictEqual(a.union.map((m) => [m.mode, m.pad]), [['box', 2], ['fit', 6], ['box', 2]])
            assert.deepStrictEqual([a.mode, a.pad], ['box', 2])
            //巢狀: 內層聯集未給者沿用外層, 再傳給其成員; 內層給者以內層為準
            let b = f({ union: [{ union: [{ sel: '#a' }, { sel: '#b', mode: 'fit' }] }, { union: [{ sel: '#c' }], mode: 'fit' }], mode: 'box' })
            assert.deepStrictEqual(b.union.map((m) => m.mode), ['box', 'fit'])
            assert.deepStrictEqual(b.union[0].union.map((m) => m.mode), ['box', 'fit'])
            assert.deepStrictEqual(b.union[1].union.map((m) => m.mode), ['fit'])
            //無效之 mode 視為未給, 同樣沿用
            assert.strictEqual(f({ union: [{ sel: '#a', mode: 'x' }], mode: 'box' }).union[0].mode, 'box')
            //成員自己給之 pad 不變
            assert.strictEqual(f({ union: [{ sel: '#a', pad: 9 }], mode: 'box' }).union[0].pad, 9)
        })

        it('R-GC-FIND-01 外層未給 mode 者之結果與核對鍵維持原值(既有之取景資料不因此過期); 外層為 box 者之核對鍵反映生效之 mode', function() {
            let key = (find) => r0(pc((c) => {
                c.views[0].regions[0].find = find
            })).findKey
            assert.strictEqual(key({ union: [{ sel: '#a' }, { sel: '#b', mode: 'box' }] }), '{"union":[{"sel":"#a","mode":"fit","pad":6},{"sel":"#b","mode":"box","pad":2}],"mode":"fit","pad":6}')
            assert.strictEqual(key({ sel: '#a' }), '{"sel":"#a","mode":"fit","pad":6}')
            assert.strictEqual(key({ union: [{ sel: '#a' }], mode: 'box' }), '{"union":[{"sel":"#a","mode":"box","pad":2}],"mode":"box","pad":2}')
            assert.strictEqual(key({ union: [{ sel: '#a' }], mode: 'box' }), key({ union: [{ sel: '#a', mode: 'box' }], mode: 'box' }))
        })

        it('R-GC-ARG-02 聯集至多 8 層(最外層為第 1 層): 8 層者收, 9 層者拒並指到第 9 層; 深層成員之警告帶完整路徑', function() {
            let nest = (n, leaf) => (n === 1 ? leaf : { union: [nest(n - 1, leaf)] })
            let P = (n, leaf, opt) => pc((c) => {
                c.views[0].regions[0].find = nest(n, leaf)
            }, opt)
            let p = (n) => `conf.views[0].regions[0].find${'.union[0]'.repeat(n - 1)}`
            assert.strictEqual(P(8, { sel: '#a' }).err, null)
            assert.strictEqual(P(9, { sel: '#a' }).err.message, `invalid ${p(9)}: must be a find object nested at most 8 levels without cycles`)
            assert.deepStrictEqual(P(3, { sel: '#a', mode: 'x' }, { debug: true }).warns, [`[w-guidechart] invalid ${p(3)}.mode: must be one of 'fit', 'box', using the default`])
        })

        it('R-GC-DATA-01 find.arg 之核對鍵: 鍵之次序亦算在內(次序不同即不同, 次序相同即相同)', function() {
            let key = (arg) => r0(pc((c) => {
                c.views[0].regions[0].find = { fn: () => null, arg }
            })).findKey
            assert.notStrictEqual(key({ a: 1, b: 2 }), key({ b: 2, a: 1 }))
            assert.strictEqual(key({ a: 1, b: 2 }), key({ a: 1, b: 2 }))
        })

        it('find.arg 之快照含鍵 __proto__ 者照存為自有鍵, 不改變快照之原型', function() {
            let arg = JSON.parse('{"__proto__":{"x":1},"a":2}')
            let v = r0(pc((c) => {
                c.views[0].regions[0].find = { fn: () => null, arg }
            })).find.arg
            assert.deepStrictEqual(Object.keys(v), ['__proto__', 'a'])
            assert.strictEqual(Object.getPrototypeOf(v), Object.prototype)
            assert.strictEqual(v.x, undefined)
        })

        it('顏色只收 #rgb、#rrggbb 與 CSS 色名(不分大小寫, 原樣採用); 其他名稱改用預設並警告一則(4 個顏色鍵)', function() {
            let set = [
                ['frame', (v) => ({ frame: v }), (st) => st.frame, defaultStyle.frame],
                ['lead', (v) => ({ lead: v }), (st) => st.lead, defaultStyle.lead],
                ['textColor', (v) => ({ textColor: v }), (st) => st.textColor, defaultStyle.textColor],
                ['shadow.color', (v) => ({ shadow: { color: v } }), (st) => st.shadow.color, defaultStyle.shadow.color],
            ]
            for (let [key, mk, get, def] of set) {
                for (let v of ['RebeccaPurple', 'transparent', 'currentColor', '#AbC', '#A1b2C3']) {
                    let P = pc((c) => {
                        c.style = mk(v)
                    }, { debug: true })
                    assert.strictEqual(get(v0(P).st), v, `${key} ${v}`)
                    assert.deepStrictEqual(P.warns, [])
                }
                for (let v of ['notacolor', 'none', 'inherit', 'burntsienna', 'rgb', '#ab', '#abcd', 'red;']) {
                    let P = pc((c) => {
                        c.style = mk(v)
                    }, { debug: true })
                    assert.strictEqual(get(v0(P).st), def, `${key} ${v}`)
                    assert.deepStrictEqual(P.warns, [`[w-guidechart] invalid conf.style.${key}: must be a color #rgb, #rrggbb or a color name, using the default`])
                }
            }
        })

        it('find.arg 之核對鍵帶型別: NaN 與 null、1n 與 2n、-0 與 0、undefined 與未給 各自區分或相同', function() {
            let key = (arg, has = true) => r0(pc((c) => {
                c.views[0].regions[0].find = has ? { fn: () => null, arg } : { fn: () => null }
            })).findKey
            assert.notStrictEqual(key(NaN), key(null))
            assert.notStrictEqual(key(1n), key(2n))
            assert.notStrictEqual(key(-0), key(0))
            assert.notStrictEqual(key({ a: 1 }), key({ a: '1' }))
            assert.notStrictEqual(key([1, 2]), key([2, 1]))
            assert.notStrictEqual(key(new Date(0)), key(new Date(1)))
            assert.strictEqual(key(undefined), key(null, false))
        })

        it('find.arg 檢測時不呼叫使用端之方法(toJSON、getter): 後續鍵無效而 reject 時 toJSON 未被呼叫', async function() {
            let arg = {
                calls: 0,
                toJSON() {
                    this.calls++
                    return this.calls
                },
            }
            let c = base(path.join(fdTmp, 'tojson'), spy().launchBrowser)
            c.views[0].regions[0].find = { fn: () => null, arg }
            c.views.push({ name: '', open: () => {}, regions: [] })
            await rejects(c, 'invalid conf.views[1].name: must be a safe file name (letters, digits, . _ -; not reserved)')
            assert.strictEqual(arg.calls, 0)
        })

        it('find.arg 為選填: 讀取拋錯、含存取器、循環參照、Map、函數 → 視為未給(undefined)並警告; 有效者以快照傳入(非同一參照, 內容相同)', function() {
            let cyc = { a: 1 }
            cyc.self = cyc
            let bads = [
                (f) => Object.defineProperty(f, 'arg', {
                    get() {
                        throw new Error('getter secret')
                    },
                    enumerable: true
                }),
                (f) => {
                    f.arg = {
                        get x() {
                            return 1
                        }
                    }
                },
                (f) => {
                    f.arg = cyc
                },
                (f) => {
                    f.arg = new Map([[1, 2]])
                },
                (f) => {
                    f.arg = () => 1
                },
            ]
            for (let b of bads) {
                let P = pc((c) => {
                    let f = { fn: () => null }
                    b(f)
                    c.views[0].regions[0].find = f
                }, { debug: true })
                assert.strictEqual(P.err, null)
                assert.strictEqual(r0(P).find.arg, undefined)
                assert.strictEqual(P.warns.length, 1)
                assert.ok(!P.warns[0].includes('secret'))
            }
            let a = { sel: '#list', n: [1, 2, { z: null }], d: new Date(5), big: 3n, neg: -0 }
            let P = pc((c) => {
                c.views[0].regions[0].find = { fn: () => null, arg: a }
            })
            assert.notStrictEqual(r0(P).find.arg, a)
            assert.deepStrictEqual(r0(P).find.arg, a)
            assert.ok(Object.is(r0(P).find.arg.neg, -0))
        })

        it('find.arg 之 Date 以內部槽判定: 另一執行環境之 Date(含無效日期)、子類別之實例皆收, 快照與核對鍵同本環境者; 只有其原型之物件、Date 之 Proxy 不收', function() {
            let run = (d) => {
                let P = pc((c) => {
                    c.views[0].regions[0].find = { fn: () => null, arg: { ok: 1, list: [d] } }
                }, { debug: true })
                return { arg: r0(P).find.arg, key: r0(P).findKey, warns: P.warns }
            }
            class Day extends Date {}
            for (let ms of [5, NaN]) {
                let want = run(new Date(ms))
                assert.deepStrictEqual([want.arg, want.warns], [{ ok: 1, list: [new Date(ms)] }, []])
                for (let d of [vm.runInNewContext(`new Date(${ms})`), new Day(ms)]) {
                    let r = run(d)
                    assert.deepStrictEqual(r, want)
                    assert.strictEqual(Object.getPrototypeOf(r.arg.list[0]), Date.prototype)
                }
            }
            //另一執行環境之物件、陣列亦收(各層)
            assert.deepStrictEqual(run(vm.runInNewContext('({ a: [new Date(5)] })')).arg, { ok: 1, list: [{ a: [new Date(5)] }] })
            for (let d of [Object.create(Date.prototype), new Proxy(new Date(5), {})]) {
                let r = run(d)
                assert.deepStrictEqual([r.arg, r.warns.length], [undefined, 1])
            }
        })

        it('style.font 至多 100 字元、頭尾不得為空白: 不合者改用預設, 警告指出該二限制', function() {
            let run = (font) => {
                let P = pc((c) => {
                    c.style = { font }
                }, { debug: true })
                return [v0(P).st.font, P.warns]
            }
            let long = 'A'.repeat(100)
            assert.deepStrictEqual(run(long), [long, []])
            let msg = '[w-guidechart] invalid conf.style.font: must be a font family name of at most 100 characters without quotes, markup characters or leading or trailing spaces, using the default'
            for (let font of [`${long}A`, ' Arial', 'Arial ', '\u3000Arial']) {
                assert.deepStrictEqual(run(font), [defaultStyle.font, [msg]], font)
            }
        })

        it('整數之鍵: 小數與超出範圍者改用預設, 警告指出該鍵之範圍; 數字字串轉為數值', function() {
            let run = (v) => {
                let P = pc((c) => {
                    c.layout = { canvasW: v }
                }, { debug: true })
                return [v0(P).lay.canvasW, P.warns]
            }
            let msg = '[w-guidechart] invalid conf.layout.canvasW: must be a non-negative integer up to 16384 (0 for auto), using the default'
            for (let v of [1.5, -1, 16385, 'x']) {
                assert.deepStrictEqual(run(v), [defaultLayout.canvasW, [msg]], String(v))
            }
            assert.deepStrictEqual([run('900'), run(16384)], [[900, []], [16384, []]])
        })

        it('圖名之檢測不隨執行之作業系統而異: 於其他作業系統亦拒 Windows 保留名與結尾之點', function() {
            let own = Object.getOwnPropertyDescriptor(process, 'platform')
            try {
                Object.defineProperty(process, 'platform', { ...own, value: 'linux' })
                for (let name of ['con', 'nul.txt', 'com1', 'a.']) {
                    let P = pc((c) => {
                        c.views[0].name = name
                    })
                    assert.strictEqual(P.err && P.err.message, NAME, name)
                }
            }
            finally {
                Object.defineProperty(process, 'platform', own)
            }
        })

        it('find.fn 之自訂 toString 拋錯不逸出(核對鍵以 Function.prototype.toString 取原始碼)', function() {
            let fn = () => null
            fn.toString = () => {
                throw new Error('fn string secret')
            }
            let P = pc((c) => {
                c.views[0].regions[0].find = { fn }
            })
            assert.strictEqual(P.err, null)
            assert.ok(r0(P).findKey.includes('() => null'))
        })
    })

    describe('R-GC-ARG-02 O1 一般物件之判定為 wsemi isPlainObj(第 789 項; dspec §3.6 O1、§4 V4)', function() {
        let rejects = async (c, msg) => {
            let err = await WGuidechart(c, { capture: true }).then(() => null, (e) => e)
            assert.ok(err, 'must reject')
            assert.strictEqual(err.code, 'E_ARG')
            assert.strictEqual(err.message, msg)
        }

        it('他 realm(vm 新 context)之一般物件為一般物件: conf 本身、conf.style、opt、find.arg 皆採用', function() {
            //O1: 原型為 Object.prototype(含他 realm 之原生 Object 原型)→ 有效; 舊自寫版只認本 realm 之 Object.prototype 而判為無效
            let lb = () => null
            let op = () => {}
            let c = vm.runInNewContext('({ dirWork: d, env: { launchBrowser: lb }, views: [{ name: "a", open: op, regions: [{ label: "甲", find: { sel: "#x" } }] }] })', { d: './test/_tmp/conf/realm', lb, op })
            let P = parseConf(c)
            assert.strictEqual(P.err, null)
            assert.strictEqual(v0(P).open, op)
            assert.strictEqual(r0(P).find.sel, '#x')
            let P2 = pc((c) => {
                c.style = vm.runInNewContext('({ fs: 30, shadow: { blur: 9 } })')
                c.views[0].regions[0].find = { fn: () => null, arg: vm.runInNewContext('({ k: 7, n: [1, { z: 2 }] })') }
            }, vm.runInNewContext('({ debug: true })'))
            assert.strictEqual(P2.err, null)
            assert.strictEqual(v0(P2).st.fs, 30) //style 採用
            assert.strictEqual(v0(P2).st.shadow.blur, 9) //style.shadow 採用
            assert.strictEqual(P2.o.debug, true) //opt 採用
            assert.deepStrictEqual(r0(P2).find.arg, { k: 7, n: [1, { z: 2 }] }) //find.arg 採用(快照為本 realm 之物件)
            assert.deepStrictEqual(P2.warns, [])
        })

        it('Symbol.toStringTag 偽稱他種類之一般物件仍為一般物件; 原型為 null 者為一般物件', function() {
            //O1: 不讀 Symbol.toStringTag; 原型為 null → 有效
            let P = pc((c) => {
                c.style = { [Symbol.toStringTag]: 'Array', fs: 30 }
                c.layout = Object.assign(Object.create(null), { ext: 12 })
            }, { debug: true })
            assert.strictEqual(P.err, null)
            assert.strictEqual(v0(P).st.fs, 30)
            assert.strictEqual(v0(P).lay.ext, 12)
            assert.deepStrictEqual(P.warns, [])
        })

        it('find.arg 之 Symbol.toStringTag 為存取器 → 檢測時不呼叫(R-GC-ARG-02: 檢測期間不呼叫使用端之方法), 快照照收資料屬性', function() {
            let n = 0
            let arg = {
                a: 1,
                get [Symbol.toStringTag]() {
                    n++
                    return 'Object'
                },
            }
            let P = pc((c) => {
                c.views[0].regions[0].find = { fn: () => null, arg }
            })
            assert.strictEqual(P.err, null)
            assert.strictEqual(n, 0)
            assert.deepStrictEqual(r0(P).find.arg, { a: 1 })
        })

        it('非一般物件仍無效: 選填之 style 為類別實例、Map、Date、陣列、函數、以類別實例為原型者、getPrototypeOf 陷阱拋錯之 Proxy → 預設並警告一則', function() {
            //O1 之無效: 陣列、Date、Map、類別實例、函數; 判型拋錯 → 不屬一般物件(不逸出)
            let throwProto = new Proxy({ fs: 30 }, {
                getPrototypeOf() {
                    throw new Error('proto secret')
                }
            })
            let bads = [new Klass(), new Map([['fs', 30]]), new Date(0), [30], () => 30, Object.create(new Klass()), throwProto]
            for (let b of bads) {
                let P = pc((c) => {
                    c.style = b
                }, { debug: true })
                assert.strictEqual(P.err, null)
                assert.deepStrictEqual(v0(P).st, defaultStyle)
                assert.deepStrictEqual(P.warns, ['[w-guidechart] invalid conf.style: must be a plain object, using the default'])
            }
        })

        it('必給之 conf: getPrototypeOf 陷阱拋錯之 Proxy → E_ARG(不逸出); 包裝一般物件而 getOwnPropertyDescriptor 陷阱拋錯之 Proxy → 屬一般物件, 讀鍵拋錯即該鍵無效(V11)→ E_ARG', async function() {
            //讀鍵經 wsemi getOptReader(第 795 項): 只取自有屬性之描述子, Proxy 只觸發 getOwnPropertyDescriptor 陷阱(get 陷阱不被諮詢, 見下一案)
            let c1 = new Proxy(base(path.join(fdTmp, 'proto'), spy().launchBrowser), {
                getPrototypeOf() {
                    throw new Error('proto secret')
                }
            })
            await rejects(c1, 'invalid conf: must be a plain object')
            let c2 = new Proxy(base(path.join(fdTmp, 'getter'), spy().launchBrowser), {
                getOwnPropertyDescriptor() {
                    throw new Error('desc secret')
                }
            })
            await rejects(c2, STR('conf.dirWork'))
            assert.ok(!fs.existsSync(path.join(fdTmp, 'proto')))
            assert.ok(!fs.existsSync(path.join(fdTmp, 'getter')))
        })
    })

    describe('R-GC-ARG-05 讀鍵經 wsemi getOptReader: 只讀自有屬性、每鍵只取一次; conf 與 opt 同法(第 795 項; dspec §4 V4 丙)', function() {
        let rejects = async (c, msg, dirWork) => {
            let s = spy()
            c.env.launchBrowser = s.launchBrowser
            let err = await WGuidechart(c, { capture: true }).then(() => null, (e) => e)
            assert.ok(err, 'must reject')
            assert.strictEqual(err.code, 'E_ARG')
            assert.strictEqual(err.message, msg)
            assert.strictEqual(s.st.n, 0) //未起瀏覽器
            assert.strictEqual(fs.existsSync(dirWork), false) //未建資料夾(V17)
        }
        //他 realm(vm 新 context)之 Object.prototype: 以之為原型者仍為一般物件(O1), 其上之鍵為繼承之鍵; 只汙染該 context, 不動本 realm
        let realmProto = (src) => {
            let ctx = vm.createContext({})
            vm.runInContext(src, ctx)
            return Object.getPrototypeOf(vm.runInContext('({})', ctx))
        }

        it('opt 只讀自有屬性: 繼承之 capture、debug、names、funLog、onTrace 皆視為未給; 自有之鍵照讀', function() {
            //V4: 只讀一般物件之自有屬性(舊版以 opt[k] 讀而採用繼承之鍵)
            let P0 = realmProto('Object.prototype.capture = true; Object.prototype.debug = true; Object.prototype.names = ["a"]; Object.prototype.funLog = () => {}; Object.prototype.onTrace = () => {}')
            let P = pc(null, Object.create(P0))
            assert.strictEqual(P.err, null)
            assert.deepStrictEqual(P.o, { capture: false, debug: false, names: null, funLog: null, onTrace: null })
            let fl = () => {}
            let P2 = pc(null, Object.assign(Object.create(P0), { capture: false, funLog: fl }))
            assert.strictEqual(P2.o.capture, false) //自有之 false 照讀(繼承之 true 不讀)
            assert.strictEqual(P2.o.funLog, fl)
            assert.strictEqual(P2.o.debug, false)
        })

        it('conf 與其下之物件(conf、views[i]、regions[j]、find)只讀自有屬性: 繼承之 dirPng、style、capture、crop、side、mode 皆視為未給', function() {
            //conf 之讀鍵與 opt 同法(主控定, 原則 4); 舊版以 o[k] 讀而採用繼承之鍵
            let P0 = realmProto('Object.prototype.dirPng = "./test/_tmp/conf/inherited"; Object.prototype.style = { fs: 30 }; Object.prototype.capture = { settle: "fonts" }; Object.prototype.crop = [0, 0, 10, 10]; Object.prototype.side = "left"; Object.prototype.mode = "box"')
            let own = (o) => Object.assign(Object.create(P0), o)
            let c = base('./test/_tmp/conf/pc', () => null)
            let find = own({ sel: '#x' })
            let reg = own({ label: '甲', find })
            let view = own({ name: 'a', open: () => {}, regions: [reg] })
            let P = parseConf(own({ dirWork: c.dirWork, env: c.env, views: [view] }))
            assert.strictEqual(P.err, null)
            assert.strictEqual(P.cfg.dirs.png, path.resolve('./test/_tmp/conf/pc/png')) //繼承之 dirPng 不讀
            assert.strictEqual(v0(P).st.fs, defaultStyle.fs) //繼承之 style 不讀
            assert.strictEqual(P.cfg.capture.settle, 'stable') //繼承之 capture 不讀
            assert.strictEqual(v0(P).crop, null) //views[0] 繼承之 crop 不讀
            assert.deepStrictEqual(r0(P).ovr, {}) //regions[0] 繼承之 side 不讀
            assert.strictEqual(r0(P).find.mode, 'fit') //find 繼承之 mode 不讀
        })

        it('必給之 conf.dirWork 只為繼承之鍵 → 視為未給 → E_ARG, 且無副作用', async function() {
            let dirWork = path.join(fdTmp, 'inheritedWork')
            let P0 = realmProto(`Object.prototype.dirWork = ${JSON.stringify(dirWork)}`)
            let c = Object.assign(Object.create(P0), base(dirWork, () => null))
            delete c.dirWork
            await rejects(c, STR('conf.dirWork'), dirWork)
        })

        it('Proxy 只觸發 getOwnPropertyDescriptor 陷阱(get 陷阱不被諮詢), 每個宣告之鍵恰取一次: opt、conf', function() {
            //getOptReader 之讀法: 只取一次描述子; 舊版以 o[k] 經 get 陷阱讀(get 陷阱拋錯時各鍵無效)
            let count = (target) => {
                let n = {}
                let p = new Proxy(target, {
                    getOwnPropertyDescriptor(t, k) {
                        n[k] = (n[k] || 0) + 1
                        return Reflect.getOwnPropertyDescriptor(t, k)
                    },
                    get() {
                        throw new Error('get secret')
                    },
                })
                return { n, p }
            }
            let fl = () => {}
            let po = count({ capture: true, debug: true, funLog: fl, names: ['a'] })
            let pcf = count(base('./test/_tmp/conf/pc', () => null))
            let P = parseConf(pcf.p, po.p)
            assert.strictEqual(P.err, null)
            assert.deepStrictEqual([P.o.capture, P.o.debug, P.o.funLog, P.o.names], [true, true, fl, ['a']])
            assert.deepStrictEqual(po.n, { debug: 1, funLog: 1, onTrace: 1, capture: 1, names: 1 })
            assert.strictEqual(v0(P).name, 'a')
            for (let k of ['dirWork', 'dirPng', 'env', 'style', 'layout', 'capture', 'views']) {
                assert.strictEqual(pcf.n[k], 1, k)
            }
        })

        it('同一物件被多處引用時每鍵仍只取一次(同一份讀取結果): 共用之 style 之 getter 只被呼叫 1 次, 兩處皆採用其值', function() {
            let n = 0
            let st = {
                get fs() {
                    n++
                    return 30 + n //每次讀取之值不同; 只讀一次則兩處相同
                },
            }
            let P = pc((c) => {
                c.style = st
                c.views[0].style = st
            })
            assert.strictEqual(P.err, null)
            assert.strictEqual(n, 1)
            assert.strictEqual(v0(P).st.fs, 31)
        })

        it('conf 內各物件未宣告之 debug、funLog 不生效: 不因之警告, 亦不呼叫其 funLog; 警告只經 opt.funLog(\'warn\', { msg }), 每次呼叫各一則', function() {
            //getOptReader 建立時會讀各物件之 debug 與 funLog, 本套件不用其寬鬆讀取 rd()(其警告出口之簽章與本套件 funLog 不同)
            let calls = 0
            let cf = () => {
                calls++
            }
            let P = pc((c) => {
                Object.assign(c, { debug: true, funLog: cf })
                c.style = { fs: 'bad', debug: true, funLog: cf }
            })
            assert.strictEqual(P.err, null)
            assert.deepStrictEqual(P.warns, [])
            assert.strictEqual(calls, 0)
            let logs = []
            for (let k = 0; k < 2; k++) {
                let P2 = pc((c) => {
                    Object.assign(c, { debug: true, funLog: cf })
                    c.style = { fs: 'bad' }
                }, { debug: true, funLog: (...a) => logs.push(a) })
                assert.deepStrictEqual(P2.warns, ['[w-guidechart] invalid conf.style.fs: must be a positive number up to 400, using the default'])
            }
            assert.strictEqual(calls, 0)
            assert.deepStrictEqual(logs, []) //parseConf 不直接呼叫 funLog(由入口送出 P.warns)
        })

    })

    describe('R-GC-ARG-06 K3 之例外之鍵: opt.names 與 opt 本身、路徑經 wsemi chkPath(第 795 項主控裁定)', function() {
        let OPT = 'invalid opt: must be a readable object'
        let NAMES = 'invalid opt.names: must be an array of non-empty strings'
        let NAMEK = (k) => `invalid opt.names[${k}]: must be a non-empty string`
        //經公開入口: reject E_ARG(固定訊息、不回顯值), 先於任何開頁與寫檔(未起瀏覽器、未建資料夾; V17)
        let rejectsOpt = async (opt, msg, tag) => {
            let dirWork = path.join(fdTmp, `ex${tag}`)
            let s = spy()
            let err = await WGuidechart(base(dirWork, s.launchBrowser), opt).then(() => null, (e) => e)
            assert.ok(err, 'must reject')
            assert.strictEqual(err.code, 'E_ARG')
            assert.strictEqual(err.message, msg)
            assert.strictEqual(s.st.n, 0) //未起瀏覽器
            assert.strictEqual(fs.existsSync(dirWork), false) //未建資料夾
        }

        it('opt 給了而非一般物件(類別實例、陣列、函數、字串、數字、0、空字串、false、已撤銷之 Proxy、getPrototypeOf 陷阱拋錯之 Proxy)→ reject E_ARG(opt 含 K3 例外之鍵 names; V4 丙), 無副作用', async function() {
            class Opt {
                constructor() {
                    this.capture = true
                    this.names = ['a']
                }
            }
            let rev = Proxy.revocable({ capture: true }, {})
            rev.revoke()
            let thr = new Proxy({ capture: true }, {
                getPrototypeOf() {
                    throw new Error('proto secret')
                }
            })
            let opts = [new Opt(), [true], () => {}, 'x', 5, 0, '', false, true, rev.proxy, thr]
            for (let [k, o] of opts.entries()) {
                await rejectsOpt(o, OPT, `nonplain${k}`)
            }
        })

        it('opt 為 undefined、null → 視為未給(取預設), 不拒', function() {
            for (let o of [undefined, null]) {
                let P = pc(null, o)
                assert.strictEqual(P.err, null)
                assert.deepStrictEqual(P.o, { capture: false, debug: false, names: null, funLog: null, onTrace: null })
            }
        })

        it('opt.names 給了而無效(非陣列、含非字串或空字串之元素、有空洞、偽陣列、讀取拋錯)→ reject E_ARG, 無副作用(舊: 改處理全部圖並覆寫其輸出)', async function() {
            let rev = Proxy.revocable([], {})
            rev.revoke()
            let thrElem = ['a']
            Object.defineProperty(thrElem, 1, {
                get() {
                    throw new Error('elem secret')
                },
                enumerable: true
            })
            let thrNames = {}
            Object.defineProperty(thrNames, 'names', {
                get() {
                    throw new Error('names secret')
                },
                enumerable: true
            })
            //整個鍵不可用者(非陣列、過長、讀取拋錯)為整個鍵之訊息
            let bad = [
                { names: 'a' }, { names: 5 }, { names: true }, { names: {} }, { names: { 0: 'a', length: 1 } },
                { names: new Map([[0, 'a']]) }, { names: () => ['a'] },
                { names: new String('a') }, // eslint-disable-line no-new-wrappers
                { names: new Array(100001) },
                { names: { [Symbol.toStringTag]: 'Array', 0: 'a', length: 1 } },
                { names: rev.proxy }, { names: thrElem }, thrNames,
            ]
            for (let [k, o] of bad.entries()) {
                await rejectsOpt(o, NAMES, `names${k}`)
            }
            //元素無效者(含空洞)之訊息指到第一個無效之索引
            let badElem = [
                [[''], 0], [['a', ''], 1], [[5], 0], [[null], 0], [[['a']], 0], [[undefined], 0], [['a', 'a', 5, ''], 2],
                [[, 'a'], 0], // eslint-disable-line no-sparse-arrays
                [['a', , 'a'], 1], // eslint-disable-line no-sparse-arrays
                [new Array(3), 0],
            ]
            for (let [k, [names, idx]] of badElem.entries()) {
                await rejectsOpt({ names }, NAMEK(idx), `namesElem${k}`)
            }
        })

        it('opt.names 無效之拒絕發生於警告之後、不吞其他鍵之警告: debug 時 capture 之警告仍經 funLog 送出, 之後 reject; 訊息不含值', async function() {
            let logs = []
            let dirWork = path.join(fdTmp, 'exwarn')
            let s = spy()
            let err = await WGuidechart(base(dirWork, s.launchBrowser), { debug: true, funLog: (label, info) => logs.push([label, info]), capture: 'secret-value', names: 'secret-names' }).then(() => null, (e) => e)
            assert.strictEqual(err.code, 'E_ARG')
            assert.strictEqual(err.message, NAMES)
            assert.deepStrictEqual(logs, [['warn', { msg: '[w-guidechart] invalid opt.capture: must be a boolean, using the default' }]])
            assert.ok(!JSON.stringify(logs).includes('secret') && !err.message.includes('secret'))
            assert.strictEqual(s.st.n, 0)
            assert.strictEqual(fs.existsSync(dirWork), false)
        })

        it('opt.capture 維持 K3(無效 → 預設 false 即只繪製, 不擴大寫入或執行範圍): 不拒, debug 時警告一則', function() {
            let P = pc(null, { debug: true, capture: 1 })
            assert.strictEqual(P.err, null)
            assert.strictEqual(P.o.capture, false)
            assert.deepStrictEqual(P.warns, ['[w-guidechart] invalid opt.capture: must be a boolean, using the default'])
        })

        //opt.names 三態: 未給(undefined、null)＝全部圖、空陣列＝零張圖、無效＝拒(第 795 項主控裁定; 空陣列舊制為處理全部圖, 會擴大寫入範圍)
        let mkZero = (tag) => {
            let st = { launch: 0, open: 0, openPage: 0, after: 0, log: 0, trace: 0 }
            let dirWork = path.join(fdTmp, `zero${tag}`)
            let conf = {
                dirWork,
                env: {
                    launchBrowser: () => {
                        st.launch++
                        throw new Error('stop at launch')
                    },
                    openPage: () => {
                        st.openPage++
                    },
                    afterCapture: () => {
                        st.after++
                    },
                },
                views: [
                    { name: 'a', open: () => st.open++, regions: [{ label: '甲', find: { sel: '#x' } }] },
                    { name: 'b', open: () => st.open++, regions: [] },
                ],
            }
            let opt = (more) => ({ funLog: () => st.log++, onTrace: () => st.trace++, ...more })
            return { st, dirWork, conf, opt }
        }

        it('opt.names 為空陣列 → 零張圖: resolve [], 不起瀏覽器、不開頁、不執行任何圖之 open、不建資料夾、不寫檔、無 funLog 與 onTrace 事件(取景與只繪製皆然)', async function() {
            //裁定: 依字面「沒有要處理的圖」; 舊制改處理全部圖(對全部圖開頁、執行 open 並覆寫輸出)
            for (let [k, capture] of [true, false].entries()) {
                let z = mkZero(`empty${k}`)
                let res = await WGuidechart(z.conf, z.opt({ names: [], capture }))
                assert.ok(Array.isArray(res) && res.length === 0, '須回傳空陣列')
                assert.deepStrictEqual(z.st, { launch: 0, open: 0, openPage: 0, after: 0, log: 0, trace: 0 })
                assert.strictEqual(fs.existsSync(z.dirWork), false) //未建資料夾即未寫任何檔
            }
        })

        it('opt.names 未給、null、非空 → 仍進入流程(以走到起瀏覽器為正向證據): 未給與 null 為全部圖, 非空為子集; 只有空陣列為零張圖', async function() {
            for (let [k, names] of [undefined, null, ['a'], ['a', 'b']].entries()) {
                let z = mkZero(`flow${k}`)
                let err = await WGuidechart(z.conf, z.opt({ names, capture: true })).then(() => null, (e) => e)
                assert.ok(err, 'must reject at launch')
                assert.strictEqual(err.code, 'E_BROWSER') //launchBrowser 拋錯之固定訊息
                assert.strictEqual(err.message, 'conf.env.launchBrowser failed')
                assert.strictEqual(z.st.launch, 1)
            }
        })

        it('opt.names 為空陣列仍先檢測全部輸入: conf 無效 → E_ARG(不因零張圖而略過檢測); 無效之 names 仍拒(與空陣列有別)', async function() {
            let z = mkZero('badconf')
            z.conf.views[0].name = ''
            let err = await WGuidechart(z.conf, { names: [] }).then(() => null, (e) => e)
            assert.ok(err)
            assert.strictEqual(err.code, 'E_ARG')
            assert.strictEqual(err.message, NAME)
            let z2 = mkZero('badnames')
            let e2 = await WGuidechart(z2.conf, { names: [[]] }).then(() => null, (e) => e)
            assert.ok(e2)
            assert.strictEqual(e2.message, NAMEK(0))
            //輸出位置互相取代之設定亦仍拒
            let z3 = mkZero('baddirs')
            z3.conf.dirPng = path.join(z3.dirWork, 'shots')
            let e3 = await WGuidechart(z3.conf, { names: [] }).then(() => null, (e) => e)
            assert.strictEqual(e3 && e3.code, 'E_ARG')
        })

        it('opt.names 為空陣列時不送任何警告: debug 且有無效之選填鍵, funLog 與 console.warn 皆無; 對照: 同一設定而 names 非空者有警告', async function() {
            let got = []
            let w0 = console.warn
            console.warn = (m) => got.push(m)
            try {
                let z = mkZero('quiet')
                z.conf.style = { fs: 'x' }
                let logs = []
                let res = await WGuidechart(z.conf, { names: [], debug: true, funLog: (label, info) => logs.push([label, info]) })
                assert.ok(Array.isArray(res) && res.length === 0, '須回傳空陣列')
                assert.deepStrictEqual(logs, [])
                await WGuidechart(z.conf, { names: [], debug: true })
                assert.deepStrictEqual(got, [])
                await WGuidechart(z.conf, { names: ['a'], capture: true, debug: true, funLog: (label, info) => logs.push([label, info]) }).then(() => null, (e) => e)
                assert.deepStrictEqual(logs, [['warn', { msg: '[w-guidechart] invalid conf.style.fs: must be a positive number up to 400, using the default' }]])
            }
            finally {
                console.warn = w0
            }
        })

        it('opt.names 有效者為快照: 各元素只讀一次、回傳非同一參照、內容相同(檢測之值即使用之值, K4、V11)', function() {
            let n = 0
            let src = ['a']
            Object.defineProperty(src, 1, {
                get() {
                    n++
                    return 'b'
                },
                enumerable: true
            })
            let P = pc(null, { names: src })
            assert.strictEqual(P.err, null)
            assert.strictEqual(n, 1)
            assert.notStrictEqual(P.o.names, src)
            assert.deepStrictEqual(P.o.names, ['a', 'b'])
        })

        it('opt.names 只經 getOptReader 之 rd.strict 讀: 他 realm 之陣列有效; 繼承之 names 不讀(視為未給)', function() {
            let P = pc(null, { names: vm.runInNewContext('["a", "b"]') })
            assert.strictEqual(P.err, null)
            assert.deepStrictEqual(P.o.names, ['a', 'b'])
            let ctx = vm.createContext({})
            vm.runInContext('Object.prototype.names = 5', ctx) //繼承之無效值: 若被讀取即應拒
            let o = Object.create(Object.getPrototypeOf(vm.runInContext('({})', ctx)))
            let P2 = pc(null, o)
            assert.strictEqual(P2.err, null)
            assert.strictEqual(P2.o.names, null)
        })

        it('陣列只認自有之元素: 原型上有同索引之有效值時, 空洞仍為無效元素(names、views、regions、union、at、crop、mousePark)', function() {
            //原型上之索引只於各案之間存在, 用畢即移除
            let withProto = (v, fn) => {
                Array.prototype[0] = v // eslint-disable-line no-extend-native
                try {
                    return fn()
                }
                finally {
                    delete Array.prototype[0]
                }
            }
            let hole = (...rest) => {
                let a = new Array(rest.length + 1)
                rest.forEach((v, k) => {
                    a[k + 1] = v
                })
                return a
            }
            let msgOf = (P) => (P.err ? P.err.message : 'accepted')
            let good = base('./test/_tmp/conf/pc', () => null).views[0]
            assert.strictEqual(withProto('a', () => msgOf(pc(null, { names: hole() }))), NAMEK(0))
            assert.strictEqual(withProto(good, () => msgOf(pc((c) => {
                c.views = hole()
            }))), 'invalid conf.views[0]: must be a plain object')
            assert.strictEqual(withProto(good.regions[0], () => msgOf(pc((c) => {
                c.views[0].regions = hole()
            }))), 'invalid conf.views[0].regions[0]: must be a plain object')
            assert.strictEqual(withProto({ sel: '#x' }, () => msgOf(pc((c) => {
                c.views[0].regions[0].find = { union: hole() }
            }))), 'invalid conf.views[0].regions[0].find.union[0]: must be a find object with exactly one of sel, at, fn, union')
            assert.strictEqual(withProto(5, () => msgOf(pc((c) => {
                c.views[0].regions[0].find = { at: hole(5) }
            }))), 'invalid conf.views[0].regions[0].find.at: must be an array of two non-negative numbers')
            assert.strictEqual(withProto(0, () => v0(pc((c) => {
                c.views[0].crop = hole(0, 10, 10)
            })).crop), null) //選填: 改用預設
            assert.deepStrictEqual(withProto(5, () => pc((c) => {
                c.capture = { mousePark: hole(5) }
            }).cfg.capture.mousePark), [1000, 4])
            //對照: 自有之元素(含存取器)照收
            let own = ['a']
            Object.defineProperty(own, 0, { get: () => 'b', enumerable: true })
            assert.deepStrictEqual(pc(null, { names: own }).o.names, ['b'])
        })

        it('dirWork、dirPng 之任一段以點或空白結尾、為 Windows 保留名者(Windows)與含孤立代理字元者 → 經公開入口 reject E_ARG, 不起瀏覽器、不建任何資料夾; 相近而可用之名稱照收', async function() {
            let fd = path.join(fdTmp, 'win')
            let list = [...(process.platform === 'win32' ? WIN_BADS.map((v) => [v, WIN]) : []), ['a\uD83D', (p) => `invalid ${p}: must not contain a lone surrogate`]]
            for (let [v, msg] of list) {
                for (let key of ['dirWork', 'dirPng']) {
                    for (let opt of [{ capture: true }, {}]) {
                        let s = spy()
                        let c = { ...base(path.join(fd, 'wk'), s.launchBrowser), [key]: `${fd}/${v}` }
                        let e = await WGuidechart(c, opt).then(() => null, (err) => err)
                        assert.deepStrictEqual([e && e.code, e && e.message, s.st.n], ['E_ARG', msg(`conf.${key}`), 0], `${key} ${v}`)
                    }
                }
            }
            assert.strictEqual(fs.existsSync(fd), false)
            for (let v of ['.', '..', '../x', './a.b/c', 'nul.txt', 'console', ' a', 'a b', 'com10', '\uD83D\uDE00']) {
                let P = pc((c) => {
                    c.dirWork = v
                    c.dirPng = v
                })
                assert.strictEqual(P.err, null, v)
                assert.deepStrictEqual([P.cfg.dirWork, P.cfg.dirs.png], [path.resolve(v), path.resolve(v)])
            }
        })

        it('路徑(dirWork、dirPng)之判定與訊息為 wsemi chkPath 之單一實作: 與 chkPath 同一訊息; 4096 字元為上限(恰 4096 有效)', function() {
            for (let v of [5, '', 'a\0b', {}, [], true, new String('x')]) { // eslint-disable-line no-new-wrappers
                let P = pc((c) => {
                    c.dirPng = v
                })
                assert.strictEqual(P.err.code, 'E_ARG')
                assert.strictEqual(P.err.message, chkPath(v, 'conf.dirPng'))
            }
            let long = 'a'.repeat(4096)
            let P = pc((c) => {
                c.dirWork = long
                c.dirPng = long
            })
            assert.strictEqual(P.err, null)
            assert.strictEqual(P.cfg.dirWork, path.resolve(long))
            assert.strictEqual(P.cfg.dirs.png, path.resolve(long))
        })
    })

})
