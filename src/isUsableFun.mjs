import isfun from 'wsemi/src/isfun.mjs'
import chkReadable from 'wsemi/src/chkReadable.mjs'


//函數類輸入之判定(單一擁有者; R-GC-ARG-07): conf、opt 之回呼, 以及注入之瀏覽器、頁面之方法(本套件皆以「呼叫後 await」使用)
//  1. 可讀(wsemi chkReadable; opt.fun 另讀 Symbol.toStringTag 之有無與描述子): 已撤銷之函數 Proxy(typeof 仍為 'function', 呼叫即拋)、
//     讀取標籤(或 has、get 陷阱)即拋錯之函數不屬之(dspec〈輸入參數之檢測機制〉§4 V11 讀取拋錯即無效)
//  2. wsemi isfun(typeof 'function'; dspec §3.6 F1)
//  3. generator 函數(function*、async function*)不屬之: 呼叫只回傳產生器物件而函式體不執行(作 view.open 則開頁步驟靜默略過、作 browser.close 則瀏覽器不關閉)。
//     以 Object.prototype.toString 判(bound、透明 Proxy 與他 realm 者亦辨得出); 刻意覆寫或隱藏其 Symbol.toStringTag 者辨不出(wsemi 1.9.95 之 isfun 亦然)
//永不拋錯
let GENS = ['[object GeneratorFunction]', '[object AsyncGeneratorFunction]']
function isUsableFun(v) {
    if (chkReadable(v, { fun: true }) !== '' || !isfun(v)) {
        return false
    }
    try {
        return !GENS.includes(Object.prototype.toString.call(v))
    }
    catch (err) {
        return false
    }
}


export default isUsableFun
