# 狀態

本檔為已開發功能之現況(各功能做到哪裡、對應之規則帳本條目與測試檔、已知缺口與待辦、最近一次驗證或發布之版本);藍圖見 `sgud/rule/rulebook.md`.接續工作先讀本檔;只記現況,過程寫入經驗.

- 版本:發布由主控之流程遞增.本檔更新時 `package.json` 為 1.0.60(依賴 `wsemi ^1.9.132`),gf1985 之改動晚於 1.0.60.
- **gf1985(2026-12-31:外部審查六條、每日盤查之改用 wsemi 既有函數)**:陰影先位移再模糊;外層 `<svg>` 之裁切框計入縮放;無路可走者之 `decisions` 不列 `anchor`;暫存檔與備份檔不清除他人之同名檔;輸出夾之 Windows 名稱於寫入前拒絕;另一執行環境之 Date 可作 `find.arg`.行為改變見 README〈Breaking changes〉之「晚於 1.0.60 之版本」.
  驗證:`npm test` 全部 12 檔 374 passing、0 failing(wsemi 1.9.132、Windows 11、headless shell);新舊 `parseConf` 逐值比對(數字鍵 800 組、陣列 196 組、圖名 22546 個)0 不同;機械變異 257 項中 249 項轉紅(11 項於補案後),其餘 8 項為等價.
- 歷輪紀錄見 `state_rounds_202612.md`.

## 功能現況

| 功能 | 狀態 | 帳本條目 | 測試檔 |
|---|---|---|---|
| 排版(Node 端純函式,規則 1～11、檢核碼、覆寫、與順序無關) | 完成;左右側之 `ax`、`anchor`、`x`、`dx` 生效,`tier`、`join` 不適用時列 `OVERRIDE_UNUSED`(晚於 1.0.59);`LEAD_COVERS_TEXT` 未能構造觸發 | R-GC-LAYOUT-00～11、R-GC-CHECK-01、R-GC-OVR-01、R-GC-ORDER-01 | `unit-layout`;新舊對拍 `test/tools/cmpLayout.mjs` |
| 量框(sel、at、fn＋arg、union 收嚴與 `mode` 沿用、fit／box、裁切容器、pad)與字寬、字型存在判定 | 完成 | R-GC-PAGE-01、R-GC-MEASURE-01～03、R-GC-FIND-01 | `unit-measureInPage`、`unit-conf`、`unit-helpers`、`api-WGuidechart`、`api-output` |
| 輸入檢測(宣告表含回呼之回傳值與資料檔、K3 與其例外〔`conf.dirPng`、`opt.names`、`opt` 本身〕、K4、debug 警告、V9、V11、V17;不呼叫使用端之方法;O1 經 wsemi `isPlainObj`;函數類經 `isUsableFun`;讀鍵經 wsemi `getOptReader`;陣列只認自有元素;路徑經 wsemi `chkPath`;顏色經 `isColorName`) | 完成;函數類排除 generator、async generator 與讀取即拋錯之函數;`opt.capture` 維持 K3(無效 → 只繪製);宣告表仍暫行手寫(wsemi 之宣告表式整批解析未實作) | R-GC-ARG-01～07、R-GC-OUT-02 | `unit-conf`、`unit-capture`、`unit-helpers`、`api-WGuidechart`、`api-output` |
| 取景(注入之瀏覽器、停放滑鼠、條件式穩定等待之兩道防線、onTrace) | 完成 | R-GC-CAP-01、R-GC-PNG-01、R-GC-SETTLE-01、R-GC-TRACE-01 | `unit-waitSettle`、`unit-capture`、`api-WGuidechart` |
| 繪製(資料檔驗證〔N2 轉換、截圖可解碼、截圖指紋〕、E_STALE、canvas 裁切、svg 跳脫、png、layout.json、FONT_FALLBACK)與輸出檔就位 | 完成 | R-GC-DATA-01、R-GC-CROP-01、R-GC-SVG-01、R-GC-RENDER-01、R-GC-OUT-01 | `unit-stageFiles`、`unit-helpers`、`api-WGuidechart`、`api-output`、`unit-measureInPage` |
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
- 頁面替身(非 Playwright)之回傳若為存取器等,只在 `find.fn` 之回傳、瀏覽器之 `newPage`／`close`、頁面之 3 個方法與 `viewportSize()` 之回傳處理讀取拋錯;`browser.newPage` 與頁面方法於檢查後重新取用;繪製頁之方法(`setContent` 等)與 `mouse.move`、`context` 不經 `isUsableFun`.
- `fit` 不計 `clip-path`、`mask`、`clip` 所遮去之部分.
- 外層 `<svg>` 之裁切框以內距框計,Chromium 實際裁在內容框;只在 `<svg>` 本身不可見而其內容可見、又有內距時,量得之框大於看得見處(至多為內距之寬).
- `<math>` 為裁切容器且經 `transform` 縮放者,裁切框不計縮放(`<math>` 沒有 `offsetWidth`;縮小一半者量得 100×60,實際為 50×30).
- 圖之間為兩階段(先全部取景再逐圖繪製):取景階段失敗時,同次已取景之他圖亦不更新.
- 輸出檔之位置為符號連結者以 `E_FS` 拒寫(原子改名會取代連結本身).

## 待辦

- R-GC-ARG-05:wsemi 之宣告表式整批解析(dspec §7「opt 解析」,回 `{ err, o }`)上線後,`src/parseConf.mjs` 之手寫宣告表改用之(主控裁定 D-3);讀鍵已改經 `getOptReader`(第 795 項).
- 已回饋、待 wsemi 處理(`sgud/feedback/feedback.md`):`getOptReader` 之寬鬆讀取之警告出口與本套件 funLog 簽章衝突、用於 conf 時會讀未宣告之 `debug`／`funLog`、`rd.strict` 之訊息固定以 `opt.` 為前綴(conf 之鍵須捕捉重發).
- 已知取捨:`opt.capture` 誤傳 `'true'` 等無效值時改為只繪製(以既有截圖產圖;無截圖或 `find` 已變時 `E_NOT_CAPTURED`／`E_STALE`),不拒——判準為「無效時改用預設是否擴大寫入或執行範圍」(R-GC-ARG-06).`opt.names` 三態:未給(`undefined`、`null`)＝全部圖、`[]`＝零張圖(resolve `[]`,不起瀏覽器、不開頁、不寫檔;2026-12-02 主控裁定續輪之二)、無效＝拒.
- `sgud/rule/rulebook.md` 已逾 50KB,須依類型拆檔(拆前確認註解與他處之引用).〔2026-12-30 已依類型分冊,見該檔之〈分冊索引〉〕
- 未做:標準圖(pixel baseline;本輪決定不採,`test/pics` 未建)、負載試驗(派工未列).
