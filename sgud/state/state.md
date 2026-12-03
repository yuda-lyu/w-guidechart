# 狀態

本檔為已開發功能之現況(各功能做到哪裡、對應之規則帳本條目與測試檔、已知缺口與待辦、最近一次驗證或發布之版本);藍圖見 `sgud/rule/rulebook.md`.接續工作先讀本檔;只記現況,過程寫入經驗.

- 版本:發布由主控之流程遞增(本檔更新時 `package.json` 為 1.0.39,依賴 `wsemi ^1.9.96`,已為最新).最近驗證:2026-12-03(排程第 844 項,配合 wsemi 1.9.96 之 `isfun` 改 `typeof`:函數類輸入改經 `src/isUsableFun.mjs`,R-GC-ARG-07),全部 9 檔 290 passing、0 failing、0 pending,連跑 3 次;另於 `npm pack` 解開之目錄跑 1 次 290 passing(Windows 11、Node 24、headless shell);dist 已重建(含新判定),乾淨目錄安裝之匯出與行為已驗;外審 sol 11 條已逐條處置.前次 2026-12-02(排程第 795 項含主控裁定續輪:讀鍵改經 wsemi `getOptReader`;K3 之例外為 `conf.dirPng`、`opt.names` 與含之之 `opt` 本身;路徑改以 wsemi `chkPath` 為底;`capture`／`render` 改用 `isPlainObj`),全部 9 檔(`npm test`,即 `mocha --parallel "test/*.test.mjs"`)275 passing、0 failing、0 pending(Windows 11、Node 24、headless shell);前次 2026-12-01 為 245,新增 30 案(`unit-conf` 26、`api-WGuidechart` 1、新檔 `unit-capture` 3);`opt.names: []` 改為零張圖(續輪之二).外審(terra)19 條(2026-11-12)已逐條處置;第 795 項未派外審.

## 功能現況

| 功能 | 狀態 | 帳本條目 | 測試檔 |
|---|---|---|---|
| 排版(Node 端純函式,規則 1～11、檢核碼、覆寫、與順序無關) | 完成;與原型 L3 等價 439/439 標籤、82/82 案(`LEAD_COVERS_TEXT` 未能構造觸發) | R-GC-LAYOUT-00～11、R-GC-CHECK-01、R-GC-OVR-01、R-GC-ORDER-01 | `unit-layout` |
| 量框(sel、at、fn＋arg、union 收嚴、fit／box、pad)與字寬、字型存在判定 | 完成 | R-GC-PAGE-01、R-GC-MEASURE-01～03 | `unit-measureInPage`、`api-WGuidechart` |
| 輸入檢測(宣告表含回呼之回傳值與資料檔、K3 與其例外〔`conf.dirPng`、`opt.names`、`opt` 本身〕、K4、debug 警告、V9、V11、V17;不呼叫使用端之方法;O1 經 wsemi `isPlainObj`;函數類經 `isUsableFun`;讀鍵經 wsemi `getOptReader`;路徑經 wsemi `chkPath`) | 完成:函數類(7 個函數鍵與瀏覽器、頁面之 5 個方法)排除 async generator 與讀取即拋錯之函數(第 844 項);讀鍵經 `getOptReader`(只讀自有屬性、每鍵一次,conf 與 opt 同法);K3 例外 3 處(`dirPng`、`opt.names`、`opt` 給了而非一般物件)給了而無效即拒;`opt.capture` 維持 K3(無效 → 只繪製);路徑判定與訊息為 `chkPath`(另 ≤4096);`capture`、`render` 之物件判定改 `isPlainObj`(2026-12-02,第 795 項與主控裁定);宣告表仍暫行手寫(wsemi 之宣告表式整批解析未實作) | R-GC-ARG-01～07 | `unit-conf`(212 案)、`unit-capture`(9 案)、`api-WGuidechart`(`opt.names` 空陣列之真瀏覽器案) |
| 取景(注入之瀏覽器、停放滑鼠、條件式穩定等待之兩道防線、onTrace) | 完成 | R-GC-SETTLE-01、R-GC-TRACE-01 | `unit-waitSettle`、`api-WGuidechart` |
| 繪製(資料檔驗證〔N2 轉換、截圖可解碼〕、E_STALE、canvas 裁切、svg 跳脫、png、layout.json、FONT_FALLBACK) | 完成 | R-GC-DATA-01、R-GC-CROP-01、R-GC-SVG-01、R-GC-RENDER-01 | `api-WGuidechart`、`unit-measureInPage` |
| 入口、失敗通道與遮罩、信任邊界 | 完成 | R-GC-API-01、R-GC-ERR-01、R-GC-FLOW-01～04、R-GC-TRUST-01 | `api-WGuidechart`、`unit-pkg` |
| 依賴與建置(dist 實跑與 src 相同) | 完成 | R-GC-PKG-01、R-GC-DIST-01 | `unit-pkg`、`unit-dist` |
| 瀏覽器啟動經 w-playwright(測試唯一啟動點、接線、R-PW-ONLY 掃描、README／JSDoc 之安裝與守門說明) | 完成(2026-11-13,排程第 442 項遷移輪);`src` 不啟動瀏覽器故邏輯未動;dev 依賴 `w-playwright ^1.0.1`,無 `playwright`／`playwright-core` | R-GC-PW-01 | `unit-pkg`、`api-wpwWiring`(及全部啟動瀏覽器之測試經 `test/tools/launch.mjs`) |

## 已知限制

- 字寬以繪製時之瀏覽器量測,輸出(字寬、png)隨使用端注入之瀏覽器版本與系統字型而變;字型不在時列 `FONT_FALLBACK`.
- 只在 Windows 11 實跑,未驗證非 Windows;`unit-measureInPage` 之「Arial 存在」一斷言只在 win32 執行.
- 本套件之測試只啟動 headless shell;真 Chrome、Edge、完整 Chromium 下之取景與繪製結果未實測(字寬隨瀏覽器而變,README 已註明).
- `docs/` 為發布流程(jsdoc)產物,現存內容仍含遷移前之範例(直接匯入 `playwright`),下次發布重產.
- 頁面之 `deviceScaleFactor` 須為 1;截圖帶 ICC 時 canvas 裁切會轉色(Chromium 之截圖實測不帶).
- `vis()` 只看元素本身之 opacity,祖先 `opacity:0` 之元素仍被算入(沿用原型;未見實害).
- 每圖功能區建議 ≤10;n≥12 之合成案有排不下之問題.
- 截圖之可解碼性以 Chromium 之 `img.decode()` 判定:只有檔頭而無影像資料者被拒;影像資料部分截斷而仍可解碼者之行為隨瀏覽器而定(未逐一實測).
- 頁面替身(非 Playwright)之回傳若為存取器等, 只在 `find.fn` 之回傳與瀏覽器物件之 `newPage`／`close` 處以單次讀取處理;其餘頁面方法視為 Playwright 之語意:取景頁之 3 個方法之 getter 拋錯時,原錯誤不帶 `code` 逸出且該頁之 context 不另關閉(瀏覽器仍關閉;與 R-GC-ERR-01 不符,既有);`browser.newPage` 與頁面方法於檢查後重新取用;繪製頁之方法(`setContent` 等)與 `mouse.move`、`context` 不經 `isUsableFun`;`browser.close` 以 `fClose.call` 呼叫(自有屬性 `call` 被改寫者呼叫失敗而被吞).
- 同步 generator 函數(`function*`)仍屬函數,呼叫不執行函式體(作 `open` 時靜默略過開頁步驟;是否比照 async generator 待裁示,R-GC-ARG-07).

## 待辦

- R-GC-ARG-05:wsemi 之宣告表式整批解析(dspec §7「opt 解析」,回 `{ err, o }`)上線後,`src/parseConf.mjs` 之手寫宣告表改用之(主控裁定 D-3);讀鍵已改經 `getOptReader`(第 795 項).
- 已回饋、待 wsemi 處理(`sgud/feedback/feedback.md`):`getOptReader` 之寬鬆讀取之警告出口與本套件 funLog 簽章衝突、用於 conf 時會讀未宣告之 `debug`／`funLog`、`rd.strict` 之訊息固定以 `opt.` 為前綴(conf 之鍵須捕捉重發).
- 已知取捨:`opt.capture` 誤傳 `'true'` 等無效值時改為只繪製(以既有截圖產圖;無截圖或 `find` 已變時 `E_NOT_CAPTURED`／`E_STALE`),不拒——判準為「無效時改用預設是否擴大寫入或執行範圍」(R-GC-ARG-06).`opt.names` 三態:未給(`undefined`、`null`)＝全部圖、`[]`＝零張圖(resolve `[]`,不起瀏覽器、不開頁、不寫檔;2026-12-02 主控裁定續輪之二)、無效＝拒.
- 未做:標準圖(pixel baseline;本輪決定不採,`test/pics` 未建)、負載試驗(派工未列).
