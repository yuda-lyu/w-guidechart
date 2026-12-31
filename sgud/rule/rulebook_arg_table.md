# 規則帳本:輸入檢測之宣告表,取景與輸出之次序

本檔為 `rulebook.md` 之分冊(2026-12-30 起,只搬移),總說明與索引見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依索引找到所在之檔.

以下各條原在 〈三、輸入檢測〉 之下.

### 宣告表

種類代號依 dspec §3;「必給」無效 → reject `E_ARG`;「選填」無效 → 預設(K3).表內之 F1 皆依 R-GC-ARG-07(generator、async generator 與讀取即拋錯之函數無效).

| 路徑 | 種類 | 必給 | 預設 | 備註 |
|---|---|---|---|---|
| `conf` | O1(原型為 Object 或 null,含他 realm 之原生 Object 原型;wsemi `isPlainObj`,不讀 `Symbol.toStringTag`;表內各 O1 同此) | 是 | — | |
| `conf.dirWork` | S4 路徑(wsemi `chkPath`:非空字串、不含 NUL 與孤立代理字元,於 Windows 各段不得以點或空白結尾、不得為保留裝置名;另 ≤4096) | 是 | — | `path.resolve`(cwd 相對);無效訊息依 `chkPath`(R-GC-ARG-06) |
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
| `views[i].name` | S4 安全檔名 `^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$`,不以 `.` 或 `.layout` 結尾,非 Windows 保留名(含帶副檔名者;wsemi `isFileName`),全部 views 唯一(不分大小寫) | 是 | — | |
| `views[i].open` | F1 | 是 | — | |
| `views[i].regions` | A2(可空) | 是 | — | |
| `views[i].crop` | `[x1,y1,x2,y2]` 整數 0～100000,x1<x2、y1<y2 | 否 | 全畫面 | 超出截圖或功能區落在裁切外 → `E_CROP`(繪製時) |
| `regions[j]` | O1 | 是 | — | |
| `regions[j].label` | S1,只含 U+0020～U+007E、U+00A0～U+D7FF、U+E000～U+FFFD 與成對之代理字元(C0／C1 控制字元、U+FFFE／U+FFFF、孤立代理字元皆拒) | 是 | — | 寫入 svg 須為 XML 1.0 容許之字元(原則 3) |
| `regions[j].find` | O1;`sel`、`at`、`fn`、`union` 恰給其一;union 深度 ≤8、不得自我參照 | 是 | — | |
| `find.sel` | S1 | 擇一 | — | |
| `find.at` | `[x, y]` N2 0～100000 | 擇一 | — | |
| `find.fn` | F1 | 擇一 | — | 原型之字串函式本體不收 |
| `find.arg` | 可傳入頁面之值:原始值(含 NaN、±Infinity、-0、BigInt)、真陣列、一般物件、Date(以內部槽判定,wsemi `isDate`;三者皆含他 realm 者);只讀自有之資料屬性,深度 ≤32、陣列長 ≤100000;存取器、循環參照、函數、Symbol、其他物件皆無效 | 否 | undefined | 取快照傳入頁面(檢測之值即使用之值);核對鍵帶型別標記(NaN 與 null、1n 與 2n、-0 與 0 皆不同) |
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
| `data/<名稱>.json` | 一般物件(O1,wsemi `isPlainObj`;`size`、`regions[k]`、`box` 亦同);`size.width`、`size.height` 為整數 1～100000(N2,數字字串轉換);`regions` 為真陣列,每列 `findKey` 為字串、`box` 四值為 N2(轉換後使用);`shotHash` 為字串或沒有此欄 | `E_DATA`(非 JSON 亦同);不存在為 `E_NOT_CAPTURED`,存在而讀不到為 `E_FS`(wsemi `fsReadJson` 之 `state`) |
| `shots/<名稱>.png` | 可完整解碼之 PNG(於繪製頁以 `img.decode()` 驗),寬高等於 `size`,內容之指紋等於 `shotHash`(沒有此欄之舊資料檔不比) | `E_DATA` |

- **R-GC-FIND-01 `find.mode` 之繼承**(排程第 1805 項):聯集之成員未給(或無效)之 `mode` 沿用其所屬聯集生效之 `mode`,逐層而下;自己給者用自己之值.聯集至多 8 層(最外層為第 1 層),逾者 `E_ARG` 並指到該層.`pad` 之預設與核對鍵 `findKey` 皆依生效之 `mode`;最外層未給者之結果與 `findKey` 與改前逐字相同(既有資料檔不因此過期).測試:`unit-conf` `R-GC-FIND-01` 2 案、`api-output` `R-GC-MEASURE-02`.
- **R-GC-PNG-01 png 檔頭之讀取**(`src/pngSize.mjs`):以 `DataView(buffer, byteOffset, byteLength)` 讀,不複製;`byteOffset` 不為 0 之區段與 Buffer 結果相同,不讀區段以外之位元組.盤點:`git grep -n "\.buffer" src`(只此 1 處).測試:`unit-helpers` `R-GC-PNG-01` 3 案、`unit-capture`〈截圖為較大緩衝區之區段〉.
- **R-GC-CAP-01 取景之次序**:開頁 → `open` → 停放滑鼠 → 穩定等待 → 量框 → `afterCapture` → 寫暫存檔;任一步失敗皆關閉該頁之 context.測試:`unit-capture` `R-GC-CAP-01`.
- **R-GC-OUT-01 輸出檔之就位**(`src/stageFiles.mjs` 為寫檔之單一擁有者;排程第 1805 項):一張圖之 5 檔(取景時含截圖與資料檔)先寫為目標同夾之暫存檔(`.<檔名>.<pid>.<亂數>.tmp`),該圖全部步驟成功後才依序改名就位;任一檔就位失敗即還原已就位者;結束時不留暫存檔.還原時目標被占用而還原不了者,保留舊檔之複本(`.bak`),不刪除使用者之舊檔.取景之兩檔先就位資料檔、再就位截圖;其間中斷者由 `shotHash` 辨出(`E_DATA`,須重新取景),不靜默產出錯圖.暫存檔放目標同夾而不集中於一處:`dirPng` 可在他磁碟區,跨磁碟區之改名不是原子取代.圖之間為兩階段(先全部取景再逐圖繪製),故取景階段失敗者各圖皆不更新.盤點:`git grep -n -e writeFileSync -e copyFileSync -e fsRenameFileSafe src`(只在 `stageFiles.mjs`).暫存檔與備份檔皆以排他方式建立,名稱已有同名之檔者以 `EEXIST` 失敗:該檔為他人所有,不覆寫亦不清除;寫到一半而失敗者之檔為本次所建,照樣清除.測試:`unit-stageFiles` 10 案、`api-output` `R-GC-OUT-01` 5 案.
- **R-GC-OUT-02 `dirPng` 與 `shots` 夾分開**:兩夾之 png 同名,重疊則成品圖取代截圖;以 wsemi `fsIsPathOverlap` 依實際位置判(大小寫、目錄連結),同一位置或互為上下層即 reject `E_ARG`,先於任何寫檔與啟動;位置無法判定(如父層無權讀取、經指向不存在位置之目錄連結)為 `E_FS`,亦先於任何寫檔與啟動.`svg`、`data` 夾之檔名不與 png 相撞,不拒.測試:`api-output` `R-GC-ARG-06` 2 案、`R-GC-OUT-02` 2 案.

- **R-GC-DATA-01 讀回之資料檔亦為輸入**:依上表驗 schema 與截圖 → 否則 `E_DATA`;截圖路徑由名稱推得,不取資料檔之 `shot` 欄;截圖之指紋(`src/shotHashOf.mjs`,`sha256:<十六進位>`)與資料檔所記不符 → `E_DATA` 並指出須重新取景(沒有此欄之舊資料檔只比尺寸);find 之核對鍵(正規化後之 find,`fn` 以 `Function.prototype.toString` 之原始碼、`arg` 以帶型別標記之快照鍵,只比較不執行;物件之鍵之次序亦算在內,因 `fn` 可依次序而異)不符 → `E_STALE`;未取景 → `E_NOT_CAPTURED`.只繪製時於起瀏覽器前先驗(解碼之驗於繪製頁).測試:`api` `R-GC-DATA-01` 4 案(改 find／未取景、schema 與 shot 欄、數字字串之資料、破損之截圖)、`api-output` `R-GC-DATA-01` 4 案(兩檔就位之間中斷之兩種次序、資料檔之各欄逐一無效、舊資料檔、圖名與內建鍵同名)、`unit-helpers` `R-GC-DATA-01` 1 案(不存在、讀不到、非 JSON 之分類與檔首 BOM).以外部字串(圖名、標籤)查對照者一律用 `Map` 或自有鍵:`pre`、`staged`、`widths`、`wMap`、`readers` 皆為 `Map`,`find.arg` 之快照以 wsemi `setOwnKey` 寫入.
- **R-GC-CROP-01**:裁切於繪製頁內以 canvas `drawImage` 完成(移除 sharp);超出截圖或功能區(夾後寬或高 <8)落在裁切外 → `E_CROP`.測試:`api` `R-GC-CROP-01`、`unit-measureInPage` `R-GC-RENDER-02`(與同區截圖之像素逐位元組相同).
