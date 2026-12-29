//讀 png 之寬高(IHDR); buf 為 Uint8Array(含 Buffer, 亦可為其他緩衝區之區段), 只讀檔頭而不複製; 非 png 回 null
function pngSize(buf) {
    let head = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
    let ihdr = [0x49, 0x48, 0x44, 0x52]
    if (!buf || buf.length < 24 || head.some((v, k) => buf[k] !== v) || ihdr.some((v, k) => buf[12 + k] !== v)) {
        return null
    }
    let dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    return { width: dv.getUint32(16), height: dv.getUint32(20) }
}


export default pngSize
