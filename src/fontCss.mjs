//CSS 之通用字型關鍵字(不加引號; 加引號即成為字型名稱)
let GENERIC = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong']


//功能文字之字型字串(單一擁有者; 量字寬與 svg 之 font-family 共用, 使量得之寬即繪製之寬; R-GC-MEASURE-03、R-GC-SVG-01)
//  font 已檢測(不含引號、反斜線與標記字元); 一般名稱加雙引號, 故含逗號、數字開頭等名稱皆為單一字型名稱
//回 { name, list }: name 為該字型, list 為含替代字型之清單
function fontCss(font) {
    let name = GENERIC.includes(font.toLowerCase()) ? font : `"${font}"`
    return { name, list: `${name}, 微軟正黑體, sans-serif` }
}


export default fontCss
