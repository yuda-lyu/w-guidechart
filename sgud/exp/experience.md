# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.過長時抽出舊者為`experience_<年月日>.md`,並於本檔註明何時抽出.

## 2026-11-12 首版實作(Gitea #133)

1. **排版移至 Node 之等價比對法**:原型之頁面內排版只在 `tw()` 用到瀏覽器(canvas 量字),故以「同一頁量得之字寬」傳入 Node 端之 `layout`,與原型逐案比 decisions、issues／notes 之訊息、w／h／ox／oy 與 svg 之框／引線／文字座標;69 案全同.改 `layout.mjs` 時應重跑此比對,不以單元測試之綠燈代替(單元測試之字寬為注入之確定值,不涵蓋真實字寬).
2. **`document.fonts.check` 不能判斷系統字型是否存在**(對不在 FontFaceSet 之字型恆回 true);改以 canvas 量同一字串比較「指定字型＋泛用字型」與「只用泛用字型」,三種泛用字型皆相同者視為不在.
3. **fit 量框對無子內容之元素(canvas、按鈕本身)量不到**:fit 只取根元素之子孫與文字,根本身不計;canvas 圖區、按鈕外框要用 `mode: 'box'`.示範頁之登出鈕即以 union 之成員 `mode: 'box'` 量.
4. **reject 前之 debug 警告要交 funLog**:檢測失敗時若不回傳已解析之 opt,警告會落到 console.warn;已由 `unit-conf` 之警告案抓到(先紅後綠).
5. **穩定等待之兩道防線須各有測試**:首版之「逾時旗標」與競速之 deadline 重疊(微任務之續行先於計時器之巨任務,旗標於步首永不為真,只移除旗標為等價變異;只移除競速則真頁面之測試仍綠),外審指出後改為:①競速(操作卡住時)②步首比對時刻(操作立即完成而不讓出時),並以可控之頁面替身(`unit-waitSettle`)各測一案,兩種變異皆轉紅.
6. **變異試驗之 mocha 須加 `--exit`**:植入「reject 路徑不關閉瀏覽器」或「逾時失效」之變異後,未關之瀏覽器使 mocha 行程不退出,spawnSync 等到其逾時(10 分);加 `--exit` 並於結束後以 tasklist 確認無殘留之 `chrome-headless-shell.exe`.
7. **穩定等待之測試不可讓動畫「動 N 影格自停」**:看似以影格計而非時間,實則 Node 端之往返(open 後至第一次截圖)若被擱置超過 N 影格,第一張截圖已是最終態,「settled 前至少 1 次 same:false」即不成立;以取景前延遲 1.5 秒之變異驗得舊設計 0/3.改由測試於觀察到第一個 `same:false` 事件後才停止動畫(3/3).
8. **檢測期間不得呼叫使用端之方法**:以 `JSON.stringify` 建 `find.arg` 之核對鍵會觸發其 `toJSON`(且 NaN 與 null、BigInt 等相撞);改以只讀自有資料屬性、帶型別標記之快照建鍵,並以快照傳入頁面.`String(fn)` 會呼叫使用端之 `toString`,改用 `Function.prototype.toString.call(fn)`.
9. **編輯工具會把字串參數內之 `\uXXXX`(非代理字元者)解碼為字面字元**:寫正規式之字元範圍時改以碼點比較(`codePointAt`),或以腳本產生跳脫;交付前以碼點掃描原始檔有無不可見字元.
10. **eslint `--ext .mjs`**:本套件之 eslint 8 對資料夾預設只掃 `.js`,lint 指令須帶 `--ext .mjs`(`npx eslint --ext .mjs src test toolg/gDistRollup.mjs`).

## 2026-11-13 遷移至 w-playwright(排程第 442 項)

1. **注入式套件之遷移只動測試與文件,`src` 與 `toolg` 不動**:`src` 不啟動瀏覽器、dist 不引用任何瀏覽器套件,故 `toolg/gDistRollup.mjs` 之 external／globals 維持 Node 內建;要改的是 dev 依賴(`npm uninstall playwright` 同時移除其帶入之 `playwright-core`,`npm i -D w-playwright` 再以精確 1.64.1 帶回)、測試之啟動點、README／JSDoc 之安裝與範例.npm 會順手把 `package-lock.json` 頂層之 `version` 同步為 `package.json` 之版本、並在 `package.json` 末尾補換行,屬正常.
2. **啟動點先收斂為一處再接線**:各測試檔原各自 `chromium.launch()`;收斂為 `test/tools/launch.mjs` 之 `launchTestBrowser` 後,接線只需驗這一處(替身斷言＋`unit-pkg` 之啟動點全集案防日後有人另開啟動點).`api-wpwWiring` 之第二案不用替身而以 `next()` 走真路徑,並用 README 範例形式之注入函數,使文件範例本身被跑過.
3. **把掃描規則寫成測試時,規則的正則與樣本會被自己的掃描命中**:掃描範圍含測試檔本身,故①樣本字串以程式組成(`String.fromCharCode(39)` 組單引號、模板字串內以 `${q}` 隔開 `from` 與 `playwright`);②啟動點正則以兩段字串 `join` 組成;③註解中不寫完整之啟動呼叫字樣.R-PW-ONLY 之匯入掃描含註解(JSDoc 範例一併改),啟動點全集則先去註解(JSDoc 內是使用端之寫法,不是啟動點),兩者範圍不同,不可共用同一份去註解之內容.
4. **變異驗證接線與掃描**:M1 讓唯一啟動點不經 w-playwright(回傳假瀏覽器)→ `api-wpwWiring` 第一案(替身呼叫 0≠1)與 `unit-pkg` 啟動點全集案轉紅;M2 在 `toolg/gDistRollup.mjs` 加 `playwright-core` 匯入 → `unit-pkg` R-PW-ONLY 案轉紅;兩者還原後以 `git diff -- toolg` 回驗 0 行差異.
5. **headless shell 與守門**:本套件測試只啟動 headless shell,錯誤密碼次數前後皆 0;`W_PLAYWRIGHT_LOGON_GUARD=1` 之環境下 headless shell 不讀取、不受影響(全套 240 案皆過).`setBrowserTypeForTest` 之替身只作用於同一行程,`mocha --parallel` 每檔一個工作行程,檔間互不干擾.

## 2026-12-01 O1 改用 wsemi isPlainObj(排程第 789 項)

1. **以 `Object.prototype.toString` 判物件者會讀 `Symbol.toStringTag`,即呼叫使用端定義之存取器**:自寫之 `isPlain` 先 `isobj` 再比原型,檢測 `find.arg` 時會呼叫其 `Symbol.toStringTag` getter 1 次,與 R-GC-ARG-02「檢測期間不呼叫使用端之方法」不符,而原有之 toJSON／getter 案未涵蓋此鍵(Symbol 鍵不在 `Object.keys` 內).改用只看原型之 `isPlainObj` 後為 0 次;新案以計數斷言.
2. **單一判定換用 wsemi 時,依站點全集設計測試並以逐站點變異證接線**:`isPlainObj` 有 9 處呼叫點,寫測試時逐點對照(`parseStyle` 之 shadow 站點須另給他 realm 之 `shadow`,只給 `style` 打不到);他 realm 之 `conf` 以 `vm.runInNewContext` 一次建整份(含 `env`、`views`、`regions`、`find`),一案即涵蓋 5 個站點.9 處逐一改回舊判定(腳本於鏡像根跑 `unit-conf`),9/9 皆有案轉紅.
3. **wsemi 升版之核對以封閉集比對最省**:以使用端用到之 11 個 wsemi 函數為起點展開相對 import,22 檔於 1.9.90 與 1.9.91 間逐字相同,即可判定升版對既有呼叫無影響;README〈Next release〉列之破壞性變更(寫入類函數、原子寫入、`getOptReader`)本套件皆未使用.

## 2026-12-02 讀鍵改經 wsemi getOptReader、dirPng 改為 K3 之例外(排程第 795 項)

1. **getOptReader 之寬鬆讀取 `rd()` 自帶警告出口,與本套件之 funLog 簽章衝突**:其警告以 `funLog(msg, { fn, reason, key })` 送出且每行程去重,本套件之 `opt.funLog` 為 `(label, info)`、警告每次呼叫各一則(R-GC-ARG-03).故只取 `status`、`read`、`strict`、`opt`,種類檢測、K4 轉換與警告留在本模組.以「conf 內各物件帶 `debug: true` 與 `funLog` 而不被呼叫」之案釘住(變異「opt1 另呼叫 `rd()`」轉紅).
2. **getOptReader 用在 conf 時會讀各物件之 `debug`(恰為 true 時再讀 `funLog`)**:二鍵對 conf 為未宣告之鍵,值不使用;以 Proxy 之 `getOwnPropertyDescriptor` 陷阱計數時,`debug` 亦計 1 次,斷言時只對宣告之鍵逐一比對.
3. **「只讀自有屬性」之鑑別資料用他 realm 之 Object.prototype**:`vm.createContext` 內汙染 `Object.prototype`,再以 `Object.create(該原型)` 建物件——仍為一般物件(O1 收他 realm 之原生 Object 原型)、繼承之鍵可觀察,不汙染本 realm,`mocha --parallel` 下亦安全.舊版 `o[k]` 讀到繼承之鍵,修前紅 5 案.
4. **讀取器須依物件快取**:每次讀鍵另建 getOptReader 時,共用之物件(同一 `style` 給 `conf.style` 與 `views[i].style`)之存取器被呼叫兩次且兩處取值可不同;以 `Map` 依物件快取後為 1 次(變異「不快取」轉紅 2 案).
5. **改用通用檢查後之舊閘門即刪**:opt 之 `isPlainObj` 閘門與 getOptReader 對非一般物件「各鍵為未給」之處置重疊,拿掉後結果全同,依變異判讀之規則刪除而不保留為備援.
6. **以頁面替身測取景之回傳判定,以下一步之固定訊息為正向證據**:替身之量框一律拋錯,通過判定者必為 `E_BROWSER measuring failed`,未通過者為 `E_BOX_NOT_FOUND`;不必建完整之繪製替身.`render.mjs` 之輸入為 `JSON.parse` 之結果,`isobj` 與 `isPlainObj` 逐節點相同(隨機 653845 節點),屬等價改動,無法以測試分辨.
7. **(同項,主控裁定續輪)K3 例外之判準為「無效時改用預設是否擴大寫入或執行範圍」**:`opt.names` 無效 → 全部圖(對未選取之圖開頁、執行其 `open`、覆寫輸出)為擴大,列例外;`opt.capture` 無效 → `false`(只繪製)為縮小,維持 K3,於 JSDoc、README、帳本註明取捨.`opt` 含例外之鍵時,依 V4 丙須同時拒非一般物件之 `opt`(`0`、空字串、`false` 亦是——舊制視為 `{}`);判斷「opt 本身無效」改讀 `rd.opt` 狀態(`invalid`／`unreadable`),不靠訊息字串(`rd.strict` 對 opt 本身與鍵之失敗皆為 `Error`,訊息不同但前綴固定為 `opt.`).
8. **`rd.strict` 用於 conf 類之鍵時,訊息須捕捉後以本套件之路徑重發**:其訊息固定 `invalid opt.<key>: …`;`strict` 包裝以 `seen` 記下檢測時之值,重發時依值取訊息(路徑之二分訊息隨值而異),讀取拋錯則 `seen` 為空、視同未給之訊息.以「訊息不帶給定之值」之兩個變異(`req` 與 `strict` 各一)釘住.
9. **路徑改以 `chkPath` 為底時,有效範圍須逐值對拍,不只看訊息案**:`chkPath` 無長度上限,本套件之 ≤4096 另留於 `pathMsg`;隨機 6000 組 `dirWork`／`dirPng`(含 4095／4096／4097 字元、NUL、非字串、包裝物件)新舊 `parseConf` 之有效與否、解析值逐筆相同(0 處不同),無效者訊息皆改為 `chkPath` 之二分(2883 筆);另以「kNames 不檢元素」之變異校準對拍工具(1106 處不同),證其看得見 `names` 之差異.
10. **(主控裁定續輪之二)「零張」類語意之測試以正向與反向兩面證明**:`opt.names: []` 改為零張圖後,只斷言「回傳 `[]`」不夠(舊碼亦可能回 `[]` 而已起瀏覽器、建資料夾、覆寫輸出)——須同時斷言 `launchBrowser`、`open`、`openPage`、`afterCapture`、`funLog`、`onTrace` 皆 0 次與資料夾未建(單元,以 spy 與「launchBrowser 拋錯」使舊碼走到即現形),並以真瀏覽器與真檔案系統斷言既有輸出之檔案樹(檔名、大小、修改時間)不變;檔案樹快照須以對照案證其看得見改寫(非空 `names` 確會重寫而快照改變).反向面:未給、`null`、非空 `names` 仍進入流程(以走到起瀏覽器為正向證據),防「提前回傳」之條件過寬(變異 Z5、Z8 即此)。提前回傳之位置亦須有案:建資料夾之前(Z2)、起瀏覽器之前(Z3)各以變異釘住.

## 2026-12-03 配合 wsemi 1.9.96 之 isfun 改 typeof(排程第 844 項)

1. **先比對「本套件實際用到之 wsemi 封閉集」再判影響面**:以 `src` 之 12 個 wsemi 匯入展開相對 import 得 38 檔,1.9.95 對 1.9.96 只有 `isfun.mjs` 不同,故影響面即「直接用 `isfun` 之站點＋封閉集內匯入 `isfun` 者(`getTrace`)」,不必逐函數猜.
2. **新判定以「舊版函數逐類對拍」確認**:把舊版 `isfun`(`npm pack wsemi@1.9.95`)與新 `isUsableFun` 對同一批約 40 類值逐一比;首版測試誤把「`getOwnPropertyDescriptor` 陷阱拋錯之函數 Proxy」列為無效(舊版其實接受),對拍即現形.外審另指出兩類差異(寫入類陷阱、可寫偽標籤)漏列於我寫的「只有兩類」——對拍清單要含「偽標籤之可寫／不可寫」與「寫入類陷阱」兩軸.
3. **要判「呼叫即執行函式體」不能用 `util.types`**:`isAsyncFunction`／`isGeneratorFunction` 對 bound 與 Proxy 包裝回 false;以原型比對則漏他 realm;`Object.prototype.toString` 之標籤對三者皆判對.
4. **`chkReadable(v, { fun: true })` 之讀取範圍同舊 lodash `isFunction`**(標籤、`has`、描述子),故撤銷與讀取陷阱拋錯之函數處置與升版前相同;不帶 `fun` 時 `has` 陷阱拋錯者會被放行(變異 M02).
5. **async generator 之「未被呼叫」不能以函式體內計數斷言**:函式體不執行,`n === 0` 恆成立(空斷言,外審指出);改以參數預設值計(呼叫時求值):`async function * (a, b, c, n = called.n++) {}`.

## 2026-12-30 四家外部審查之逐條處置(排程第 1805 項)

1. **成對之檔無法以改名做到原子,須有辨識其成對之欄**:兩檔各自原子改名,其間仍可中斷;暫存檔加改名只縮短窗口,真正擋下錯圖者為資料檔所記之截圖指紋.測試以「只換其中一檔」兩種次序直接造出中斷後之狀態,不靠於兩次改名之間強制終止.
2. **新增欄位後之新舊對拍,該欄須明確排除,否則逐圖皆「不同」而看不到真差異**:首次對拍把每張圖都列為資料檔不同,原因是新欄 `shotHash` 正規化為 `null` 仍留著鍵.對拍前先植入 1 個像素、1 個版面數值、少 1 檔三種差異,確認皆列得出,才採信「0 處不同」.
3. **陰影是否被截斷,看像素之逐列遞減,不看濾鏡之數字**:低矮之圖(功能區之框高度小)以比例給之濾鏡範圍會在畫布內切出斷階(74 之下一列即 0);斷言為「由框緣向外逐列不增且最末非零列之值小」.
4. **裁切祖先之判定以包含塊為準,不以 DOM 之父子**:絕對、固定定位之元素跳過其包含塊以下之裁切容器;固定定位之包含塊會因 `transform`、`filter`、`perspective`、`contain`、`will-change` 而改變.合成頁之測試物須小於容器一半,否則底色塊不算內容而量到別的東西(首版 3 案轉紅即此,為測試之輸入寫錯).
5. **「自動位置」與「給定值」共存之鍵,先問給定值對結果有無作用**:左右側之 `ax`、`anchor`、`x`、`dx` 原本通過檢測而無作用.可實作者實作,不適用者(`tier`、`join`)列注意碼;只在給定值與實際結果不同時才列,否則全圖套用同一預設者會滿是無意義之注意.
6. **參數之說明須由量測而來**:`layout.rayM` 之舊說明為「引線與其他框之最小距離(判斷可否通過)」,與實際不符.以 528 組對照(只改 `rayM`)得知它不改變側別、只影響單獨一個或靠近落點排列之標籤位置,才據以改寫說明與測試之期望值.
7. **逐項復原之紅測表**:每項修正各有「現行文字 → 復原後文字」一列,先檢查錨點唯一再逐項套用於複本並只跑相關測試檔;比整份換回修正前之 `src` 更能證明「這一項由哪一案釘住」.
8. **逐項復原全紅,機械變異仍有 28 項存活**:自己想得到之復原只涵蓋「有沒有做」;存活者集中在寫出之內容(資料檔與 `layout.json` 之欄位、縮排、陰影之各屬性)、多欄檢查之單獨一欄、預設值、層數上限與快取.寫測試時,對寫出之檔與交給回呼之內容逐欄比對整個物件,對多欄之檢查每欄各給一個無效值,對預設值直接斷言.

## 2026-12-31 外部審查與改用 wsemi 既有函數(gf1985)

1. **濾鏡之每一步都被裁在濾鏡範圍內,次序因此有別**:先模糊再位移者,其未位移時落在畫布外之暈開先被裁去,位移後截邊移入畫布;先位移再模糊則無.位移不大而四周留白足夠時兩種次序逐像素相同,故只看預設樣式驗不出來;要以位移大於留白之四向各驗一次,並以「相鄰像素之差不超過高斯斜率之 2 倍」判連續.
2. **外層 `<svg>` 沒有 `offsetWidth`,不報錯而使比例恆為 1**:`undefined > 0` 為 false 便走到後備值.要驗「縮小」之情形:放大者 `<svg>` 本身之外框即在聯集內,量得之框看不出差異.
3. **排他建立失敗(`EEXIST`)與寫到一半失敗,清理之方向相反**:前者該檔為他人所有,後者為本次所建.只測其一者,把兩種都清或都不清之寫法照樣全綠;兩處(暫存檔、備份檔)各須兩案.
4. **改用既有函數前以同一批輸入新舊逐值比對,輸入須含盤查報告沒列之形狀**:盤查報告以 17 種陣列比對 `rd.strictArr` 為 0 不同,本輪加上「`get` 陷阱改值或拋錯之 Proxy」即有 19 組不同,故保留自寫;`isCallbackFun` 對同步 generator 亦不同.比對前先以改前對改前跑一次(應為 0 不同)校準.
5. **比對腳本之隨機輸入改用窮舉**:自寫之線性同餘亂數於浮點數下很快落入短週期,湊不滿指定個數而一直迴圈;以字詞 1～3 段之全部組合(2 萬餘個)代替,1 秒內跑完且每次相同.
6. **輸出之「可照抄為輸入」是一條契約,要以真的照抄回去驗**:把 `decisions` 原樣交給 `parseConf` 並斷言警告為空,即抓到 `at: null` 這類輸入端不收之值.
