# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

- 需求出處:使用端之 Gitea #133(功能指引圖之取景、排版與繪製;原型 3 檔約 900 行);設計與裁定見主控任務 20261112180920 之設計報告(7 點與 D-2、D-3).
- 測試指令:全套 `npm test`;單檔 `npx mocha --no-parallel "test/<檔>" --timeout 180000`.本套件無 `e2e-`(無使用者 UI),不開埠.
- 改動範圍 → 測試檔:`src/layout.mjs`、`genSvg.mjs`、`defaults.mjs` → `unit-layout`、`api-output`(另做新舊對拍,見 R-GC-LAYOUT-00);`stageFiles.mjs` → `unit-stageFiles`、`api-output`;`pngSize.mjs`、`shotHashOf.mjs`、`fontCss.mjs`、`isColorName.mjs` → `unit-helpers`(`fontCss`、`isColorName` 另 `unit-measureInPage`、`unit-conf`);頁面內函式(`*InPage.mjs`)→ `unit-measureInPage`、`unit-dist`、`api-WGuidechart`;`parseConf.mjs` → `unit-conf`;`isUsableFun.mjs`(R-GC-ARG-07)→ `unit-conf`、`unit-capture`、`api-WGuidechart`、`unit-dist`;`waitSettle.mjs` → `unit-waitSettle`、`api-WGuidechart`;`WGuidechart.mjs`、`capture.mjs`、`render.mjs`、`mkErr.mjs` → `api-WGuidechart`、`api-output`(`render.mjs`、`mkErr.mjs` 另 `unit-helpers`;`capture.mjs` 另 `unit-capture`:頁面替身,不起瀏覽器;`WGuidechart.mjs` 之 names 選取另 `unit-conf` R-GC-ARG-06:以 spy 驗未起瀏覽器);`toolg/gDistRollup.mjs`、`package.json` → `unit-dist`、`unit-pkg`;`test/tools/launch.mjs`(測試啟動瀏覽器之唯一啟動點)→ 全部啟動瀏覽器之測試(`api-WGuidechart`、`api-output`、`api-wpwWiring`、`unit-dist`、`unit-measureInPage`)與 `unit-pkg`.

## 分冊索引

2026-12-30 起依類型分冊(只搬移,條號、節號、標題與內容不變).他處所引之「rulebook.md 之某條」依下表找到所在之檔.新增時編號續用、寫入所屬分冊,並更新本表.

| 檔 | 內容 | 條號或節 |
|---|---|---|
| `rulebook.md`(本檔) | 排版、頁面內函式、穩定等待與觀察回調、入口與失敗通道、套件與建置、破壞性變更紀錄 | 〈一、排版〉、〈二、頁面內函式〉、〈四、穩定等待與觀察回調〉、〈五、入口、失敗通道與信任邊界〉、〈六、套件與建置〉、〈七、破壞性變更紀錄〉 |
| `rulebook_arg.md` | 輸入檢測之規則: 必給鍵、選填鍵、`opt.debug`、數字字串、讀鍵、K3 例外與路徑、函數類輸入之判定、盤點 | 三、輸入檢測(R-GC-ARG-01～R-GC-ARG-07) |
| `rulebook_arg_table.md` | 輸入檢測之宣告表(各鍵之種類、必給、預設)、回呼之回傳值與讀回之資料檔;`find.mode` 之繼承、png 檔頭、取景之次序、輸出檔之就位、`dirPng` 與 `shots` 分開、資料檔、裁切 | 〈宣告表〉、R-GC-FIND-01、R-GC-PNG-01、R-GC-CAP-01、R-GC-OUT-01、R-GC-OUT-02、R-GC-DATA-01、R-GC-CROP-01 |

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

- **R-GC-CHECK-01 檢核碼**:issues(不擋出圖)`BOX_TOO_CLOSE`、`LABEL_OVERLAP`、`LEAD_THROUGH_LABEL`、`LEAD_CROSS`、`LEAD_COVERS_TEXT`、`LINE_OUT_OF_BAND`、`NO_PATH`、`TIER_OVERFLOW`、`CANVAS_TOO_WIDE`;notes `LEAD_THROUGH_BOX`、`TIER_NEAR`、`OVERRIDE_UNUSED`(左右側不適用之覆寫,R-GC-OVR-01)、`FONT_FALLBACK`(render 加).`msg` 保留原型之中文句,`regions` 為功能區索引.同一功能區之 `NO_PATH` 至多一則:上下方皆到不了者於決定側別時回報(`noWay`),排層時不再報、亦不因它改變同層之排法.`decisions` 各鍵須為 R-GC-ARG 宣告表所收之覆寫值:照抄回設定檔不得產生警告,故無路可走者(沒有選定之起點)不列 `anchor`.盤點:`git grep -n "item('" src/layout.mjs`、`git grep -n "code: '" src`.測試:`unit-layout` 之 `R-GC-CHECK-01` 6 案.
- **R-GC-OVR-01 三層覆寫**:功能區 > 各圖 > 全域 > 預設;功能區鍵 `side`、`ax`、`anchor`、`tier`、`x`、`dx`、`join`.**給了而有效之覆寫不得靜默無作用**:左右側之 `ax`、`anchor`、`x`、`dx` 生效(`anchor` 優先於 `ax`,`x` 優先於 `dx`;起點在底緣者水平線低 24、其餘高 24;引線穿入自身之框逾 3 像素〔框線寬度以內者不計〕者列 `NO_PATH`);左右側只有 1 層且接點固定於靠截圖之端,`tier` ≥1 與指定另一端之 `join` 列注意 `OVERRIDE_UNUSED`(給定值與實際結果相同者不列).`layout.join` 為全域預設,於左右側不列注意.測試:`unit-layout` `R-GC-OVR-01` 6 案、`unit-conf` 覆寫列.
- **R-GC-ORDER-01 與輸入順序無關(原則 2)**:regions 經固定種子之隨機排列後,依 label 對應之 decisions、issues、notes、w、h 相同.測試:`unit-layout` `R-GC-ORDER-01`(4 組 × 4 種子);2026-11-12 另以 9 組 × 8 種子探測 72/72 相同.同成本之決勝若日後出現依輸入順序者,屬缺陷.
- **效能(L4 不適用,無 SLA)**:每圖功能區建議 ≤10;Node 端合成案 n=6/8/10/12/14/16 實測 151/997/158/112/172/191 ms(2026-11-12,不隨 n 單調);n≥12 之合成案有排不下之問題.窮舉上限 6、換向上限 3 為現行設計.

## 二、頁面內函式(R-GC-PAGE、R-GC-MEASURE)

- **R-GC-PAGE-01 自足**:經 `page.evaluate` 序列化執行之函式只能用參數與頁面全域,不得引用模組層識別字;每個模組只放該函式之 default export;不用展開、`??`、`?.`、`async`(免 rollup 轉譯注入輔助函式而於頁面內 ReferenceError).站點全集:`measureInPage`、`measureTextInPage`、`cropInPage`、`decodeInPage`、`waitFontsInPage`、`waitFramesInPage`.盤點:`git grep -n "page.evaluate(" src`(呼叫點只能傳上列 6 者或使用端之 `find.fn`);`ls src/*InPage.mjs` 須與 `unit-pkg` 之清單相同.測試:`unit-pkg` `R-GC-PAGE-01`(靜態,含站點全集之比對)、`unit-measureInPage`(src 經 page.evaluate)、`unit-dist`(dist 經全流程).
- **R-GC-MEASURE-01 量框**:`sel`、`at`＋`minW`/`minH`、`rect`(由 `find.fn` 於 Node 端先求)、`union`;`mode` `fit`(可見內容之聯集:文字、img／svg／canvas／輸入元件、字型圖示、小於容器一半之底色／漸層底／邊框／陰影元素;不足 4 像素之分隔線不計;扣除元素與量測根之間會裁切它之祖先所遮去者)/`box`;`pad`(只用最外層者);夾於視窗內距邊 3;寬或高 <8 為量不到.裁切:`overflow` 任一軸非 `visible` 者以其內距框逐軸裁切,`contain` 含 `paint`(含 `content`、`strict`)與 `content-visibility: auto` 者裁切兩軸;兩者不適用者(行內元素、`display: contents`、表格之列)不裁切;裁切之框依元素之縮放換算,比例為外框寬高除以版面寬高:HTML 元素取 `offsetWidth`、`offsetHeight`;外層 `<svg>` 沒有此二者,由計算樣式之 `width`、`height` 依 `box-sizing` 加內距與邊框得出(`sizeOfSvg`);其他沒有此二者之元素(`<math>`)以比例 1 計.絕對、固定定位者只受其包含塊以上之祖先裁切(固定定位之包含塊為有 `transform`、`filter`、`perspective`、`contain` 等者).已知限制:`clip-path`、`mask`、`clip` 與捲動容器外之 `overflow-clip-margin` 不計.各元素之裁切資訊只算一次(深層巢狀時不隨層數平方增加).測試:`unit-measureInPage` 23 案、`api` `find.fn 為函數並以 arg 傳參`.
- **R-GC-MEASURE-02 union 收嚴**:任一成員量不到即整區量不到(原型為靜默略過;原則 3).成員未給 `mode` 者沿用所屬聯集之 `mode`(R-GC-FIND-01).測試:`unit-measureInPage`、`api` `R-GC-MEASURE-02`.
- **R-GC-MEASURE-03 字寬**:`ceil(measureText)`,字型字串由 `src/fontCss.mjs` 組成(單一擁有者;量字寬與 svg 之 `font-family` 共用,使量得之寬即繪製之寬):一般名稱加雙引號(含逗號者亦為單一名稱),通用關鍵字(`monospace` 等 13 個,不分大小寫)不加,其後接 `微軟正黑體, sans-serif`.盤點:`git grep -n "fontCss(" src`(定義 1、呼叫 2)、`git grep -n "微軟正黑體" src`(只在 `fontCss.mjs`);`fontOk` 以「指定字型＋泛用字型」對「只用泛用字型」三組比較判定(`document.fonts.check` 對系統字型恆回 true,不用).測試:`unit-measureInPage`、`unit-helpers`、`api-output` 之 `R-GC-MEASURE-03`.

## 四、穩定等待與觀察回調(R-GC-SETTLE、R-GC-TRACE;dspec〈計時器相關函數之觀察回調與測試〉)

- **R-GC-SETTLE-01**(`src/waitSettle.mjs`):`document.fonts.ready` → 雙 rAF → 截圖;`settle:'stable'` 時再「雙 rAF → 截圖 → 與前一張逐位元組比對」直到相同;`'fonts'` 時不比對.`settleMs` 為整段上限(真實計時器),逾時 reject `E_SETTLE`(不出圖,原則 1);兩道防線各管一事:①每個頁面操作與上限之計時器競速(操作卡住永不完成時,於上限即 reject);②每步開始前比對時刻(操作皆立即完成而不讓出給計時器時,仍於上限停止).逾時後仍在進行之頁面操作之 rejection 已吸收.截圖之回傳須為二進位,否則 `E_BROWSER`(不回顯值).取景之截圖即最後一張.應用層之就緒(資料載完、地圖靜止)由使用端寫在 `open` 內.
- **R-GC-TRACE-01**:`opt.onTrace` 經 wsemi `getTrace`(單一擁有者);事件 `view-open`、`settle-fonts`、`settle-sample { view, k, same }`、`settled { view, k }`、`settle-timeout { view, k }`、`shot`、`measured { view, region }`、`captured`、`layout { view, nIssue, nNote }`、`rendered`;皆帶 `view`(圖名);凍結、同步、拋錯與 rejection 忽略、未傳時不組事件.盤點:`git grep -n "trace('" src`.
- 測試(以事件與入口之完成同步,無固定等待):`api` `R-GC-SETTLE-01` 2 案(持續動畫之頁,測試於觀察到第一個 `same:false` 事件後才停止動畫——停止時點由事件決定,不以「動 N 影格自停」,因後者依賴「動畫比 Node 端往返久」之時間假設;斷言其後才 settled、截圖為最終態;持續動畫加 `settleMs:300` → `E_SETTLE` 與 `settle-timeout`;`settle:'fonts'` 不比對;不表達規格之上限一律給 120000 只防懸置)、`R-GC-TRACE-01`(五種回調結果相同、`this` 為 undefined);`unit-waitSettle` 6 案(可控之頁面替身:截圖以 wsemi `isu8arr` 判定,另一執行環境之 `Uint8Array` 照收;A、B、B 之比對語意;fonts;防線①操作永不完成 → E_SETTLE 且其後之 rejection 不成為未處理;防線②操作立即完成 → E_SETTLE;非二進位之截圖與操作拋錯 → E_BROWSER).變異證據(2026-11-12):固定等待 800ms、不比對截圖、上限失效、回調不隔離、只移除防線①、只移除防線②、不驗截圖之二進位 皆轉紅(防線②之變異使測試行程陷入無限之微任務迴圈而以 134 結束,亦屬未通過).首版曾有之「逾時旗標」與競速重疊(只移除競速者存活、只移除旗標者為等價變異),外審後移除旗標、改為時刻比對之防線②.非缺陷之時序變異(取景於 open 後延遲 1.5 秒):舊之「動 60 影格自停」設計 0/3、現行設計 3/3.負載試驗:本輪未做(派工未列).

## 五、入口、失敗通道與信任邊界

- **R-GC-API-01**:只 `export default WGuidechart`;靜態 `defaultStyle`、`defaultLayout` 為深凍結之複本;不提供 `runCli`(行程層之政策歸使用端,〈wsemi收錄原則〉§二).測試:`unit-pkg` `R-GC-API-01`、`unit-dist`.
- **R-GC-ERR-01**:一律 reject 帶 `code` 之 Error(`E_ARG`、`E_VIEW_NOT_FOUND`、`E_BROWSER`、`E_OPEN`、`E_SETTLE`、`E_BOX_NOT_FOUND`、`E_NOT_CAPTURED`、`E_STALE`、`E_DATA`、`E_CROP`、`E_FS`);訊息為固定英文詞彙只帶路徑索引;外來錯誤(使用端回呼、瀏覽器)經 wsemi `maskDiagErr`(秘密來源為空,只依內建樣式遮網址帳密)後掛 `cause`;錯誤物件由 `src/mkErr.mjs` 以 wsemi `genErr` 建立(`code` 可列舉、`cause` 不可列舉);wsemi 檔案函數之失敗結果經 `fsErrOf`(`src/stageFiles.mjs`)取得 Error 後才拋出或掛為 `cause`,不得拋出字串(盤點:`git grep -n "r.error\|rj.error" src`,拋出者 3 處);已啟動之瀏覽器於成功與失敗皆恰關閉一次(以首次讀得之 `close` 呼叫);`opt.funLog` 之同步拋錯與回傳之 rejection 皆吸收.盤點:`git grep -n "mkErr('" src`.測試:`api` `R-GC-ERR-01`、各 reject 案之關閉次數、`unit-helpers` `R-GC-ERR-01`.
- **R-GC-FLOW-01～04**:流程(檢測 → names〔空陣列即 resolve `[]`,其後各步皆不做,R-GC-ARG-06〕→ 只繪製時先驗資料 → 建資料夾 → launchBrowser → 取景 → 繪製 → 關閉);輸出 5 檔;png 寬＝截圖寬＋2×ext;`funLog` 收 `capture`、`render`、`warn`,預設不寫 console(〈診斷輸出與遮罩〉D2);交給 `funLog` 之內容為複本,接收端改動它不影響回傳值與寫出之檔.測試:`api` `R-GC-FLOW-01～04`、`api-output` `R-GC-FLOW-04` 2 案(內容為複本;資料檔、`layout.json` 與 `funLog` 之內容逐欄相符).
- **R-GC-TRUST-01 信任邊界**:conf 為程式碼;`launchBrowser`、`openPage`、`open`、`afterCapture` 於 Node 以使用端權限執行;`find.fn` 經 `page.evaluate(fn, arg)` 於被截圖之頁面內執行;套件內無 `new Function`、`eval`,不從資料檔或網路取得會被執行之內容.盤點:`git grep -n "new Function\|eval(" src`(須 0).測試:`unit-pkg` `R-GC-PKG-01`.README 〈信任邊界〉.
- **R-GC-SVG-01**:標籤以 wsemi `htmlEncode`;顏色與字型先過白名單、寫入時再 `htmlEncode`;數值為檢測後之 number.字型字串由 `fontCss` 組成(R-GC-MEASURE-03).陰影濾鏡之範圍為整張畫布(`filterUnits="userSpaceOnUse"`):陰影之邊界(位移 ±2.5×`blur`)已由 `layout` 計入畫布尺寸,算式只在該處,故陰影於畫布內不被截斷.濾鏡之次序為先位移(`feOffset`)再模糊(`feGaussianBlur`):每一步之結果皆被裁在濾鏡範圍內,先模糊者其暈開而落在畫布外之部分已被裁去,位移後該截邊移入畫布.測試:`unit-layout`、`api`、`api-output`(低矮圖與大 `blur` 之像素;位移大於留白之四向,相鄰像素之差不超過高斯斜率之 2 倍)之 `R-GC-SVG-01`.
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

gf1985(2026-12-31):逐條之改前、改後與使用端須改之處見 README〈Breaking changes〉之「晚於 1.0.60 之版本」.

第 1805 項(2026-12-30):逐條之改前、改後與使用端須改之處見 README〈Breaking changes〉之「晚於 1.0.59 之版本」.

第 844 項(2026-12-03,配合 wsemi 1.9.96):函數判定改以 `typeof` 為底(R-GC-ARG-07),只有兩類偽造標籤之函數／物件處置改變,見 R-GC-ARG-07 與 README〈Breaking changes〉;依賴 `wsemi ^1.9.96`.

遷移輪(排程第 442 項,2026-11-13):對外 API 與 `src` 邏輯不變;測試、README、JSDoc 範例之啟動改經 w-playwright,dev 依賴由 `playwright` 改為 `w-playwright`(R-GC-PW-01).
