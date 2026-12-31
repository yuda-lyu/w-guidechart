# w-guidechart
A tool for guide charts: on a screenshot of a web page, it frames each functional area with a red box and points to it with a two-segment gray leader line (slanted + horizontal) carrying a label.

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![npm version](http://img.shields.io/npm/v/w-guidechart.svg?style=flat)](https://npmjs.org/package/w-guidechart) 
[![license](https://img.shields.io/npm/l/w-guidechart.svg?style=flat)](https://npmjs.org/package/w-guidechart) 
[![npm download](https://img.shields.io/npm/dt/w-guidechart.svg)](https://npmjs.org/package/w-guidechart) 
[![npm download](https://img.shields.io/npm/dm/w-guidechart.svg)](https://npmjs.org/package/w-guidechart) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-guidechart.svg)](https://www.jsdelivr.com/package/npm/w-guidechart)

## 定位
於網頁截圖以紅框、引線與文字繪製功能指引圖之工具

## 何時用 / 不適用
- 適用:報告或手冊要以一張圖概覽某畫面之各功能區
- 適用:依設定檔對多個畫面取景並自動排版標籤,畫面改版後可重產
- 適用:輸出 SVG(可再手動微調)與 PNG
- 不適用:只要把 HTML 轉成圖片請用 `w-html2png`
- 不適用:流程圖請用 `w-flowchart`

## API 一覽
<!-- wpt:api:start files=WGuidechart.mjs -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WGuidechart | conf, conf.dirWork, [conf.dirPng], conf.env, conf.env.launchBrowser, [conf.env.openPage], [conf.env.helpers], [conf.env.afterCapture], [conf.style], [conf.layout], [conf.capture], [conf.capture.mousePark], [conf.capture.settle], [conf.capture.settleMs], conf.views, conf.views[].name, conf.views[].open, conf.views[].regions, [conf.views[].crop], [opt], [opt.capture], [opt.names], [opt.debug], [opt.funLog], [opt.onTrace] | 功能指引圖之取景、排版與繪製: 於網頁畫面之截圖上, 以紅框圈選各功能區, 以雙段灰色引線(斜線＋水平線)指至四周, 並於水平線上方寫功能文字 |

<!-- wpt:api:end -->

## Core
> 功能指引圖之取景、排版與繪製:於網頁畫面之截圖上,以紅框圈選各功能區,以雙段灰色引線(斜線＋水平線)指至四周,並於水平線上方寫功能文字。輸出 svg(內嵌截圖並加陰影,可再以 Inkscape 微調)、png,以及各標籤之排版結果(可照抄為覆寫值)。

> 瀏覽器由使用端注入(`conf.env.launchBrowser`,回傳 Playwright 相容之 Browser),取景與繪製共用,套件用完即關閉;套件執行期只依賴 `wsemi`,不依賴 `playwright`、`w-playwright`、`sharp`。使用 Chromium 系瀏覽器者,**一律經自有套件 [w-playwright](https://www.npmjs.com/package/w-playwright) 啟動**(`wpw.launchChromium()`),不直接使用 `playwright`／`playwright-core`。

> 只在 Windows 11 以 Chromium(Playwright 之 headless shell)實跑驗證;字寬以繪製時之瀏覽器量測,輸出隨使用端之瀏覽器版本與系統字型而變。

## Installation

### Using npm(ES6 module):
```alias
npm i w-guidechart
npm i w-playwright
```

1. **瀏覽器之啟動工具**:`w-playwright` 由使用端安裝(本套件不依賴它);其 `dependencies` 以精確版本帶入對應之 `playwright-core`(版本見所安裝之 `w-playwright` 之 `package.json`),使用端不需、也不應另裝 `playwright` 或 `playwright-core`,更**不要用 `npx playwright install`**(依賴樹中他版被提升時會下載到不同版本之瀏覽器)。
2. **受管瀏覽器之取得**(預設無頭,用 Playwright 之 headless shell):於使用端程式內執行一次 `await wpw.ensureChromium()`;需完整 Chromium 時 `await wpw.ensureChromium({ kind: 'chromium' })`。`w-playwright` 預設不自動下載(未安裝而啟動即 `E_BROWSER_MISSING`),亦可於啟動時給 `autoInstall: true`。
3. **離線環境**:於可連網之機器以同版 `w-playwright` 執行 `ensureChromium()`,把 Playwright 之瀏覽器資料夾(Windows 預設 `%LOCALAPPDATA%\ms-playwright`)複製至目標機,並以環境變數 `PLAYWRIGHT_BROWSERS_PATH` 指向該資料夾;**此變數須在載入 `w-playwright` 之前設定**(執行期改動不生效)。
4. **用真 Chrome／Edge 者須自行安裝 Google Chrome／Microsoft Edge**(`wpw.launchChromium({ channel: 'chrome' })`,Edge 為 `'msedge'`);`wpw.findSystemChrome()` 只以檔案存在判定其位置,不啟動、不代表可啟動。
5. **w-playwright 一律加入之守門參數**:Windows 上 Chromium 153 起,每啟動一個新的瀏覽器根行程,即以無效密碼替目前使用者呼叫一次 `LogonUser`(安全性紀錄 4625、錯誤密碼次數 +1;本機原則連續數次即鎖定帳號)。`w-playwright` 於每次啟動之命令列**恰給一個** `--disable-features`(Playwright 預設清單＋`AutofillAiWalletPrivatePasses`＋呼叫端自給者)以停用該行為,不提供停用此守門之選項;headless shell 本即不觸發。細節見 `w-playwright` 之 README。
6. **不支援之環境**:`PWDEBUG` 為 inspector 模式之值、`SELENIUM_REMOTE_URL` 有值時,`w-playwright` 拒絕啟動(`E_ENV`)。

> 注入之 `launchBrowser` 若以 Chromium 系瀏覽器實作,須注入 `w-playwright` 之啟動函數,不得注入未經 `w-playwright` 之啟動(會使守門失效)。本套件自身之測試亦只經 `w-playwright` 啟動 headless shell。

#### Example:
```alias
import wpw from 'w-playwright' //使用端自備(npm i w-playwright); 或任何 Playwright 相容之 Browser, 但 Chromium 系須經 w-playwright 啟動
import WGuidechart from 'w-guidechart'

await wpw.ensureChromium() //取得受管之 headless shell(只需在該機器未安裝時執行)

let conf = {
    dirWork: './guide-work', //必給; shots/、data/、svg/ 置於其下(相對路徑以 cwd 解析)
    env: { launchBrowser: () => wpw.launchChromium() }, //必給; 取景與繪製共用, 套件用完即 close
    views: [{
        name: 'home', //必給; 安全檔名, 全部 views 唯一
        open: (page, helpers) => page.goto('http://localhost:8000/'), //必給; 開到取景之狀態(資料載完、動畫停止等由此處自等)
        regions: [
            { label: '查詢列', find: { sel: '.toolbar' } },
            { label: '清單', find: { sel: '#list', mode: 'box' } },
        ],
    }],
}

let res = await WGuidechart(conf, { capture: true }) //先取景再繪製; 只改排版設定時省略 capture
//res: [{ name, w, h, issues: [{ code, msg, regions }], notes: [...], decisions: [...], files: { shot, data, layout, svg, png } }]
if (res.some((r) => r.issues.length > 0)) {
    process.exitCode = 1 //離開碼由使用端決定
}
```

## 用法
瀏覽器由使用端注入(`conf.env.launchBrowser`);下例以 `page.setContent` 代替實際系統畫面,完整設定見〈設定檔格式〉。
```alias
import wpw from 'w-playwright' //使用端自備(npm i w-playwright)
import WGuidechart from 'w-guidechart'

//前置條件: 已執行過await wpw.ensureChromium()取得受管無頭瀏覽器
let html = '<div style="display:flex; gap:40px; padding:20px;">' +
    '<div id="menu" style="width:200px; height:400px; background:#e3e7ee;">選單</div>' +
    '<div id="list" style="flex:1; height:400px; background:#f5f6f8;">清單</div>' +
    '</div>'

let conf = {
    dirWork: './guide-work', //截圖、排版資料、svg與png置於其下
    env: { launchBrowser: () => wpw.launchChromium() },
    views: [{
        name: 'demo',
        open: (page) => page.setContent(html), //實際使用時改為page.goto到要取景之畫面
        regions: [
            { label: '選單', find: { sel: '#menu', mode: 'box' } },
            { label: '清單', find: { sel: '#list', mode: 'box' } },
        ],
    }],
}

let res = await WGuidechart(conf, { capture: true }) //capture: 先取景再繪製
console.log(res.map((r) => r.name), res[0].issues.length)
// => [ 'demo' ] 0
```

## 設定檔格式

```alias
{
    dirWork, dirPng?, style?, layout?,
    capture?: { mousePark?, settle?, settleMs? },
    env: { launchBrowser, openPage?, helpers?, afterCapture? },
    views: [{
        name, open, crop?, style?, layout?,
        regions: [{ label, find, side?, ax?, anchor?, tier?, x?, dx?, join? }],
        ...使用端自有之鍵(如 cap、openOpt; 套件不讀, 原樣交給 openPage)
    }],
}
```

- `find`:`{ sel }`(第一個可見之符合元素)、`{ at: [x, y], minW?, minH? }`(該點之元素往上第一個寬高皆達門檻之祖先)、`{ fn, arg? }`(於頁面內執行之函數,回傳 `{ x1, y1, x2, y2 }` 或 null)、`{ union: [find, ...] }`(聯集;任一成員量不到即量不到);另可帶 `mode: 'fit' | 'box'`(預設 `fit`,為可見內容之聯集,不含空白,亦不含被元素內之裁切容器〔`overflow` 非 `visible`,或 `contain` 含 `paint`〕遮去之部分,故單行截斷之文字只框到看得見處;`box` 為元素外框;元素本身無子內容者如 canvas 須用 `box`)與 `pad`(外擴像素,預設 fit 6、box 與 fn 2;聯集只用最外層者)。聯集之成員未給 `mode` 者沿用其所屬聯集之 `mode`(逐層;最外層未給即 `fit`),自己給者用自己之值。
- `style`(全域 → 各圖):`frame`、`frameW`、`lead`、`leadW`、`font`、`fs`、`textColor`、`shadow`(`null` 為不加,物件則逐鍵合併);預設見 `WGuidechart.defaultStyle`。
- `layout`(全域 → 各圖):`ext`、`spread`、`edge`、`minGap`、`join`、`gapTop`、`gapBot`、`tierGap`、`sideEdges`、`maxSlope`、`rayM`、`crossPen`、`penRight`、`penLeft`、`nearM`、`nearPen`、`movePen`、`orderPen`、`framePen`、`sideGap`、`lineGap`、`pad`、`base`、`margin`、`canvasW`;預設見 `WGuidechart.defaultLayout`。其中 `rayM` 只用於估算各標籤引線之落點(引線與其他框之最小距離):落點決定單獨一個或靠近落點排列之標籤位置、同層之起始順序,以及過擠而逐一換至下方時之先後;不決定側別,實際選引線時該距離固定為 6。
- 功能區之覆寫:`side`(`top`、`bottom`、`left`、`right`)、`ax`(0～1)、`anchor: { edge, at }`、`tier`(0～3)、`x`(水平線左端,截圖座標)、`dx`(自動位置再位移)、`join`(`l`、`r`、`auto`)。`anchor` 與 `ax` 並給時用 `anchor`,`x` 與 `dx` 並給時用 `x`。左右側(`side` 為 `left`、`right`)之 `ax`、`anchor`、`x`、`dx` 同樣生效;左右側只有 1 層且引線固定接於水平線靠截圖之端,故 `tier` 1 以上與指定另一端之 `join` 無作用,列為注意 `OVERRIDE_UNUSED`。
- `capture`:`mousePark`(預設 `[1000, 4]`,`null` 為不停放)、`settle`(`'stable'` 預設:字型就緒、雙 rAF 後連續兩次截圖相同才取景;`'fonts'`:只等字型就緒與雙 rAF,供持續動畫之頁面)、`settleMs`(穩定等待之上限,預設 5000;逾時 reject `E_SETTLE`)。
- `opt`:`capture`、`names`(只處理之圖名;未給＝全部、`[]`＝零張、無效＝拒)、`debug`(警告被改用預設之鍵)、`funLog(label, info)`(進度 `capture`、`render` 與警告 `warn`;預設不輸出)、`onTrace(e)`(觀察回調,事件見下)。

## 輸入之檢測
- 全部輸入先檢完才建資料夾與起瀏覽器;必給鍵(`dirWork`、`env.launchBrowser`、`views[].name`、`open`、`regions`、`label`、`find`)無效即 reject `E_ARG`,訊息只帶路徑索引,不回顯值。
- 選填鍵(`style`、`layout`、`capture`、功能區之覆寫、`opt` 各鍵除 `names`)無效時視為未給、改用預設;`opt.debug` 為 true 時經 `funLog('warn', { msg })` 或 `console.warn` 警告(不含值)。數字類收數字字串並轉為數值後使用。`opt.capture` 無效時改用預設 `false`(只繪製,不開頁、不寫截圖與資料檔,不擴大寫入或執行範圍)。
- 例外(給了而無效即 reject `E_ARG`,先於建資料夾、開頁與寫檔;未給即 `undefined`、`null` 取預設):①`conf.dirPng` 決定 png 之寫入位置,預設 `<dirWork>/png`;②`opt.names` 決定處理哪些圖(寫入與執行範圍),預設全部圖——無效時若改處理全部圖,會對未被選取之圖開頁、執行其 `open` 並覆寫其輸出;③`opt` 本身:含 `opt.names` 此例外之鍵,故給了而非一般物件(陣列、函數、數字、字串、`0`、空字串、`false`、類別實例等)即 reject `invalid opt: must be a readable object`。`opt.names` 須為元素皆非空字串之陣列,三態有別:**未給(`undefined`、`null`)＝全部圖;空陣列 `[]` ＝零張圖**(依字面「沒有要處理的圖」:不起瀏覽器、不開頁、不執行任何圖之 `open`、不建資料夾、不寫任何檔,回傳 `[]`,取景與只繪製皆然;`conf` 仍先檢測,有效時不送任何事件與警告);**無效＝拒**(元素無效者之訊息指到第一個無效之索引,如 `invalid opt.names[1]: must be a non-empty string`)。`conf.dirPng` 另不得與 `<dirWork>/shots` 為同一位置或互為上下層(依實際位置判,含大小寫與目錄連結;兩夾之 png 同名,成品圖會取代截圖),違者 reject `invalid conf.dirPng: must be separate from the shots folder in conf.dirWork`;`<dirWork>` 下之其他資料夾與 `<dirWork>` 之外皆可。
- 陣列(`views`、`regions`、`union`、`at`、`crop`、`mousePark`、`names`)只認自有之元素:空洞與只在原型上之索引為無效元素。
- 路徑(`dirWork`、`dirPng`)以 wsemi `chkPath` 判定,無效時之訊息依序為:非字串或空字串 `must be a non-empty string`、含 NUL `must not contain a NUL character`、含孤立代理字元 `must not contain a lone surrogate`、於 Windows 任一段以點或空白結尾或為保留裝置名(如 `con`、`nul`、`com1`)`must not contain a name that is reserved on Windows or ends with a dot or space`、於 Windows 上層資料夾名含控制字元或 `<>:"|?*` `must not contain a parent folder name with control characters or <>:"|?*`、超過 4096 字元 `must be at most 4096 characters`。`.`、`..` 與含空白之資料夾名可用。
- `conf` 與 `opt` 內之物件一律經 wsemi `getOptReader` 讀取:只讀**自有屬性**(繼承自原型之鍵視為未給;Proxy 只觸發 `getOwnPropertyDescriptor` 陷阱),每鍵只取一次(同一物件被多處引用亦然)。
- 物件類之輸入(`conf`、`env`、`style`、`shadow`、`layout`、`capture`、`views[]`、`regions[]`、`find`、`anchor`、`opt`,以及 `find.arg` 內之物件)須為一般物件:原型為 `Object.prototype` 或 `null`(含他 realm 之原生 Object 原型),以 wsemi `isPlainObj` 判定,不讀 `Symbol.toStringTag`;陣列、Date、Map、類別實例、函數皆不是一般物件。
- 顏色只收 `#rgb`、`#rrggbb` 與 CSS 色名(148 個具名顏色與 `transparent`、`currentcolor`,不分大小寫);字型名稱(`style.font`)至多 100 字元、頭尾不得為空白、不得含引號與 `<>&;\`,一律視為單一字型名稱(含逗號者亦然),只有 `monospace`、`sans-serif` 等通用關鍵字以關鍵字使用;標籤與字型只收 XML 容許且非控制字元之碼點(C0／C1 控制字元、U+FFFE／U+FFFF、孤立代理字元皆拒)。
- `find.arg` 只收可傳入頁面之值:原始值(含 NaN、±Infinity、-0、BigInt)、陣列、一般物件、Date(後三者含另一執行環境所建者);含存取器、循環參照、函數或其他物件者視為未給。套件以其快照傳入頁面,並以帶型別之快照核對 find 是否已變更(檢測時不呼叫其 `toJSON` 或 getter)。
- 函數類之輸入(`env.launchBrowser`、`views[].open`、`find.fn`、`env.openPage`、`env.afterCapture`、`opt.funLog`、`opt.onTrace`)與注入之瀏覽器、頁面之方法(`newPage`、`close`、`screenshot`、`evaluate`、`viewportSize`):**generator 函數**(`function*`、`async function*`;呼叫只回傳產生器物件,函式體不執行)與**讀取即拋錯之函數**(已撤銷之函數 Proxy 等)雖 `typeof` 為 `'function'`,皆不視為函數——必給鍵 reject `E_ARG`,選填鍵視為未給(`opt.debug` 時警告),瀏覽器之方法 reject `E_BROWSER`,頁面之方法(含讀取該方法或呼叫 `viewportSize` 時拋錯者)reject `E_OPEN` 並關閉該頁。
- `opt.funLog`、`opt.onTrace` 之拋錯與回傳之 rejection 皆被忽略,不影響流程。

## 輸出
- 各圖之輸出檔於該圖之全部步驟成功後才一併就位(先寫為同資料夾之暫存檔,再以改名取代);任一步失敗者,該圖既有之檔不變,原本沒有者不留下。多張圖時先全部取景再逐圖繪製:取景階段失敗者各圖皆不更新,繪製階段失敗者只有先完成之圖已更新。
- `<dirWork>/shots/<名稱>.png`:取景之截圖(不含紅框)。
- `<dirWork>/data/<名稱>.json`:各功能區之框(只改排版設定時沿用,改了 `find` 即要求重新取景 `E_STALE`;`find.arg` 內物件之鍵之次序亦算在內,只調換次序亦須重新取景)。另記其截圖之內容指紋 `shotHash`;繪製時讀回並驗其格式與截圖(截圖須為同一次取景所得、可完整解碼且尺寸相符),不合即 `E_DATA`,重新取景(`opt.capture: true`)即可。沒有 `shotHash` 之舊資料檔只比尺寸。
- `<dirWork>/data/<名稱>.layout.json`:`{ name, w, h, issues, notes, decisions }`。`decisions` 為各標籤之排版結果 `{ label, side, tier, anchor, x, len, join }`,可照抄為功能區之覆寫值;列 `NO_PATH` 者沒有選定之引線起點,不含 `anchor`。
- `<dirWork>/svg/<名稱>.svg`、`<dirPng>/<名稱>.png`(`dirPng` 預設 `<dirWork>/png`)。
- `issues`(問題,圖照常輸出):`BOX_TOO_CLOSE`、`LABEL_OVERLAP`、`LEAD_THROUGH_LABEL`、`LEAD_CROSS`、`LEAD_COVERS_TEXT`、`LINE_OUT_OF_BAND`、`NO_PATH`、`TIER_OVERFLOW`、`CANVAS_TOO_WIDE`;`notes`(注意):`LEAD_THROUGH_BOX`(無法自動排入而穿框)、`TIER_NEAR`(平分間距後有引線無路可走,該側〔上方或下方〕之各層改為靠近引線落點)、`OVERRIDE_UNUSED`(左右側不適用之 `tier`、`join`)、`FONT_FALLBACK`(字型不在)。同一功能區之 `NO_PATH` 只列一則。

## 失敗通道
一律 reject 帶 `code` 之 `Error`:`E_ARG`、`E_VIEW_NOT_FOUND`、`E_BROWSER`、`E_OPEN`、`E_SETTLE`、`E_BOX_NOT_FOUND`、`E_NOT_CAPTURED`、`E_STALE`、`E_DATA`、`E_CROP`、`E_FS`。使用端回呼與瀏覽器之錯誤經 wsemi `maskDiagErr` 遮去網址內之帳密後掛為 `cause`(不可列舉,同原生 `Error`)。已啟動之瀏覽器於成功與失敗時皆恰關閉一次(輸入無效、只繪製而資料檔不合者不啟動瀏覽器)。

## 觀察回調(opt.onTrace)
同步呼叫、凍結之事件 `{ type, ... }`,拋錯與 rejection 皆忽略,未傳時行為不變:`view-open`、`settle-fonts`、`settle-sample { view, k, same }`、`settled { view, k }`、`settle-timeout { view, k }`、`shot`、`measured { view, region }`、`captured`、`layout { view, nIssue, nNote }`、`rendered`(各事件皆帶 `view`)。

## 信任邊界
`conf` 是程式碼。`env.launchBrowser`、`env.openPage`、`views[].open`、`env.afterCapture` 以使用端之權限於 Node 執行;`find.fn` 於被截圖之頁面內執行(經 Playwright 之 `page.evaluate` 序列化,須自足,參數經 `find.arg` 傳入,不可引用外部變數)。套件不從資料檔或網路取得任何會被執行之內容,不動態執行字串;讀回之資料檔先驗其格式,截圖路徑由圖名推得。

## 已知限制
- 字寬以繪製時之瀏覽器量測,字型不在時以替代字型量測並列注意 `FONT_FALLBACK`;以 Inkscape 開啟 svg 時之字寬可能不同。
- 頁面之 `deviceScaleFactor` 須為 1(截圖與視窗尺寸不同即 reject)。截圖帶 ICC 時裁切會轉色;以 Chromium 為準。
- 每圖功能區建議 ≤10(4 層上限;實測 Node 端之排版於合成案 n=6～16 約 0.1～1.0 秒,不隨 n 單調增加;n≥12 之合成案會有排不下之問題)。
- `find` 之 `fit` 只扣除 `overflow` 與 `contain`(`paint`、`content`、`strict`,以及 `content-visibility: auto`)所裁切之部分,不計 `clip-path`、`mask` 所遮去者;框過大時改以 `fn` 自行回傳範圍。
- 只在 Windows 11 實跑,未驗證非 Windows。

## Breaking changes
### 晚於 1.0.60 之版本
每條依序為改前、改後、使用端須改之處;未列者行為不變,1.0.60 所取景之資料檔可續用(下列第 4 條除外)。
1. **路徑之名稱**:改前,`conf.dirWork`、`conf.dirPng` 不檢查各段之名稱;改後,含孤立代理字元者,以及於 Windows 任一段以點或空白結尾、為保留裝置名(如 `con`、`nul`、`com1`)或上層資料夾名含控制字元或 `<>:"|?*` 者 reject `E_ARG`。須改:換用其他資料夾名。
2. **`fit` 對經縮放之 `<svg>`**:改前,外層 `<svg>` 之裁切範圍不計 `transform` 之縮放;改後依縮放計,只框看得見處。須改:重新取景後框會改變,不需改設定。
3. **`decisions` 之 `anchor`**:改前,列 `NO_PATH` 之功能區為 `{ edge, at: null }`;改後不含 `anchor`。須改:讀取 `decisions[].anchor` 者先確認有此鍵。
4. **`find.arg` 之 Date**:改前,另一執行環境所建之 Date 與其子類別之實例視為未給;改後照收並傳入頁面。須改:原本給了該類值者,既有資料檔為 `E_STALE`,重新取景一次。
5. **陰影**:改前,陰影先模糊再位移;改後先位移再模糊。截圖四周之留白小於 `blur` 之 2.5 倍者(如 `dy` 大而上方沒有標籤)輸出不同,陰影之邊緣一律為連續之漸層;其餘情形之輸出相同。須改:無。
6. **`style.font` 之警告訊息**:改前為 `must be a font family name without quotes or markup characters`;改後為 `must be a font family name of at most 100 characters without quotes, markup characters or leading or trailing spaces`。須改:比對訊息全文者。
7. **錯誤之 `cause`**:改前為可列舉之屬性;改後不可列舉。須改:以 `Object.keys`、展開或 `JSON.stringify` 取得 `cause` 者,改為直接讀 `err.cause`。
8. **資料檔檔首之 BOM**:改前為 `E_DATA`;改後照常讀取。須改:無。

### 晚於 1.0.59 之版本
每條依序為改前、改後、使用端須改之處;未列者行為不變,1.0.59 所取景之資料檔可續用(下列第 3 條除外)。
1. **輸出檔之就位**:改前,取景一完成即覆寫截圖與資料檔,其後之步驟失敗時舊檔已被取代;改後,該圖全部步驟成功才一併就位,失敗時既有之檔不變。須改:取景成功而繪製失敗(如 `E_CROP`)後,不可再以只繪製接續該次之截圖,修正後重新取景。輸出位置為檔案連結者改為 reject `E_FS`,請改用實體檔(資料夾之連結不受影響)。
2. **截圖與資料檔須為同一次取景所得**:改前只比尺寸;改後另比內容指紋,不符即 `E_DATA`。須改:取景後自行修改或替換 `shots/` 內之圖者,改於 `open` 內處理畫面再取景。
3. **聯集之 `mode`**:改前,成員未給 `mode` 者一律為 `fit`,外層之 `mode` 無作用;改後沿用外層。須改:聯集外層給 `mode: 'box'` 者,既有資料檔為 `E_STALE`,重新取景一次;要維持原框者於各成員明給 `mode: 'fit'`。
4. **`fit` 不含被裁切之部分**:改前,單行截斷之文字等以未截斷之寬度計而框過大;改後只框看得見處。須改:重新取景後框會變小,不需改設定。
5. **左右側之覆寫**:改前,`side` 為 `left`、`right` 時 `ax`、`anchor`、`x`、`dx` 無作用;改後生效,不適用者列 `OVERRIDE_UNUSED`。須改:原本給了而未見作用之值,不需要者刪除。
6. **`NO_PATH` 與同層之排法**:改前,無路可走之功能區列兩則 `NO_PATH`,並使同側之其他標籤改為靠近落點(`TIER_NEAR`);改後列一則,其他標籤維持平分。須改:依 `issues` 之筆數判斷者。
7. **`conf.dirPng` 與 `shots` 夾重疊即拒**:改前,`dirPng` 為 `<dirWork>`、`<dirWork>/shots` 或其下者可執行(為 `shots` 時成品圖取代截圖,其後只繪製即失敗);改後 reject `E_ARG`。須改:改用 `<dirWork>/png`(預設)或他處。
8. **顏色**:改前,任何 3～20 個英文字母皆收(瀏覽器不認得者畫不出來);改後只收 CSS 色名,其餘(含 `none`、`inherit`)改用預設並於 `opt.debug` 時警告。須改:以 `none` 隱藏框線或引線者改用 `transparent`。
9. **字型名稱**:改前,量字寬以單一名稱、svg 以未加引號之清單解讀,含逗號者或通用關鍵字之字寬與實繪不同;改後兩者皆為單一名稱(通用關鍵字除外)。須改:以逗號列多個字型者,改給單一字型。
10. **generator 函數**:改前,`function*` 視為函數而函式體靜默不執行;改後不視為函數(必給鍵 `E_ARG`,選填鍵視為未給)。須改:改為一般函數或 `async` 函數。
11. **`opt.names` 之訊息**:元素無效時,由 `invalid opt.names: must be an array of non-empty strings` 改為指到索引之 `invalid opt.names[1]: must be a non-empty string`;`names: []` 不再送警告。須改:比對訊息全文者;依 `code` 判斷者不受影響。
12. **陣列之元素只讀自有者**:只以 Proxy 之 `get` 陷阱提供元素之陣列,其元素為無效。須改:改傳一般陣列。

### 較早之版本
只列無效或非常態輸入之處置改變;有效輸入(一般物件之自有資料屬性)之行為與輸出不變。
- **conf.dirPng 給了而無效即拒**:非字串、空字串、含 NUL、超過 4096 字元或讀取拋錯者,由「改用預設 `<dirWork>/png`(`opt.debug` 時警告)」改為 reject `E_ARG`(訊息見下條),先於建資料夾與起瀏覽器;`null` 仍為未給。
- **opt.names 給了而無效即拒**:非陣列、含非字串或空字串之元素、有空洞、讀取拋錯者,由「改用預設(處理全部圖並覆寫其輸出,`opt.debug` 時警告)」改為 reject `E_ARG` `invalid opt.names: must be an array of non-empty strings`;`undefined`、`null` 仍為未給(全部圖)。`opt.capture` 維持:無效時改用預設 `false`(只繪製)。
- **opt.names 為空陣列 `[]` 改為處理零張圖**:由「處理全部圖(對全部圖開頁、執行其 `open` 並覆寫其輸出)」改為「沒有要處理的圖」——不起瀏覽器(`env.launchBrowser` 不被呼叫)、不開頁、不執行任何圖之 `open`、不建資料夾、不寫任何檔,resolve `[]`(與非空 `names` 之回傳同為陣列)。理由:以過濾結果作 `names` 而結果為空時,舊制會靜默擴大寫入範圍。要處理全部圖請不給 `names`(或給 `null`)。
- **opt 本身給了而非一般物件即拒**:陣列、函數、數字、字串、`0`、空字串、`false`、類別實例、已撤銷之 Proxy 等,由「視為 `{}`」改為 reject `E_ARG` `invalid opt: must be a readable object`(`undefined`、`null` 仍為未給)。
- **路徑之訊息**:`conf.dirWork`(必給)與 `conf.dirPng` 無效時之訊息,由 `must be a non-empty path string without NUL` 改為 wsemi `chkPath` 之二分:`invalid conf.dirWork: must be a non-empty string`(非字串、空字串、未給、讀取拋錯)、`invalid conf.dirWork: must not contain a NUL character`(含 NUL),另 `must be at most 4096 characters`(超過 4096 字元)。判定之有效範圍不變。
- **只讀自有屬性**:`conf`、`opt` 及其內之物件(`env`、`style`、`shadow`、`layout`、`capture`、`views[]`、`regions[]`、`find`、`anchor`)繼承自原型之鍵不再讀取(例:原型上之 `capture: true` 不再使 `opt.capture` 為 true;`dirWork` 只在原型上者為未給而 `E_ARG`)。
- **Proxy 之讀法**:以 `getOwnPropertyDescriptor` 取值,不經 `get` 陷阱;只以 `get` 陷阱提供而目標無該自有屬性之鍵不再讀到(視為未給),`get` 陷阱拋錯之 Proxy 不再使各鍵無效,`getOwnPropertyDescriptor` 陷阱拋錯者該鍵為讀取拋錯(必給鍵 `E_ARG`,選填鍵改用預設)。
- **每鍵只取一次**:同一物件被多處引用(如同一個 `style` 物件同時給 `conf.style` 與 `views[i].style`)時,其存取器只被呼叫一次,各處採用同一值;另 `conf` 內各物件之 `debug`(恰為 true 時再加 `funLog`)會被讀取一次,其值不使用。
- **find.fn 之回傳**:須為一般物件(wsemi `isPlainObj`)。注入之非 Playwright 頁面替身回傳類別實例(或以之為原型者)時,由接受改為 reject `E_BOX_NOT_FOUND`;`Symbol.toStringTag` 偽稱他種類之一般物件由 `E_BOX_NOT_FOUND` 改為接受。經 Playwright 之序列化回傳不受影響。
- **函數之判定改以 `typeof` 為底**(隨 wsemi 1.9.96):async generator 函數與已撤銷之函數 Proxy 之處置不變(不視為函數)。只有刻意改寫 `Symbol.toStringTag` 或寫入類陷阱者處置改變:偽稱 `[object Function]` 之非函數物件、帶可寫偽標籤 `AsyncGeneratorFunction` 之函數,由有效改為無效;帶不可寫之他種偽標籤之函數、只有 `set`／`deleteProperty` 陷阱拋錯而原型鏈帶該標籤之函數 Proxy,由無效改為有效。

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-guidechart/global.html).
