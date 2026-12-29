# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

- 需求出處:使用端之 Gitea #133(功能指引圖之取景、排版與繪製;原型 3 檔約 900 行);設計與裁定見主控任務 20261112180920 之設計報告(7 點與 D-2、D-3).
- 測試指令:全套 `npm test`;單檔 `npx mocha --no-parallel "test/<檔>" --timeout 180000`.本套件無 `e2e-`(無使用者 UI),不開埠.
- 改動範圍 → 測試檔:`src/layout.mjs`、`genSvg.mjs`、`defaults.mjs` → `unit-layout`、`api-output`(另做新舊對拍,見 R-GC-LAYOUT-00);`stageFiles.mjs` → `unit-stageFiles`、`api-output`;`pngSize.mjs`、`shotHashOf.mjs`、`fontCss.mjs`、`isColorName.mjs` → `unit-helpers`(`fontCss`、`isColorName` 另 `unit-measureInPage`、`unit-conf`);頁面內函式(`*InPage.mjs`)→ `unit-measureInPage`、`unit-dist`、`api-WGuidechart`;`parseConf.mjs` → `unit-conf`;`isUsableFun.mjs`(R-GC-ARG-07)→ `unit-conf`、`unit-capture`、`api-WGuidechart`、`unit-dist`;`waitSettle.mjs` → `unit-waitSettle`、`api-WGuidechart`;`WGuidechart.mjs`、`capture.mjs`、`render.mjs`、`mkErr.mjs` → `api-WGuidechart`、`api-output`(`capture.mjs` 另 `unit-capture`:頁面替身,不起瀏覽器;`WGuidechart.mjs` 之 names 選取另 `unit-conf` R-GC-ARG-06:以 spy 驗未起瀏覽器);`toolg/gDistRollup.mjs`、`package.json` → `unit-dist`、`unit-pkg`;`test/tools/launch.mjs`(測試啟動瀏覽器之唯一啟動點)→ 全部啟動瀏覽器之測試(`api-WGuidechart`、`api-output`、`api-wpwWiring`、`unit-dist`、`unit-measureInPage`)與 `unit-pkg`.

## 一、排版(R-GC-LAYOUT)

排版為 Node 端純函式 `src/layout.mjs`(主控裁定 D-2:原型之頁面內 `layoutInPage` 移至 Node,頁面內只量框與量字寬);演算法與原型相同,只把字寬改為傳入、問題與注意改為 `{ code, msg, regions }`.

- **R-GC-LAYOUT-00 與原型等價**:原型 `layoutInPage`(頁面內、canvas 量字)與 `layout`(Node、字寬由同頁 `measureTextInPage` 量得)之 decisions、issues 與 notes 之訊息、w／h／ox／oy、svg 之框／引線／文字座標皆相同.不留為常駐測試(避免成為現狀指紋);原比對之腳本與原型檔已不存在,改 `layout.mjs`、`genSvg.mjs`、`defaults.mjs` 時改以新舊對拍(見下項).2026-11-12 結果(外審後補定向案):標籤 439/439、案 82/82 全項相同(原型 11 案＋合成 n=6～16＋示範頁 11 組設定＋定向 13 案〔重複標籤、單一長標籤、強制 tier 0／3、x 與 dx 之邊界、強制相交、框太近、標籤相疊、anchor 左緣／底緣〕＋固定種子隨機 40 案);檢核碼除 `LEAD_COVERS_TEXT`(下方層之避讓於重排內即消除,未能構造出觸發之輸入;該段兩版逐字相同)外皆至少觸發 1 次,側別四向、框緣四向、接點 l／r、tier 0～3 皆出現.
  - 其後之刻意差異(排程第 1805 項,2026-12-30;原型不再為基準):左右側之 `ax`、`anchor`、`x`、`dx` 生效(R-GC-OVR-01);無路可走者只列一則 `NO_PATH` 且不影響同層之排法(R-GC-CHECK-01);`TIER_NEAR` 之字樣;濾鏡範圍與字型字串(R-GC-SVG-01).
  - **新舊對拍**:動工前複製 `src` 至本套件之下,改後執行 `node test/tools/cmpLayout.mjs <改前之 src 夾> [案數]`(固定種子之合成案,約半分鐘;`planted` 須等於案數,證其看得見差異),不同者逐類說明.2026-12-30 之結果(上列刻意改變者已正規化或排除):1500 案中 1463 案相同,37 案只差重複之 `NO_PATH` 與其引起之 `TIER_NEAR`.
  - 比較範圍外之刻意差異:svg 之標籤跳脫(原型 `&amp;`／`&lt;`,新版 `htmlEncode` 之數值參照)、`FONT_FALLBACK`(render 加)、未裁切時內嵌原始截圖(原型經 sharp 重新編碼;像素相同,位元組可能不同).
- 規則 1～11(預設值見 `src/defaults.mjs` 之 `defaultLayout`;測試檔 `test/unit-layout.test.mjs`,字寬注入 `字數×fs`):

| 條 | 規則 | 實作(`src/layout.mjs`) | 測試 |
|---|---|---|---|
| 01 | 一律優先排上方 1 層;不穿框之引線優先,無則穿框亦排上方 | 二、側別 `info`、`probeAny` | `R-GC-LAYOUT-01 一律優先往上排` |
| 02 | 同層間距平分且左右對稱(`spread:'even'`,`edge` 20);`'near'` 靠近落點 | `spreadTier` | `R-GC-LAYOUT-02` 2 案 |
| 03 | 總寬＋(數－1)×`minGap` 超過可用寬才對稱擴展,至多截圖寬＋2×`ext` | `spreadTier`、`fitsOne` | `R-GC-LAYOUT-03` |
| 04 | 過擠才換至下方:比較換 1～3 個之所有組合取兩層總成本最低(`movePen`) | `combos`、`topFree` 段 | `R-GC-LAYOUT-04` |
| 05 | 同層順序依起點 x 由左往右(`orderPen`);次要與框之左右位置對應(`framePen`) | `orderCost`、`prevAx` | `R-GC-LAYOUT-05、10` |
| 06 | 起點之框緣優先序:上方層上緣→右緣→左緣;下方層底緣→右緣→左緣(`penRight`、`penLeft`) | `edgeAnchors` | `R-GC-LAYOUT-06` |
| 07 | 灰線原則上不穿框,無法自動排入才穿並列注意;不貼他框(`nearM`、`nearPen`)、不相交 | `linkEval`、四、檢核 | `R-GC-LAYOUT-07` |
| 08 | 引線預設接於水平線左端(`join:'l'`) | `endsOf` | `R-GC-LAYOUT-08` |
| 09 | 下方層依斜線角度估算文字避讓,加長水平線後重排 | `textClear`、`extra` | `R-GC-LAYOUT-09` |
| 10 | 同層順序以總成本比較(6 個以內窮舉,超過逐對交換改良) | `bestOrder` | `R-GC-LAYOUT-05、10`、`R-GC-LAYOUT-10 超過 6 個` |
| 11 | 平分後有引線無路可走時,該側(上方或下方)之全部層改為靠近落點,列注意 `TIER_NEAR`(`regions` 為該側全部標籤);不論排法皆無路可走者不觸發 | `nearSides`、`noWay`;左右側只在 `side` 強制,左側接點在右端 | `R-GC-LAYOUT-11` 2 案、`R-GC-CHECK-01 無路可走…`、`R-GC-OVR-01 tier、x、join…` |

- **`layout.rayM`(估算落點之最小距離)**:只用於 `probe` 估算各標籤引線之落點(`bx`)與成本,影響單獨一個或靠近落點排列之標籤位置、同層之起始順序、過擠而逐一換至下方時之先後;不決定側別(找不到時改以允許穿框再估),實際選引線時固定為 6.測試:`unit-layout` `R-GC-LAYOUT-05 rayM…`(落點依幾何推得,側別不變).

- **R-GC-CHECK-01 檢核碼**:issues(不擋出圖)`BOX_TOO_CLOSE`、`LABEL_OVERLAP`、`LEAD_THROUGH_LABEL`、`LEAD_CROSS`、`LEAD_COVERS_TEXT`、`LINE_OUT_OF_BAND`、`NO_PATH`、`TIER_OVERFLOW`、`CANVAS_TOO_WIDE`;notes `LEAD_THROUGH_BOX`、`TIER_NEAR`、`OVERRIDE_UNUSED`(左右側不適用之覆寫,R-GC-OVR-01)、`FONT_FALLBACK`(render 加).`msg` 保留原型之中文句,`regions` 為功能區索引.同一功能區之 `NO_PATH` 至多一則:上下方皆到不了者於決定側別時回報(`noWay`),排層時不再報、亦不因它改變同層之排法.盤點:`git grep -n "item('" src/layout.mjs`、`git grep -n "code: '" src`.測試:`unit-layout` 之 `R-GC-CHECK-01` 5 案.
- **R-GC-OVR-01 三層覆寫**:功能區 > 各圖 > 全域 > 預設;功能區鍵 `side`、`ax`、`anchor`、`tier`、`x`、`dx`、`join`.**給了而有效之覆寫不得靜默無作用**:左右側之 `ax`、`anchor`、`x`、`dx` 生效(`anchor` 優先於 `ax`,`x` 優先於 `dx`;起點在底緣者水平線低 24、其餘高 24;引線穿入自身之框逾 3 像素〔框線寬度以內者不計〕者列 `NO_PATH`);左右側只有 1 層且接點固定於靠截圖之端,`tier` ≥1 與指定另一端之 `join` 列注意 `OVERRIDE_UNUSED`(給定值與實際結果相同者不列).`layout.join` 為全域預設,於左右側不列注意.測試:`unit-layout` `R-GC-OVR-01` 6 案、`unit-conf` 覆寫列.
- **R-GC-ORDER-01 與輸入順序無關(原則 2)**:regions 經固定種子之隨機排列後,依 label 對應之 decisions、issues、notes、w、h 相同.測試:`unit-layout` `R-GC-ORDER-01`(4 組 × 4 種子);2026-11-12 另以 9 組 × 8 種子探測 72/72 相同.同成本之決勝若日後出現依輸入順序者,屬缺陷.
- **效能(L4 不適用,無 SLA)**:每圖功能區建議 ≤10;Node 端合成案 n=6/8/10/12/14/16 實測 151/997/158/112/172/191 ms(2026-11-12,不隨 n 單調);n≥12 之合成案有排不下之問題.窮舉上限 6、換向上限 3 為現行設計.

## 二、頁面內函式(R-GC-PAGE、R-GC-MEASURE)

- **R-GC-PAGE-01 自足**:經 `page.evaluate` 序列化執行之函式只能用參數與頁面全域,不得引用模組層識別字;每個模組只放該函式之 default export;不用展開、`??`、`?.`、`async`(免 rollup 轉譯注入輔助函式而於頁面內 ReferenceError).站點全集:`measureInPage`、`measureTextInPage`、`cropInPage`、`decodeInPage`、`waitFontsInPage`、`waitFramesInPage`.盤點:`git grep -n "page.evaluate(" src`(呼叫點只能傳上列 6 者或使用端之 `find.fn`);`ls src/*InPage.mjs` 須與 `unit-pkg` 之清單相同.測試:`unit-pkg` `R-GC-PAGE-01`(靜態,含站點全集之比對)、`unit-measureInPage`(src 經 page.evaluate)、`unit-dist`(dist 經全流程).
- **R-GC-MEASURE-01 量框**:`sel`、`at`＋`minW`/`minH`、`rect`(由 `find.fn` 於 Node 端先求)、`union`;`mode` `fit`(可見內容之聯集:文字、img／svg／canvas／輸入元件、字型圖示、小於容器一半之底色／漸層底／邊框／陰影元素;不足 4 像素之分隔線不計;扣除元素與量測根之間會裁切它之祖先所遮去者)/`box`;`pad`(只用最外層者);夾於視窗內距邊 3;寬或高 <8 為量不到.裁切:`overflow` 任一軸非 `visible` 者以其內距框逐軸裁切,`contain` 含 `paint`(含 `content`、`strict`)與 `content-visibility: auto` 者裁切兩軸;兩者不適用者(行內元素、`display: contents`、表格之列)不裁切;絕對、固定定位者只受其包含塊以上之祖先裁切(固定定位之包含塊為有 `transform`、`filter`、`perspective`、`contain` 等者).已知限制:`clip-path`、`mask`、`clip` 與捲動容器外之 `overflow-clip-margin` 不計.各元素之裁切資訊只算一次(深層巢狀時不隨層數平方增加).測試:`unit-measureInPage` 21 案、`api` `find.fn 為函數並以 arg 傳參`.
- **R-GC-MEASURE-02 union 收嚴**:任一成員量不到即整區量不到(原型為靜默略過;原則 3).成員未給 `mode` 者沿用所屬聯集之 `mode`(R-GC-FIND-01).測試:`unit-measureInPage`、`api` `R-GC-MEASURE-02`.
- **R-GC-MEASURE-03 字寬**:`ceil(measureText)`,字型字串由 `src/fontCss.mjs` 組成(單一擁有者;量字寬與 svg 之 `font-family` 共用,使量得之寬即繪製之寬):一般名稱加雙引號(含逗號者亦為單一名稱),通用關鍵字(`monospace` 等 13 個,不分大小寫)不加,其後接 `微軟正黑體, sans-serif`.盤點:`git grep -n "fontCss(" src`(定義 1、呼叫 2)、`git grep -n "微軟正黑體" src`(只在 `fontCss.mjs`);`fontOk` 以「指定字型＋泛用字型」對「只用泛用字型」三組比較判定(`document.fonts.check` 對系統字型恆回 true,不用).測試:`unit-measureInPage`、`unit-helpers`、`api-output` 之 `R-GC-MEASURE-03`.

## 三、輸入檢測(R-GC-ARG;dspec〈輸入參數之檢測機制〉)

- **R-GC-ARG-01 必給鍵無效即 reject `E_ARG`**,訊息 `invalid <路徑>: must be <種類描述>`,不回顯值;全部檢測先於任何副作用(V17);入口為 async,不同步拋錯(§5.1).
  - **K3 之例外(寫入目標與寫入、執行範圍;dspec §4 V4、§11〈寫入或刪除目標之路徑 opt 比照〉,排程第 795 項與其主控裁定)**:判準為「無效時改用預設是否擴大寫入或執行範圍」.見 R-GC-ARG-06.站點全集 2 處(`src/parseConf.mjs` 之 `strict` 呼叫點):`conf.dirPng`(png 之寫入位置)、`opt.names`(處理哪些圖);`opt` 本身因含 `opt.names` 而於給了且非一般物件時拒.`conf.dirWork` 為必給鍵(已拒);`opt.capture` 維持 K3(見 R-GC-ARG-06).
    - 上述以 wsemi `getOptReader` 之 `rd.strict` 讀(`strict` 為 `src/parseConf.mjs` 內之包裝:其拋錯改以本套件之路徑與固定詞彙重發 `E_ARG`,訊息不含值);盤點:`git grep -n "strict(" src/parseConf.mjs`(3 行:`strict` 內之 `R(o).strict` 與 2 個呼叫點).
- **R-GC-ARG-02 選填鍵無效視為未給、改用預設(K3)**;每鍵只讀一次,讀取拋錯即無效(V11);一般物件只讀自有屬性(見 R-GC-ARG-05 之讀鍵);不改寫呼叫端之物件(V9);未宣告之鍵忽略(V7).種類判定本身拋錯(可撤銷之 Proxy、`getPrototypeOf` 陷阱拋錯)視為不屬該種類,不讓例外逸出;非預期之例外一律回固定詞彙之 `E_ARG`(`invalid conf: must be readable plain data`).檢測期間不呼叫使用端之方法(`find.arg` 之 `toJSON`、getter 皆不觸發;`find.fn` 之原始碼以 `Function.prototype.toString` 取).
  - 結構類(A1～A3)之容器以 `Array.isArray` 判定(不以 `Object.prototype.toString`,免被 `Symbol.toStringTag` 冒充),長度至多 100000;長度與元素只讀自有屬性(`rdIdx`,經描述子,每個索引一次),空洞與只在原型上之索引讀為 undefined 而為無效元素,錯誤指到該索引(選填之 `crop`、`mousePark` 則整鍵改用預設;`at` 為整鍵之訊息).站點全集 7 處(`names`、`views`、`regions`、`union`、`at`、`crop`、`mousePark`);盤點:`git grep -n "arrOf(" src/parseConf.mjs`(定義 1、呼叫 7).測試:`unit-conf`〈陣列只認自有之元素〉.
  - F1 之判定見 R-GC-ARG-07(單一擁有者 `src/isUsableFun.mjs`).
  - O1 一般物件之判定為 wsemi `isPlainObj`(單一擁有者;dspec §3.6 O1、§4 V4;排程第 789 項起):只看原型(`Object.prototype`、`null`,或他 realm 之原生 Object 原型),不讀 `Symbol.toStringTag`(故檢測 `conf` 與 `find.arg` 時不呼叫使用端定義於該鍵之存取器),判型拋錯回 false.站點全集 13 處:`src/parseConf.mjs` 8 處(`kObj`、`sub`、`parseStyle` 之 shadow、`parseFind`、`conf`、`views[i]`、`regions[j]`、`snapArg`;`opt` 本身之判定自第 795 項起由 `getOptReader` 為之〔同一判定 `_plainKind`〕;給了而非一般物件時,一般之鍵為未給、`opt.names` 之讀取拒,見 R-GC-ARG-06)、`src/capture.mjs` 1 處(`find.fn` 之回傳)、`src/render.mjs` 4 處(資料檔之 `d`、`d.size`、`regions[k]`、`box`);盤點:`git grep -n "isPlainObj(" src`(去 import 與註解行為 11 行、13 個呼叫;`render.mjs` 兩行各 2 個)、`git grep -n "isobj" src`(須 0).
    - 變更紀錄(2026-12-02,第 795 項):`capture.mjs`、`render.mjs` 之 wsemi `isobj` 改為 `isPlainObj`.`find.fn` 之回傳(只在注入非 Playwright 之頁面替身時可見):類別實例與以之為原型者由接受改為 `E_BOX_NOT_FOUND`;`Symbol.toStringTag` 偽稱他種類之一般物件由 `E_BOX_NOT_FOUND` 改為接受.`render.mjs` 之輸入為 `JSON.parse` 之結果,兩判定逐節點相同(隨機 JSON 653845 節點、0 處不同),行為不變.測試:`unit-capture` 3 案.
    - 變更紀錄(2026-12-01,第 789 項;自寫之 `isPlain`〔`isobj` 讀 `Object.prototype.toString` 再比原型〕刪除,原則 14 不留相容):①`Symbol.toStringTag` 偽稱他種類或其存取器拋錯之一般物件,由無效改為有效(`conf` 由 `E_ARG invalid conf: must be a plain object` 改為正常解析;選填者由預設改為採用);②他 realm 之一般物件由無效改為有效;③包裝一般物件而 `get` 陷阱拋錯之 Proxy 作 `conf`,由 `invalid conf: must be a plain object` 改為讀第一個必給鍵時之 `invalid conf.dirWork: must be a non-empty path string without NUL`(仍為 E_ARG、無副作用);④`arguments` 物件與模組命名空間物件(原型為 `Object.prototype` 或 `null`)由無效改為一般物件,其下之鍵照宣告表檢測;⑤`find.arg` 之 `Symbol.toStringTag` 為存取器時,檢測不再呼叫之(舊版呼叫 1 次,與本條「檢測期間不呼叫使用端之方法」不符).陣列、Date、Map、類別實例、函數、以類別實例為原型者、已撤銷之 Proxy、`getPrototypeOf` 陷阱拋錯之 Proxy 仍無效,結果不變.錯誤與警告之訊息字串皆未改.
- **R-GC-ARG-03 `opt.debug`**:為 true 時警告被改用預設之鍵,經 `opt.funLog('warn', { msg })` 或 `console.warn`;訊息不含值;同一次呼叫內每則只一次(本入口每批呼叫一次,不設行程層之去重——刻意不套 K3 之「每個行程只警告一次」,因其目的為逐筆呼叫之判斷函數不洗版).reject 前之警告亦交 `funLog`.
- **R-GC-ARG-04 數字字串轉為數值後使用(K4)**:以 wsemi `isenum`／`iseint` 判定,`Number(String(v).trim())` 轉換.
- **R-GC-ARG-05 讀鍵經 wsemi `getOptReader`、宣告表暫行手寫(主控裁定 D-3;排程第 795 項)**:
  - **讀鍵**(dspec §4 V4 丙;主控定 conf 與 opt 同法,原則 4):`conf`、`opt` 及其內之一般物件(`env`、`style`、`shadow`、`layout`、`capture`、`views[i]`、`regions[j]`、`find`、`anchor`)一律經 `getOptReader` 讀——只讀自有屬性(繼承之鍵視為未給;Proxy 只觸發 `getOwnPropertyDescriptor` 陷阱,存取器以該物件為 this 呼叫一次)、每鍵只取一次(`parseConf` 內以 `Map` 快取每個物件之讀取器,同一物件被多處引用亦只讀一次).只用其 `opt`(由 `getOptReader` 判 opt 本身:非一般物件時一般之鍵為未給〔K3〕,K3 例外之鍵 `opt.names` 之讀取則拒,見 R-GC-ARG-06)、`status`、`read` 與 `strict`(K3 之例外,見 R-GC-ARG-01);**不用其寬鬆讀取 `rd()`、`rd.int()`**——其警告以 `funLog(msg, { fn, reason, key })` 送出,與本套件 `opt.funLog(label, info)` 之簽章不同,且每行程去重(與 R-GC-ARG-03 之「每次呼叫各一則」不同);種類檢測、K4 之轉換與警告仍由本模組為之.`getOptReader` 建立時另讀該物件之 `debug`(恰為 true 時再讀 `funLog`):`conf` 內各物件之此二鍵未宣告,讀得之值不使用(以測試釘住不因之警告、不呼叫其 `funLog`).陣列(`views`、`regions`、`union`、`at`、`mousePark`、`crop`、`names`)非一般物件,仍以索引讀長度與元素各一次(`rdIdx`).盤點:`git grep -n "rdk(\|rdIdx(\|R(o)" src/parseConf.mjs`(使用端之一般物件只經 `rdk`、`strict` 讀;`git grep -n "o\[k\]" src/parseConf.mjs` 須只有 `rdIdx` 1 處,`git grep -n "\[key\]" src/parseConf.mjs` 只見本模組自建之物件〔預設、宣告表、輸出〕;`find.arg` 之快照另以 `snapArg` 之描述子讀自有資料屬性).
  - **宣告表**:以 wsemi 公開之判斷函數(`isPlainObj`、`isestr`、`isbol`、`isenum`、`iseint`,函數類經 `isUsableFun`〔R-GC-ARG-07〕)與 `Array.isArray` 逐鍵宣告於 `src/parseConf.mjs`,不引用 wsemi 內部之 `_optVal`;wsemi 之宣告表式整批解析(dspec §7「opt 解析」,回 `{ err, o }`)尚未實作,上線後改用之,屆時本表之語意不變.
  - 變更紀錄(2026-12-02,第 795 項;原則 14 不留相容,README〈Breaking changes〉):①繼承之鍵不再讀(例:原型上之 `capture: true` 不再使 `opt.capture` 為 true;`dirWork` 只在原型上者 `E_ARG`);②Proxy 改經 `getOwnPropertyDescriptor`:`get` 陷阱拋錯者不再使各鍵無效(第 789 項變更紀錄③之結果改為正常解析),`getOwnPropertyDescriptor` 陷阱拋錯者該鍵為讀取拋錯;③同一物件被多處引用時存取器只呼叫一次;④`conf` 內各物件之 `debug`(與 `funLog`)被讀取一次而不使用;⑤`conf.dirPng` 給了而無效即拒(R-GC-ARG-01).有效輸入(一般物件之自有資料屬性)之結果不變;錯誤與警告之既有訊息字串皆未改,新增 `invalid conf.dirPng: must be a non-empty path string without NUL`(同項之主控裁定續輪改為 `chkPath` 之二分訊息,見 R-GC-ARG-06).
- **R-GC-ARG-06 K3 之例外之鍵、opt 本身與路徑之判定(排程第 795 項主控裁定;2026-12-02)**:
  - **opt.names**(圖名陣列,決定處理哪些圖即寫入與執行範圍):未給(`undefined`、`null`)預設全部圖;給了而無效(非真陣列、元素非非空字串、有空洞、陣列超過 100000 項、讀取拋錯)即 reject `E_ARG` `invalid opt.names: must be an array of non-empty strings`(陣列本身有效而元素無效者指到第一個無效之索引:`invalid opt.names[k]: must be a non-empty string`),先於任何開頁與寫檔.理由:舊制無效即改用預設(全部圖),使未被選取之圖被開頁、執行其 `open` 並覆寫其輸出(放寬寫入與執行範圍;原則 1、3).**三態**:未給(`undefined`、`null`)＝全部圖;空陣列 `[]` ＝零張圖;無效＝拒.空陣列依字面為「沒有要處理的圖」(主控裁定續輪之二,2026-12-02):`WGuidechart` 於檢測與名稱核對後即 resolve `[]`(`src/WGuidechart.mjs` 圖之選取段,`o.names.length === 0`),**不起瀏覽器**(`env.launchBrowser` 不被呼叫)、不開頁、不執行任何圖之 `open`、不呼叫 `openPage`／`afterCapture`、不建資料夾、不寫任何檔、不讀資料檔、無 `funLog`／`onTrace` 事件、不送無效選填鍵之警告(第 1805 項),取景與只繪製皆然;`conf` 仍先檢測(無效 → `E_ARG`).理由:空陣列常來自過濾結果,舊制改處理全部圖(對全部圖開頁、執行 `open` 並覆寫輸出)與無效之 `names` 同一形狀,會擴大寫入範圍(原則 1;dspec §4 K3 例外與 §11 第 660 行之精神);字面語意即零張,不必拒收.檢測之陣列為快照(各元素只讀一次,回傳非同一參照).名稱不存在仍為 `E_VIEW_NOT_FOUND`.
  - **opt 本身**(V4 丙):含 K3 例外之鍵(`names`),故 `opt` 給了而非一般物件(陣列、函數、原始值〔含 `0`、空字串、`false`〕、類別實例、`Map`、已撤銷之 Proxy、`getPrototypeOf` 陷阱拋錯之 Proxy)即 reject `E_ARG` `invalid opt: must be a readable object`(與 dspec §4 V4 同字);`undefined`、`null` 為未給.舊制視為 `{}`.
  - **opt.capture 維持 K3**:無效時改用預設 `false`(只繪製:不開頁、不起取景、不寫截圖與資料檔),不擴大寫入或執行範圍,故不列例外(判準見上).已知取捨:使用端誤傳 `'true'` 時以既有截圖產圖(`debug` 時警告);既有截圖不存在或 `find` 已變時 `E_NOT_CAPTURED`／`E_STALE` 擋下.
  - **路徑(`conf.dirWork`、`conf.dirPng`)之判定與訊息為 wsemi `chkPath` 之單一實作**(非空字串、不含 NUL;有效回空字串,無效回 `invalid <名稱>: must …`、不含輸入值),另限至多 4096 字元(本套件之上限,訊息 `invalid <名稱>: must be at most 4096 characters`).無效訊息依 `chkPath` 之二分:`must be a non-empty string`(非字串、空字串、未給、讀取拋錯)、`must not contain a NUL character`.有效範圍與舊 `kPath` 相同(非空字串、無 NUL、≤4096).實作:`src/parseConf.mjs` 之 `pathMsg`、`kPath.msg`,`kErr` 於 `req`／`strict` 之無效訊息取 `k.msg`.盤點:`git grep -n "chkPath" src`(1 處匯入、1 處呼叫);路徑之其他自寫判定 0.
  - 測試:`unit-conf` 〈R-GC-ARG-06〉13 案(opt 本身 2、`opt.names` 無效 20 值、警告先於拒絕、`opt.capture` 維持 K3、**空陣列＝零張圖〔resolve `[]`、`launchBrowser`／`open`／`openPage`／`afterCapture`／`funLog`／`onTrace` 皆 0 次、資料夾未建,取景與只繪製各一〕、未給／`null`／非空仍進入流程〔以走到起瀏覽器為正向證據〕、空陣列仍先檢測 `conf`**、快照、`rd.strict` 讀法與繼承之鍵、路徑與 `chkPath` 同一訊息與 4096 上限);`api-WGuidechart` 〈R-GC-FLOW-03 opt.names 為空陣列〉1 案(真瀏覽器與真檔案系統:既有輸出之檔案樹〔檔名、大小、修改時間〕不變、不再啟動瀏覽器;對照:非空 `names` 確會重寫,證快照看得見改寫)、必給表 `dirWork`／`dirPng` 各案(訊息依 `chkPath`)、選填表 `opt` 未給與 `opt.names` 之有效值.
  - 變更紀錄(2026-12-02,第 795 項主控裁定;原則 14 不留相容,README〈Breaking changes〉):①`opt.names` 給了而無效由「改用預設(全部圖)並警告」改為拒絕;②`opt` 給了而非一般物件由「視為 `{}`」改為拒絕;③`dirWork`／`dirPng` 無效訊息由 `must be a non-empty path string without NUL` 改為 `chkPath` 之二分;④`opt.names: []` 由「處理全部圖」改為「處理零張圖」(resolve `[]`,不起瀏覽器、不開頁、不寫檔;主控裁定續輪之二);有效輸入之結果不變(未給與非空 `names` 之行為不變).上輪(同項)之「`opt` 非一般物件時各鍵視為未給、不拒」因 `opt.names` 列為例外而被②取代.
- **R-GC-ARG-07 函數類輸入之判定(排程第 844 項;2026-12-03,配合 wsemi 1.9.96 之 `isfun` 改 `typeof`)**:
  - **判定**(單一擁有者 `src/isUsableFun.mjs`,依序):① wsemi `chkReadable(v, { fun: true })` 為 `''`(`fun` 另讀 `Symbol.toStringTag` 之有無與描述子);② wsemi `isfun`(`typeof v === 'function'`;dspec §3.6 F1);③ `Object.prototype.toString.call(v)` 非 `[object GeneratorFunction]`、`[object AsyncGeneratorFunction]`.永不拋錯.
  - **不屬之者與理由**:(a) **generator 函數**(`function*` 與 `async function*`;含 bound、Proxy 包裝、他 realm):呼叫只回傳產生器物件而函式體不執行——作 `open` 則開頁步驟靜默略過、作 `close` 則瀏覽器不關閉(原則 1、3);(b) **讀取即拋錯之函數**(已撤銷之函數 Proxy、讀標籤或 `has`／`get` 陷阱拋錯者):dspec §4 V11 讀取拋錯即無效,且呼叫即拋 TypeError.F1 之 `typeof` 為下限,本套件之收斂以 (a)、(b) 為限;`isfun` 之外另收嚴屬本套件之決定(派工第 844 項授權).
  - **無效之處置**(沿用各通道):必給鍵(`env.launchBrowser`、`views[i].open`、`find.fn`)→ `E_ARG invalid <路徑>: must be a function`(先於任何副作用,V17);選填鍵(`env.openPage`、`env.afterCapture`、`opt.funLog`、`opt.onTrace`)→ 視為未給(K3;`opt.debug` 時警告);`launchBrowser()` 回傳之 `newPage`、`close` → `E_BROWSER`(`close` 可用者仍關閉之);`openPage` 回傳之 `screenshot`、`evaluate`、`viewportSize` → `E_OPEN`(先於 `view.open`;讀取該方法拋錯者同此,原錯誤為 `cause`),並關閉該頁之 context.`viewportSize()` 呼叫拋錯或其回傳之寬高讀取拋錯 → `E_OPEN` `reading the viewport failed: …`.關閉瀏覽器以 `Reflect.apply` 呼叫首次讀得之 `close`,不經該函數自己之 `call`.
  - **站點全集**:`src/parseConf.mjs` 之 `kFun`(7 個函數鍵)、`src/WGuidechart.mjs`(`browser.newPage`、`close`)、`src/capture.mjs`(頁面之 3 個方法);盤點:`git grep -n "isUsableFun(" src`(去定義與註解行為 4 行、6 個呼叫:parseConf 1、WGuidechart 2、capture 3)、`git grep -n "isfun" src`(只見 `isUsableFun.mjs`).`opt.onTrace` 先經 `kFun` 再交 wsemi `getTrace`(其內部之 `isfun` 對已判過之值同結果).
  - 變更紀錄(排程第 847 項裁定,第 1805 項實作,2026-12-30):同步 generator 函數(`function*`)由屬函數改為不屬.
  - **與 1.9.95 之判定逐類對照**(2026-12-03):一般、箭頭、async、generator、bound、Proxy、他 realm、class、async generator 四形(原樣、bound、Proxy、他 realm)、已撤銷、讀標籤／has／get 陷阱拋錯、set／getPrototypeOf／ownKeys／apply／gOPD 陷阱、非函數值,結果皆相同;不同者只有刻意改寫 `Symbol.toStringTag` 或寫入類陷阱之四類(隨 `typeof` 與改以所見之標籤判 async generator):由有效改無效——偽稱 `[object Function]` 之非函數物件、帶可寫偽標籤 `AsyncGeneratorFunction` 之函數;由無效改有效——帶不可寫之他種偽標籤之函數、只有 `set`／`deleteProperty` 陷阱拋錯而原型鏈帶該標籤之函數 Proxy(README〈Breaking changes〉).
  - **已知限制**:刻意覆寫或隱藏 `Symbol.toStringTag`(或把原型設為 null)之 generator、async generator 函數辨不出而視為函數,1.9.95 亦然.
  - 測試:`unit-conf` 〈R-GC-ARG-07〉9 案(3 個必給鍵經公開入口斷言 reject 與無副作用、4 個選填鍵、7 鍵 × 可用函數之對照、`funLog` 為 async generator 時警告改經 console.warn);`unit-capture` 10 案(方法讀取拋錯 3 案、`close` 之 `call` 被改寫 1 案;另 6 案為替身:可用方法之對照、`newPage`、`close`、`screenshot`、`evaluate`、`viewportSize`).斷言一律 `assert.ok` 加固定訊息(值可能不可讀).變異(2026-12-03;腳本為本輪暫存,未入庫)11 項全轉紅:拿掉可讀性檢查、`chkReadable` 不帶 `fun`、拿掉 `isfun`、拿掉 async generator 之排除、改以原型判(漏他 realm)、`kFun`／`newPage`／`close`／`screenshot`／`evaluate`／`viewportSize` 改回 `typeof`.
- 盤點:`git grep -n "req(\|opt1(\|sub(" src/parseConf.mjs`(宣告點全集);`git grep -n "wsemi/src/_" src`(須 0).測試:`test/unit-conf.test.mjs`(必給 63 案經公開入口斷言訊息全文與無副作用〔含第 795 項之 `dirPng` 給了而無效 6 案、`dirWork` 超過 4096 字元 1 案;路徑訊息依 `chkPath`〕;另 2 案 E_VIEW_NOT_FOUND 與不同步拋錯;選填 74 案〔含 `opt` 未給與 null、`opt.names` 之未給／空陣列／有效、`opt.capture` 維持 K3〕;V9 1 案;debug 3 案;style、layout 每鍵之逐鍵接線 32 案〔無效值改用預設並警告恰一則、有效值採用〕;外審補案 15 案〔聯集之 8 層上限與深層成員之警告路徑、偽陣列、空洞、可撤銷之 Proxy、拋錯之 toStringTag(第 789 項起斷言為仍屬一般物件且存取器未被呼叫)、F1(R-GC-ARG-07 之簡例)、XML 字元、find.arg 之核對鍵、toJSON 不被呼叫、find.arg 之 K3〕;函數判定 9 案(R-GC-ARG-07);O1 之判定 5 案〔他 realm、偽標籤與 null 原型、find.arg 之標籤存取器不被呼叫、非一般物件仍無效、Proxy 之兩種陷阱(第 795 項起為 `getPrototypeOf` 與 `getOwnPropertyDescriptor` 陷阱拋錯)〕;讀鍵經 `getOptReader` 6 案〔opt 只讀自有屬性、conf 與其下之物件只讀自有屬性、繼承之 dirWork、Proxy 只經描述子且每鍵恰一次、共用物件只讀一次、conf 內之 debug／funLog 不生效〕;K3 例外之鍵、零張圖與路徑 13 案(R-GC-ARG-06);合計 220).`test/unit-capture.test.mjs` 16 案(`find.fn` 之回傳 3 案:類別實例、一般物件三種、陣列／Map／函數;瀏覽器與頁面方法 10 案,R-GC-ARG-07;`viewportSize()` 拋錯與截圖為緩衝區之區段 2 案,R-GC-CAP-01、R-GC-PNG-01;瀏覽器關閉完成後才了結 1 案,R-GC-ERR-01).變異(2026-12-01):9 處 `isPlainObj` 呼叫點逐一改回舊判定,9/9 皆有案轉紅.變異(2026-12-02,第 795 項;腳本為本輪暫存,未入庫):第一輪 10 項(opt1 另呼叫 `rd()`、`rdk` 改回 `o[k]`、讀取器不快取、`dirPng` 改回 K3、`strict` 吞錯、`strict` 不檢、`strict` 不回快照、`rdk` 之讀取拋錯不算無效、`capture` 之判定改回舊判定與拿掉)與主控裁定後 14 項(`kErr` 忽略 `k.msg`、`pathMsg` 不經 `chkPath`、長度上限拿掉與差一、`opt.names` 改回 K3、`strict` 不辨識 opt 本身之 invalid 或 unreadable、opt 訊息名稱錯、`kNames` 之 every 改 some／不檢元素／不判真陣列、`strict` 與 `req` 之訊息不帶給定之值、拿掉 `capture` 之讀取),共 24/24 轉紅(第一輪之 `strict` 回原值一項,於 `opt.names` 為快照後不再等價).

### 宣告表

種類代號依 dspec §3;「必給」無效 → reject `E_ARG`;「選填」無效 → 預設(K3).表內之 F1 皆依 R-GC-ARG-07(generator、async generator 與讀取即拋錯之函數無效).

| 路徑 | 種類 | 必給 | 預設 | 備註 |
|---|---|---|---|---|
| `conf` | O1(原型為 Object 或 null,含他 realm 之原生 Object 原型;wsemi `isPlainObj`,不讀 `Symbol.toStringTag`;表內各 O1 同此) | 是 | — | |
| `conf.dirWork` | S4 路徑(wsemi `chkPath`:非空字串、不含 NUL;另 ≤4096) | 是 | — | `path.resolve`(cwd 相對);無效訊息依 `chkPath` 之二分(R-GC-ARG-06) |
| `conf.dirPng` | S4 路徑(同上) | 否 | `<dirWork>/png` | 寫入目標(K3 之例外):給了而無效即 reject `E_ARG`,`null` 為未給(R-GC-ARG-01、06);不得與 `<dirWork>/shots` 為同一位置或互為上下層(R-GC-OUT-02) |
| `conf.env` | O1 | 是 | — | |
| `env.launchBrowser` | F1 | 是 | — | 回傳值見下列「回呼之回傳值」 |
| `env.openPage` | F1 | 否 | `browser.newPage({ viewport: 1600×900, deviceScaleFactor: 1 })` | 回傳值見下列 |
| `env.helpers` | X | 否 | undefined | 原樣交給 `open`(V8) |
| `env.afterCapture` | F1 | 否 | 不呼叫 | |
| `conf.style`、`views[i].style` | O1 | 否 | 繼承 | 非物件 → 整份視為未給 |
| `style.frame`、`lead`、`textColor` | 顏色 `#rgb`、`#rrggbb`、CSS 色名(`src/isColorName.mjs`:148 個具名顏色與 `transparent`、`currentcolor`,不分大小寫) | 否 | `#FF0606`、`#999999`、`#000000` | |
| `style.frameW`、`leadW` | N2 `gt:0`、`max:50` | 否 | 5、3 | |
| `style.font` | S1,≤100,無頭尾空白,不含 `"'<>&;\`;只含 XML 文字碼點(見 label) | 否 | `Microsoft JhengHei` | |
| `style.fs` | N2 `gt:0`、`max:400` | 否 | 36 | |
| `style.shadow` | `null` 或 O1 逐鍵合併:`dx`、`dy` N2 ±200;`blur` N2 0～100;`color` 顏色;`opacity` ratio | 否 | `{ dx:0, dy:4, blur:10, color:'#000000', opacity:0.35 }` | 非物件非 null → 繼承;個別鍵錯 → 該鍵繼承 |
| `conf.layout`、`views[i].layout` | O1 | 否 | 繼承 | |
| `layout.ext`、`edge`、`minGap`、`gapTop`、`gapBot`、`sideGap` | N2 0～10000 | 否 | `defaultLayout` | |
| `layout.rayM`、`nearM`、`pad`、`base`、`margin` | N2 0～1000 | 否 | 同上 | |
| `layout.crossPen`、`penRight`、`penLeft`、`nearPen`、`movePen`、`orderPen`、`framePen` | N2 0～1e9 | 否 | 同上 | |
| `layout.maxSlope` | N2 `gt:0`、`max:100` | 否 | 2.5 | |
| `layout.tierGap`、`lineGap` | `null` 或 N2 `gt:0`、`max:10000` | 否 | null | |
| `layout.spread` | S3 `even`／`near` | 否 | `even` | |
| `layout.join` | S3 `l`／`r`／`auto` | 否 | `l` | |
| `layout.sideEdges` | B1 | 否 | true | |
| `layout.canvasW` | 整數 0～16384(0 自動) | 否 | 0 | |
| `conf.capture` | O1 | 否 | `{}` | |
| `capture.mousePark` | `null` 或 `[x, y]` N2 0～100000 | 否 | `[1000, 4]` | 超出視窗者該圖不停放(debug 警告) |
| `capture.settle` | S3 `stable`／`fonts` | 否 | `stable` | |
| `capture.settleMs` | N2 `use:'timer'`、`gt:0` | 否 | 5000 | |
| `conf.views` | A2 非空,每列 O1;任一列錯即整批拒絕 | 是 | — | |
| `views[i].name` | S4 安全檔名 `^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$`,不以 `.` 或 `.layout` 結尾,非 Windows 保留名(含帶副檔名者),全部 views 唯一(不分大小寫) | 是 | — | |
| `views[i].open` | F1 | 是 | — | |
| `views[i].regions` | A2(可空) | 是 | — | |
| `views[i].crop` | `[x1,y1,x2,y2]` 整數 0～100000,x1<x2、y1<y2 | 否 | 全畫面 | 超出截圖或功能區落在裁切外 → `E_CROP`(繪製時) |
| `regions[j]` | O1 | 是 | — | |
| `regions[j].label` | S1,只含 U+0020～U+007E、U+00A0～U+D7FF、U+E000～U+FFFD 與成對之代理字元(C0／C1 控制字元、U+FFFE／U+FFFF、孤立代理字元皆拒) | 是 | — | 寫入 svg 須為 XML 1.0 容許之字元(原則 3) |
| `regions[j].find` | O1;`sel`、`at`、`fn`、`union` 恰給其一;union 深度 ≤8、不得自我參照 | 是 | — | |
| `find.sel` | S1 | 擇一 | — | |
| `find.at` | `[x, y]` N2 0～100000 | 擇一 | — | |
| `find.fn` | F1 | 擇一 | — | 原型之字串函式本體不收 |
| `find.arg` | 可傳入頁面之值:原始值(含 NaN、±Infinity、-0、BigInt)、真陣列、一般物件、Date;只讀自有之資料屬性,深度 ≤32、陣列長 ≤100000;存取器、循環參照、函數、Symbol、其他物件皆無效 | 否 | undefined | 取快照傳入頁面(檢測之值即使用之值);核對鍵帶型別標記(NaN 與 null、1n 與 2n、-0 與 0 皆不同) |
| `find.union` | A2 非空,元素為 find | 擇一 | — | |
| `find.mode` | S3 `fit`／`box` | 否 | 最外層為 `fit`;聯集之成員沿用所屬聯集者(逐層) | R-GC-FIND-01 |
| `find.pad` | N2 0～1000 | 否 | box 與 fn 為 2,其餘 6 | 只用最外層者 |
| `find.minW`、`minH` | N2 0～100000 | 否 | 0 | |
| `regions[j].side` | S3 `top`／`bottom`／`left`／`right` | 否 | 自動 | |
| `regions[j].ax` | ratio | 否 | 0.5 | |
| `regions[j].anchor` | O1 `{ edge: S3, at: ratio }` | 否 | 自動 | 任一鍵錯 → 整個 anchor 視為未給 |
| `regions[j].tier` | 整數 0～3 | 否 | 自動 | |
| `regions[j].x`、`dx` | N2 ±100000 | 否 | 自動、0 | |
| `regions[j].join` | S3 `l`／`r`／`auto` | 否 | `layout.join` | |
| `opt` | O1(由 `getOptReader` 判定) | 否 | `{}` | 含 K3 例外之鍵 `names`:`undefined`、`null` 為未給,給了而非一般物件即 reject `E_ARG` `invalid opt: must be a readable object`(V4 丙;R-GC-ARG-06) |
| `opt.capture`、`opt.debug` | B1 | 否 | false | `opt.capture` 無效 → 預設 false(只繪製,不擴大寫入或執行範圍;維持 K3) |
| `opt.names` | A3 元素 S1(快照) | 否 | 全部 | K3 之例外:給了而無效即 reject `E_ARG` `invalid opt.names: must be an array of non-empty strings`,元素無效者指到第一個無效之索引 `invalid opt.names[k]: must be a non-empty string`;`[]` ＝零張圖(resolve `[]`,不起瀏覽器、不開頁、不寫檔、不送事件與警告;R-GC-ARG-06);名稱不存在 → `E_VIEW_NOT_FOUND`(引用不到,原則 3) |
| `opt.funLog`、`opt.onTrace` | F1 | 否 | 無 | |
| 未宣告之鍵 | — | — | — | 忽略(V7) |

回呼之回傳值與讀回之資料檔(皆為套件之輸入):

| 來源 | 種類 | 無效之處置 |
|---|---|---|
| `launchBrowser()` 之回傳 | 物件,其 `newPage`、`close` 為函數(R-GC-ARG-07;各讀一次,讀取拋錯視為缺) | `E_BROWSER`;讀得到可用之 `close` 者仍關閉之 |
| `openPage()` 之回傳(或預設之 `browser.newPage`) | 物件,`screenshot`、`evaluate`、`viewportSize` 為函數(R-GC-ARG-07);`viewportSize()` 非 null(固定視窗) | `E_OPEN` |
| `page.screenshot()` 之回傳 | U1 二進位(`Uint8Array`,含 Buffer);取景截圖之寬高須等於視窗(deviceScaleFactor 為 1) | 非二進位 → `E_BROWSER`;尺寸不符 → `E_OPEN` |
| `find.fn` 經 `page.evaluate` 之回傳 | `null`/`undefined`(量不到)或一般物件(O1,wsemi `isPlainObj`;非 Playwright 之頁面替身回傳類別實例者無效),`x1`、`y1`、`x2`、`y2` 為 N3 嚴格數字(有限之原始 number;Playwright 回傳之值無數字字串之需),各讀一次以快照檢測與使用 | `E_BOX_NOT_FOUND` |
| `data/<名稱>.json` | 一般物件(O1,wsemi `isPlainObj`;`size`、`regions[k]`、`box` 亦同);`size.width`、`size.height` 為整數 1～100000(N2,數字字串轉換);`regions` 為真陣列,每列 `findKey` 為字串、`box` 四值為 N2(轉換後使用);`shotHash` 為字串或沒有此欄 | `E_DATA`(非 JSON 亦同) |
| `shots/<名稱>.png` | 可完整解碼之 PNG(於繪製頁以 `img.decode()` 驗),寬高等於 `size`,內容之指紋等於 `shotHash`(沒有此欄之舊資料檔不比) | `E_DATA` |

- **R-GC-FIND-01 `find.mode` 之繼承**(排程第 1805 項):聯集之成員未給(或無效)之 `mode` 沿用其所屬聯集生效之 `mode`,逐層而下;自己給者用自己之值.聯集至多 8 層(最外層為第 1 層),逾者 `E_ARG` 並指到該層.`pad` 之預設與核對鍵 `findKey` 皆依生效之 `mode`;最外層未給者之結果與 `findKey` 與改前逐字相同(既有資料檔不因此過期).測試:`unit-conf` `R-GC-FIND-01` 2 案、`api-output` `R-GC-MEASURE-02`.
- **R-GC-PNG-01 png 檔頭之讀取**(`src/pngSize.mjs`):以 `DataView(buffer, byteOffset, byteLength)` 讀,不複製;`byteOffset` 不為 0 之區段與 Buffer 結果相同,不讀區段以外之位元組.盤點:`git grep -n "\.buffer" src`(只此 1 處).測試:`unit-helpers` `R-GC-PNG-01` 3 案、`unit-capture`〈截圖為較大緩衝區之區段〉.
- **R-GC-CAP-01 取景之次序**:開頁 → `open` → 停放滑鼠 → 穩定等待 → 量框 → `afterCapture` → 寫暫存檔;任一步失敗皆關閉該頁之 context.測試:`unit-capture` `R-GC-CAP-01`.
- **R-GC-OUT-01 輸出檔之就位**(`src/stageFiles.mjs` 為寫檔之單一擁有者;排程第 1805 項):一張圖之 5 檔(取景時含截圖與資料檔)先寫為目標同夾之暫存檔(`.<檔名>.<pid>.<亂數>.tmp`),該圖全部步驟成功後才依序改名就位;任一檔就位失敗即還原已就位者;結束時不留暫存檔.還原時目標被占用而還原不了者,保留舊檔之複本(`.bak`),不刪除使用者之舊檔.取景之兩檔先就位資料檔、再就位截圖;其間中斷者由 `shotHash` 辨出(`E_DATA`,須重新取景),不靜默產出錯圖.暫存檔放目標同夾而不集中於一處:`dirPng` 可在他磁碟區,跨磁碟區之改名不是原子取代.圖之間為兩階段(先全部取景再逐圖繪製),故取景階段失敗者各圖皆不更新.盤點:`git grep -n -e writeFileSync -e copyFileSync -e fsRenameFileSafe src`(只在 `stageFiles.mjs`).暫存檔名已有同名之檔者以 `EEXIST` 失敗,不覆寫後照用.測試:`unit-stageFiles` 7 案、`api-output` `R-GC-OUT-01` 5 案.
- **R-GC-OUT-02 `dirPng` 與 `shots` 夾分開**:兩夾之 png 同名,重疊則成品圖取代截圖;以 wsemi `fsIsPathOverlap` 依實際位置判(大小寫、目錄連結),同一位置或互為上下層即 reject `E_ARG`,先於任何寫檔與啟動;位置無法判定(如父層無權讀取、經指向不存在位置之目錄連結)為 `E_FS`,亦先於任何寫檔與啟動.`svg`、`data` 夾之檔名不與 png 相撞,不拒.測試:`api-output` `R-GC-ARG-06` 2 案、`R-GC-OUT-02` 1 案.

- **R-GC-DATA-01 讀回之資料檔亦為輸入**:依上表驗 schema 與截圖 → 否則 `E_DATA`;截圖路徑由名稱推得,不取資料檔之 `shot` 欄;截圖之指紋(`src/shotHashOf.mjs`,`sha256:<十六進位>`)與資料檔所記不符 → `E_DATA` 並指出須重新取景(沒有此欄之舊資料檔只比尺寸);find 之核對鍵(正規化後之 find,`fn` 以 `Function.prototype.toString` 之原始碼、`arg` 以帶型別標記之快照鍵,只比較不執行;物件之鍵之次序亦算在內,因 `fn` 可依次序而異)不符 → `E_STALE`;未取景 → `E_NOT_CAPTURED`.只繪製時於起瀏覽器前先驗(解碼之驗於繪製頁).測試:`api` `R-GC-DATA-01` 4 案(改 find／未取景、schema 與 shot 欄、數字字串之資料、破損之截圖)、`api-output` `R-GC-DATA-01` 4 案(兩檔就位之間中斷之兩種次序、資料檔之各欄逐一無效、舊資料檔、圖名與內建鍵同名).以外部字串(圖名、標籤)查對照者一律用 `Map` 或自有鍵:`pre`、`staged`、`widths`、`wMap`、`readers` 皆為 `Map`,`find.arg` 之快照以 wsemi `setOwnKey` 寫入.
- **R-GC-CROP-01**:裁切於繪製頁內以 canvas `drawImage` 完成(移除 sharp);超出截圖或功能區(夾後寬或高 <8)落在裁切外 → `E_CROP`.測試:`api` `R-GC-CROP-01`、`unit-measureInPage` `R-GC-RENDER-02`(與同區截圖之像素逐位元組相同).

## 四、穩定等待與觀察回調(R-GC-SETTLE、R-GC-TRACE;dspec〈計時器相關函數之觀察回調與測試〉)

- **R-GC-SETTLE-01**(`src/waitSettle.mjs`):`document.fonts.ready` → 雙 rAF → 截圖;`settle:'stable'` 時再「雙 rAF → 截圖 → 與前一張逐位元組比對」直到相同;`'fonts'` 時不比對.`settleMs` 為整段上限(真實計時器),逾時 reject `E_SETTLE`(不出圖,原則 1);兩道防線各管一事:①每個頁面操作與上限之計時器競速(操作卡住永不完成時,於上限即 reject);②每步開始前比對時刻(操作皆立即完成而不讓出給計時器時,仍於上限停止).逾時後仍在進行之頁面操作之 rejection 已吸收.截圖之回傳須為二進位,否則 `E_BROWSER`(不回顯值).取景之截圖即最後一張.應用層之就緒(資料載完、地圖靜止)由使用端寫在 `open` 內.
- **R-GC-TRACE-01**:`opt.onTrace` 經 wsemi `getTrace`(單一擁有者);事件 `view-open`、`settle-fonts`、`settle-sample { view, k, same }`、`settled { view, k }`、`settle-timeout { view, k }`、`shot`、`measured { view, region }`、`captured`、`layout { view, nIssue, nNote }`、`rendered`;皆帶 `view`(圖名);凍結、同步、拋錯與 rejection 忽略、未傳時不組事件.盤點:`git grep -n "trace('" src`.
- 測試(以事件與入口之完成同步,無固定等待):`api` `R-GC-SETTLE-01` 2 案(持續動畫之頁,測試於觀察到第一個 `same:false` 事件後才停止動畫——停止時點由事件決定,不以「動 N 影格自停」,因後者依賴「動畫比 Node 端往返久」之時間假設;斷言其後才 settled、截圖為最終態;持續動畫加 `settleMs:300` → `E_SETTLE` 與 `settle-timeout`;`settle:'fonts'` 不比對;不表達規格之上限一律給 120000 只防懸置)、`R-GC-TRACE-01`(五種回調結果相同、`this` 為 undefined);`unit-waitSettle` 5 案(可控之頁面替身:A、B、B 之比對語意;fonts;防線①操作永不完成 → E_SETTLE 且其後之 rejection 不成為未處理;防線②操作立即完成 → E_SETTLE;非二進位之截圖與操作拋錯 → E_BROWSER).變異證據(2026-11-12):固定等待 800ms、不比對截圖、上限失效、回調不隔離、只移除防線①、只移除防線②、不驗截圖之二進位 皆轉紅(防線②之變異使測試行程陷入無限之微任務迴圈而以 134 結束,亦屬未通過).首版曾有之「逾時旗標」與競速重疊(只移除競速者存活、只移除旗標者為等價變異),外審後移除旗標、改為時刻比對之防線②.非缺陷之時序變異(取景於 open 後延遲 1.5 秒):舊之「動 60 影格自停」設計 0/3、現行設計 3/3.負載試驗:本輪未做(派工未列).

## 五、入口、失敗通道與信任邊界

- **R-GC-API-01**:只 `export default WGuidechart`;靜態 `defaultStyle`、`defaultLayout` 為深凍結之複本;不提供 `runCli`(行程層之政策歸使用端,〈wsemi收錄原則〉§二).測試:`unit-pkg` `R-GC-API-01`、`unit-dist`.
- **R-GC-ERR-01**:一律 reject 帶 `code` 之 Error(`E_ARG`、`E_VIEW_NOT_FOUND`、`E_BROWSER`、`E_OPEN`、`E_SETTLE`、`E_BOX_NOT_FOUND`、`E_NOT_CAPTURED`、`E_STALE`、`E_DATA`、`E_CROP`、`E_FS`);訊息為固定英文詞彙只帶路徑索引;外來錯誤(使用端回呼、瀏覽器)經 wsemi `maskDiagErr`(秘密來源為空,只依內建樣式遮網址帳密)後掛 `cause`;已啟動之瀏覽器於成功與失敗皆恰關閉一次(以首次讀得之 `close` 呼叫);`opt.funLog` 之同步拋錯與回傳之 rejection 皆吸收.盤點:`git grep -n "mkErr('" src`.測試:`api` `R-GC-ERR-01`、各 reject 案之關閉次數.
- **R-GC-FLOW-01～04**:流程(檢測 → names〔空陣列即 resolve `[]`,其後各步皆不做,R-GC-ARG-06〕→ 只繪製時先驗資料 → 建資料夾 → launchBrowser → 取景 → 繪製 → 關閉);輸出 5 檔;png 寬＝截圖寬＋2×ext;`funLog` 收 `capture`、`render`、`warn`,預設不寫 console(〈診斷輸出與遮罩〉D2);交給 `funLog` 之內容為複本,接收端改動它不影響回傳值與寫出之檔.測試:`api` `R-GC-FLOW-01～04`、`api-output` `R-GC-FLOW-04` 2 案(內容為複本;資料檔、`layout.json` 與 `funLog` 之內容逐欄相符).
- **R-GC-TRUST-01 信任邊界**:conf 為程式碼;`launchBrowser`、`openPage`、`open`、`afterCapture` 於 Node 以使用端權限執行;`find.fn` 經 `page.evaluate(fn, arg)` 於被截圖之頁面內執行;套件內無 `new Function`、`eval`,不從資料檔或網路取得會被執行之內容.盤點:`git grep -n "new Function\|eval(" src`(須 0).測試:`unit-pkg` `R-GC-PKG-01`.README 〈信任邊界〉.
- **R-GC-SVG-01**:標籤以 wsemi `htmlEncode`;顏色與字型先過白名單、寫入時再 `htmlEncode`;數值為檢測後之 number.字型字串由 `fontCss` 組成(R-GC-MEASURE-03).陰影濾鏡之範圍為整張畫布(`filterUnits="userSpaceOnUse"`):陰影之邊界(位移 ±2.5×`blur`)已由 `layout` 計入畫布尺寸,算式只在該處,故陰影於畫布內不被截斷.測試:`unit-layout`、`api`、`api-output`(低矮圖與大 `blur` 之像素)之 `R-GC-SVG-01`.
- **R-GC-RENDER-01**:字型不在時 notes 加 `FONT_FALLBACK`.測試:`api` `R-GC-RENDER-01`.

## 六、套件與建置(R-GC-PKG、R-GC-DIST)

- **R-GC-PKG-01**:`dependencies` 只有 `wsemi`(層級 4);`w-playwright`(`^1.0.1`)列 devDependencies 供測試啟動瀏覽器;`playwright`、`playwright-core` 不得出現在任何依賴類別(`dependencies`、`devDependencies`、`peerDependencies`、`optionalDependencies`、`overrides`);不依 sharp;`scripts` 之測試類只有 `test`.測試:`unit-pkg`.
- **R-GC-PW-01 Chromium 系之啟動一律經 w-playwright**(排程第 442 項;對應 w-playwright 帳本 R-PW-ONLY、R-PW-WIRING;背景:Chromium 153 起每啟動一個新根行程即使 Windows 錯誤密碼次數 +1,w-playwright 於每次啟動合併出含守門功能之恰一串 `--disable-features`):
  1. `src` 不啟動瀏覽器(由使用端注入 `env.launchBrowser`);JSDoc 與 README 之範例寫注入形式 `launchBrowser: () => wpw.launchChromium()`,並寫明 Chromium 系須經 w-playwright(安裝、`ensureChromium()`、離線 `PLAYWRIGHT_BROWSERS_PATH`、真 Chrome／Edge 須自行安裝、守門參數與原因、`PWDEBUG`／`SELENIUM_REMOTE_URL` 不支援).
  2. R-PW-ONLY:`src`、`test`、`toolg` 之 `.mjs`／`.js`(含註解與 JSDoc 範例,不設註解例外;不含 `test/_tmp`)無直接匯入 `playwright`／`playwright-core`(靜態、動態 `import()`、`require`).盤點指令見本條末之區塊(須 0 命中).
  3. 啟動點全集:`src` 無;測試只有 `test/tools/launch.mjs` 之 `launchTestBrowser`(唯一啟動點,`wpw.launchChromium()`,headless shell;`makeLauncher` 與各測試檔皆呼叫它)與 `test/api-wpwWiring.test.mjs`(README 範例形式).盤點:`unit-pkg` 之啟動點全集案(去註解後掃 `launchChromium(Persistent)?(`、`chromium.launch`,結果須恰為此二檔).
  4. 接線(R-PW-WIRING):`api-wpwWiring` 以 `wpw.setBrowserTypeForTest` 之替身斷言①唯一啟動點與 `makeLauncher` 皆經 w-playwright(替身呼叫次數 >0,收到之合併後選項 `args` 末元素為恰一串 `--disable-features` 且含 `AutofillAiWalletPrivatePasses`、無頭、未指定 `channel`／`executablePath`);②README 範例形式注入 `WGuidechart` 跑全流程,替身以 `next()` 走真路徑(真啟動 headless shell),啟動恰 1 次、選項含守門、5 檔皆在.變異:M1 唯一啟動點不經 w-playwright → `api-wpwWiring` 與 `unit-pkg` 啟動點全集案轉紅;M2 `toolg` 匯入 `playwright-core` → `unit-pkg` R-PW-ONLY 案轉紅(2026-11-13 實跑).
  5. 本套件之測試只啟動 headless shell(無頭、不指定通道;錯誤密碼次數 +0),不啟動真 Chrome、Edge、完整 Chromium,故無 `findSystemChrome` 探測;日後若新增真瀏覽器測試,須經 w-playwright、每檔至多啟動一次(`before` 起、`after` 關)、跑前後讀錯誤密碼次數.
  測試:`unit-pkg`(R-PW-ONLY 2 案、R-GC-PW-01 啟動點全集、R-GC-PKG-01)、`api-wpwWiring` 2 案.

```
rg -n --glob '*.{mjs,js}' --glob '!**/node_modules/**' --glob '!**/dist/**' "(from\s+|import\(\s*|require\(\s*)['\"\`]playwright(-core)?['\"\`/]" src test toolg
rg -n --glob '**/package.json' --glob '!**/node_modules/**' "\"playwright(-core)?\"\s*:" .
```

  防空集合:同一指令對 w-playwright 之 `src/_pw.mjs` 必命中(該套件為允許清單,僅作指令有效性之正例).`docs/` 為發布流程(jsdoc)之產物,不在掃描範圍,下次發布重產.
- **R-GC-DIST-01**:`toolg/gDistRollup.mjs` 依〈自有套件之發布與建置腳本〉標準寫法(`'./src'`、`'./dist'`,`fns: 'WGuidechart.mjs'`,`runin: 'nodejs'`,external／globals 為 Node 內建之 `fs`、`path`、`os`、`crypto`〔`os`、`crypto` 為 wsemi 之暫存檔名函數與截圖指紋所用〕);測試以副本指定 cwd 執行該腳本,再以 dist 跑合成頁全流程(含裁切),layout.json、截圖、svg 與 src 相同.測試:`unit-dist` 4 案.

## 七、破壞性變更紀錄(相對原型)

原型未發布,依原則 14 不設相容層:具名匯出 8 個 → default 1 個;`runCli` 刪除;`find.fn` 由字串改函數＋`arg`;issues、notes 由字串改物件;union 收嚴;`settleMs` 由固定等待改上限(預設 5000);`dirPng`、`env.openPage` 改選填;繪製亦用注入之瀏覽器;進度改經 `funLog`.

第 1805 項(2026-12-30):逐條之改前、改後與使用端須改之處見 README〈Breaking changes〉之「晚於 1.0.59 之版本」.

第 844 項(2026-12-03,配合 wsemi 1.9.96):函數判定改以 `typeof` 為底(R-GC-ARG-07),只有兩類偽造標籤之函數／物件處置改變,見 R-GC-ARG-07 與 README〈Breaking changes〉;依賴 `wsemi ^1.9.96`.

遷移輪(排程第 442 項,2026-11-13):對外 API 與 `src` 邏輯不變;測試、README、JSDoc 範例之啟動改經 w-playwright,dev 依賴由 `playwright` 改為 `w-playwright`(R-GC-PW-01).
