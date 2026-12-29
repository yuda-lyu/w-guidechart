import crypto from 'crypto'


//截圖內容之指紋(R-GC-DATA-01): 取景時記於資料檔之 shotHash, 只繪製時用以核對截圖即資料檔所屬者; 格式為 'sha256:<十六進位>'
function shotHashOf(buf) {
    return `sha256:${crypto.createHash('sha256').update(buf).digest('hex')}`
}


export default shotHashOf
