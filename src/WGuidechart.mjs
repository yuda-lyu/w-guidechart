import fsCreateFolder from 'wsemi/src/fsCreateFolder.mjs'
import getTrace from 'wsemi/src/getTrace.mjs'
import fsIsPathOverlap from 'wsemi/src/fsIsPathOverlap.mjs'
import isUsableFun from './isUsableFun.mjs'
import mkErr from './mkErr.mjs'
import parseConf from './parseConf.mjs'
import captureView from './capture.mjs'
import { readData, renderViews } from './render.mjs'
import { dropFiles, fsErrOf } from './stageFiles.mjs'
import { defaultStyle, defaultLayout } from './defaults.mjs'


let deepFreeze = (o) => {
    if (o && typeof o === 'object') {
        Object.values(o).forEach(deepFreeze)
        Object.freeze(o)
    }
    return o
}


//png 之輸出位置不得為截圖之資料夾, 亦不得互為上下層(以實際位置判, 含大小寫與目錄連結): 兩者檔名相同, 成品圖會取代截圖; 回錯誤或 null
let chkDirs = (dirs) => {
    let b = false
    try {
        b = fsIsPathOverlap([dirs.shot, dirs.png])
    }
    catch (err) {
        return mkErr('E_FS', 'resolving output folders failed', err)
    }
    return b ? mkErr('E_ARG', 'invalid conf.dirPng: must be separate from the shots folder in conf.dirWork') : null
}


/**
 * 功能指引圖之取景、排版與繪製: 於網頁畫面之截圖上, 以紅框圈選各功能區, 以雙段灰色引線(斜線＋水平線)指至四周, 並於水平線上方寫功能文字
 *
 * 流程: 檢測全部輸入(無效即 reject E_ARG, 無任何副作用) → 解析 opt.names(空陣列即回傳 [], 其後各步皆不做) → (未取景時先驗資料檔) → 建立輸出資料夾 → env.launchBrowser() →
 * opt.capture 為 true 時逐圖取景(截圖不含紅框並量框) → 逐圖繪製 → 關閉瀏覽器(恰一次, 含 reject 路徑)。
 * 各圖之輸出檔(取景時之 <dirWork>/shots/<名稱>.png、data/<名稱>.json, 及 svg/<名稱>.svg、<dirPng>/<名稱>.png、data/<名稱>.layout.json)於該圖繪製成功後一併就位; 失敗者其既有之檔不變
 *
 * 信任邊界: conf 為程式碼。env.launchBrowser、env.openPage、view.open、env.afterCapture 以使用端之權限於 Node 執行, find.fn 於被截圖之頁面內執行(經 Playwright 之 page.evaluate 序列化, 須自足, 參數經 find.arg 傳入);
 * 套件不從資料檔或網路取得任何會被執行之內容, 不動態執行字串。瀏覽器由使用端注入(Playwright 相容之 Browser; Chromium 系須經 w-playwright 啟動), 套件執行期不依賴 playwright、w-playwright
 *
 * 失敗通道: 一律 reject Error 並帶 code(E_ARG、E_VIEW_NOT_FOUND、E_BROWSER、E_OPEN、E_SETTLE、E_BOX_NOT_FOUND、E_NOT_CAPTURED、E_STALE、E_DATA、E_CROP、E_FS);
 * 訊息為固定英文詞彙且只帶路徑索引(如 invalid conf.views[2].name: must be a safe file name …), 不回顯輸入值; 使用端回呼或瀏覽器之錯誤經 wsemi maskDiagErr 後掛為 cause。
 * 排版之「問題」不 reject: 圖照常輸出, 問題列於 issues(使用端自行決定離開碼)
 *
 * 輸入之種類(dspec〈輸入參數之檢測機制〉; 全表見 README 與 sgud/rule/rulebook_arg_table.md 之 R-GC-ARG): conf 之必給鍵無效即 reject E_ARG; 選填鍵(含 style、layout、capture、功能區之覆寫、opt 各鍵除 names)無效時視為未給、改用預設, opt.debug 為 true 時經 opt.funLog('warn', { msg }) 或 console.warn 警告(不含值);
 * 陣列只認自有之元素: 空洞與只在原型上之索引為無效元素。
 * 例外(K3 之例外, 給了而無效即 reject E_ARG, 先於任何開頁與寫檔): 決定輸出寫入位置之 conf.dirPng、決定處理哪些圖(寫入與執行範圍)之 opt.names, 以及含該鍵之 opt 本身(給了而非一般物件即 invalid opt: must be a readable object; undefined、null 為未給)。
 * 路徑(conf.dirWork、conf.dirPng)之判定與訊息為 wsemi chkPath(非空字串、不含 NUL 與孤立代理字元, 於 Windows 各段不得以點或空白結尾、不得為保留裝置名), 另限至多 4096 字元。conf 與 opt 內之物件一律經 wsemi getOptReader 只讀其自有屬性(不讀繼承之鍵), 每鍵只取一次
 * 函數類之輸入(必給 env.launchBrowser、views[].open、find.fn; 選填 env.openPage、env.afterCapture、opt.funLog、opt.onTrace)與注入之瀏覽器、頁面之方法(newPage、close、screenshot、evaluate、viewportSize):
 * generator 與 async generator 函數(呼叫只回傳產生器物件, 函式體不執行)與讀取即拋錯之函數(已撤銷之函數 Proxy 等)雖 typeof 為 'function', 皆不視為函數 —— 必給鍵 reject E_ARG, 選填鍵視為未給, 瀏覽器之方法 reject E_BROWSER, 頁面之方法 reject E_OPEN
 *
 * Unit Test: {@link https://github.com/yuda-lyu/w-guidechart/blob/master/test/api-WGuidechart.test.mjs Github}
 * @param {Object} conf 輸入設定物件(一般物件, 必給)
 * @param {String} conf.dirWork 輸入工作資料夾字串(路徑, 必給; 相對路徑以 cwd 解析; 無效之情形見上列〈路徑〉), shots/、data/、svg/ 置於其下
 * @param {String} [conf.dirPng] 輸入 png 輸出資料夾字串(路徑), 未給(undefined、null)時預設 <dirWork>/png; 為寫入目標, 給了而無效(判定同 conf.dirWork, 或讀取拋錯)即 reject E_ARG, 不改用預設; 與 <dirWork>/shots 為同一位置或互為上下層者亦 reject E_ARG
 * @param {Object} conf.env 輸入環境物件(必給)
 * @param {Function} conf.env.launchBrowser 輸入啟動瀏覽器函數(必給), 回傳 Playwright 相容之 Browser(須有 newPage、close); 取景與繪製共用, 套件用完即 close; 使用 Chromium 系瀏覽器者須經 w-playwright 啟動(如 () => wpw.launchChromium(), 其一律加入之守門參數見 README)
 * @param {Function} [conf.env.openPage] 輸入開頁函數(browser, view) => page(view 為使用端之原物件), 預設 browser.newPage({ viewport: 1600×900, deviceScaleFactor: 1 }); 頁面之 deviceScaleFactor 須為 1(截圖與視窗尺寸不同即 reject E_OPEN); 每圖取景後關閉該頁之 context
 * @param {*} [conf.env.helpers] 輸入任意值, 原樣交給 view.open 之第 2 參數
 * @param {Function} [conf.env.afterCapture] 輸入取景後之回呼(page) => {}, 預設不呼叫
 * @param {Object} [conf.style] 輸入全域樣式(鍵見 WGuidechart.defaultStyle), 各鍵無效改用預設; font 為單一字型名稱, 至多 100 字元、頭尾不得為空白; shadow 為 null 不加陰影, 為物件則逐鍵合併
 * @param {Object} [conf.layout] 輸入全域排版設定(鍵見 WGuidechart.defaultLayout), 各鍵無效改用預設
 * @param {Object} [conf.capture] 輸入取景設定
 * @param {Array|null} [conf.capture.mousePark=[1000, 4]] 輸入取景前滑鼠停放之點 [x, y](非負數), null 為不停放; 超出視窗者該圖不停放
 * @param {String} [conf.capture.settle='stable'] 輸入穩定之判定, 'stable' 為字型就緒、雙 rAF 後連續兩次截圖相同; 'fonts' 為只等字型就緒與雙 rAF(供持續動畫之頁面)
 * @param {Number} [conf.capture.settleMs=5000] 輸入穩定等待之上限毫秒(正數, 至多 2147483647), 逾時 reject E_SETTLE
 * @param {Array} conf.views 輸入各圖之陣列(非空, 必給), 每圖 { name, open, regions, crop, style, layout }, 其餘鍵(如 cap)套件不讀
 * @param {String} conf.views[].name 輸入圖名(安全檔名: 英數開頭, 只含英數與 . _ -, 至多 100 字元, 非 Windows 保留名, 不以 . 或 .layout 結尾; 全部 views 唯一, 不分大小寫)
 * @param {Function} conf.views[].open 輸入開至取景狀態之函數(page, helpers) => Promise
 * @param {Array} conf.views[].regions 輸入功能區陣列(可空), 每區 { label, find, side, ax, anchor, tier, x, dx, join }
 * @param {Array} [conf.views[].crop] 輸入裁切 [x1, y1, x2, y2](非負整數, x1<x2、y1<y2), 預設全畫面; 超出截圖或功能區落在裁切外時 reject E_CROP
 * @param {Object} [opt={}] 輸入設定物件(一般物件); undefined、null 視為 {}, 給了而非一般物件(陣列、函數、原始值、類別實例等)即 reject E_ARG
 * @param {Boolean} [opt.capture=false] 輸入是否先取景再繪製; 無效時改用預設 false(只繪製, 不開頁、不寫截圖與資料檔, 不擴大寫入或執行範圍)
 * @param {Array} [opt.names] 輸入只處理之圖名陣列(元素為非空字串); 未給(undefined、null)＝全部圖, 空陣列[]＝零張圖(不起瀏覽器、不開頁、不執行 open、不建資料夾、不寫檔、不送事件與警告, 回傳 []), 給了而無效即 reject E_ARG(不改處理全部圖); 有不存在之名稱時 reject E_VIEW_NOT_FOUND
 * @param {Boolean} [opt.debug=false] 輸入是否警告被改用預設之鍵
 * @param {Function} [opt.funLog] 輸入進度與警告之接收函數(label, info) => {}, label 為 'capture'、'render'、'warn', info 為複本; 預設不輸出
 * @param {Function} [opt.onTrace] 輸入觀察回調(e) => {}, e 為凍結之 { type, ... }; type 為 view-open、settle-fonts、settle-sample、settled、settle-timeout、shot、measured、captured、layout、rendered; 預設 null
 * @returns {Promise} 回傳 Promise, resolve 為各圖之結果陣列 [{ name, w, h, issues, notes, decisions, files: { shot, data, layout, svg, png } }], issues、notes 為 [{ code, msg, regions }], decisions 為各標籤之排版結果(可照抄為功能區之覆寫值; 列 NO_PATH 者不含 anchor); reject 為帶 code 之 Error
 * @example
 *
 * import wpw from 'w-playwright' //使用端自備(npm i w-playwright); 啟動瀏覽器一律經 w-playwright, 不直接用 playwright／playwright-core
 * import WGuidechart from 'w-guidechart'
 *
 * let conf = {
 *     dirWork: './guide-work',
 *     env: { launchBrowser: () => wpw.launchChromium() },
 *     views: [{
 *         name: 'home',
 *         open: (page) => page.goto('http://localhost:8000/'),
 *         regions: [{ label: '查詢列', find: { sel: '.toolbar' } }],
 *     }],
 * }
 * let res = await WGuidechart(conf, { capture: true })
 * if (res.some((r) => r.issues.length > 0)) {
 *     process.exitCode = 1
 * }
 *
 */
async function WGuidechart(conf, opt) {
    let P = parseConf(conf, opt)
    let funLog = P.o.funLog
    //呼叫使用端之 funLog: 同步拋錯與回傳之 rejection 皆吸收(不影響本流程、不產生未處理之 rejection)
    let callLog = (label, info) => {
        try {
            let r = funLog(label, info)
            if (r && typeof r.then === 'function') {
                r.then(null, () => {})
            }
        }
        catch (err) {} // eslint-disable-line no-empty
    }
    let emit = (msg) => {
        if (funLog) {
            callLog('warn', { msg })
        }
        else {
            console.warn(msg)
        }
    }
    let { cfg, o } = P
    let errArg = P.err || chkDirs(cfg.dirs)
    //零張圖(opt.names 為空陣列)且輸入有效者不送任何事件與警告
    let none = !errArg && !!o.names && o.names.length === 0
    if (none) {
        return []
    }
    P.warns.forEach(emit)
    if (errArg) {
        throw errArg
    }
    let trace = getTrace({ onTrace: o.onTrace })
    let log = (label, info) => {
        if (funLog) {
            callLog(label, info)
        }
    }
    let warned = new Set()
    let warn = (p, desc) => {
        let msg = `[w-guidechart] invalid ${p}: must be ${desc}`
        if (o.debug && !warned.has(msg)) {
            warned.add(msg)
            emit(msg)
        }
    }

    //圖之選取: opt.names 未給(undefined、null)為全部圖; 空陣列依字面為零張圖(沒有要處理的圖: 不起瀏覽器、不開頁、不執行任何圖之 open、
    //  不建資料夾、不寫任何檔、不送事件與警告, 回傳空陣列, 與非空 names 之回傳同為陣列; 已於上方回傳); 非空者引用不到即拒絕; 無效者已於檢測時拒絕(R-GC-ARG-06)
    let views = cfg.views
    if (o.names) {
        o.names.forEach((s, k) => {
            if (!views.some((v) => v.name === s)) {
                throw mkErr('E_VIEW_NOT_FOUND', `view not found: opt.names[${k}]`)
            }
        })
        views = views.filter((v) => o.names.includes(v.name))
    }

    //只繪製時, 先驗資料檔(未取景、已過期、裁切不合者不起瀏覽器)
    let pre = new Map()
    if (!o.capture) {
        for (let v of views) {
            pre.set(v.name, readData(cfg, v))
        }
    }

    try {
        Object.values(cfg.dirs).forEach((d) => {
            let r = fsCreateFolder(d, { followLink: true }) //指向資料夾之連結視為已存在
            if (r.error) {
                throw fsErrOf(r)
            }
        })
    }
    catch (err) {
        throw mkErr('E_FS', 'creating output folders failed', err)
    }

    let browser = null
    try {
        browser = await cfg.env.launchBrowser()
    }
    catch (err) {
        throw mkErr('E_BROWSER', 'conf.env.launchBrowser failed', err)
    }
    //回傳之瀏覽器: newPage、close 各只讀一次(讀取拋錯視為缺), 以 isUsableFun 判(R-GC-ARG-07); 缺者 reject E_BROWSER, 讀得到可用之 close 者仍關閉之
    let fClose = null
    let okNew = false
    try {
        fClose = browser ? browser.close : null
    }
    catch (err) {
        fClose = null
    }
    try {
        okNew = !!browser && isUsableFun(browser.newPage)
    }
    catch (err) {
        okNew = false
    }
    let closeBrowser = async () => {
        try {
            await Reflect.apply(fClose, browser, [])
        }
        catch (err) {} // eslint-disable-line no-empty
    }
    let okClose = isUsableFun(fClose)
    if (!okNew || !okClose) {
        if (okClose) {
            await closeBrowser()
        }
        throw mkErr('E_BROWSER', 'conf.env.launchBrowser must resolve to a browser with newPage and close')
    }
    //本次取景之截圖與資料檔先為暫存檔, 該圖繪製成功後才就位(R-GC-OUT-01); 未就位者於結束時清除, 既有之檔不變
    let staged = new Map()
    try {
        if (o.capture) {
            for (let v of views) {
                staged.set(v.name, await captureView({ browser, cfg, v, trace, log, warn }))
            }
        }
        return await renderViews({ browser, cfg, views, pre, staged, trace, log })
    }
    finally {
        staged.forEach(dropFiles)
        await closeBrowser()
    }
}


//靜態屬性: 預設樣式與排版設定之深凍結複本(不加具名匯出)
WGuidechart.defaultStyle = deepFreeze(JSON.parse(JSON.stringify(defaultStyle)))
WGuidechart.defaultLayout = deepFreeze(JSON.parse(JSON.stringify(defaultLayout)))


export default WGuidechart
