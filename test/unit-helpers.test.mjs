//內部純函式之測試(不起瀏覽器): 讀 png 寬高(pngSize)、截圖指紋(shotHashOf)、字型字串(fontCss)、CSS 色名(isColorName)
import crypto from 'crypto'
import assert from 'assert/strict'
import pngSize from '../src/pngSize.mjs'
import shotHashOf from '../src/shotHashOf.mjs'
import fontCss from '../src/fontCss.mjs'
import isColorName from '../src/isColorName.mjs'


//只有簽章與 IHDR 之 png 檔頭
let head = (w, h) => {
    let b = Buffer.alloc(33)
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]).copy(b, 0)
    b.writeUInt32BE(13, 8)
    b.write('IHDR', 12, 'latin1')
    b.writeUInt32BE(w, 16)
    b.writeUInt32BE(h, 20)
    return b
}
//置於較大緩衝區中段之同一內容(byteOffset 不為 0)
let shifted = (b, off) => {
    let u = new Uint8Array(b.length + off + 5).fill(0xAB)
    u.set(b, off)
    return u.subarray(off, off + b.length)
}


describe('unit-helpers', function() {

    it('R-GC-PNG-01 pngSize: Buffer、Uint8Array 與 byteOffset 不為 0 之區段皆讀得同一寬高', function() {
        let b = head(1600, 70000)
        for (let off of [0, 1, 3, 7, 64]) {
            let v = shifted(b, off)
            assert.equal(v.byteOffset, off)
            assert.deepEqual(pngSize(v), { width: 1600, height: 70000 }, `offset ${off}`)
            assert.deepEqual(pngSize(Buffer.from(v.buffer, v.byteOffset, v.byteLength)), { width: 1600, height: 70000 }, `Buffer offset ${off}`)
        }
        assert.deepEqual(pngSize(new Uint8Array(b)), { width: 1600, height: 70000 })
    })

    it('R-GC-PNG-01 pngSize: 只讀區段本身(不讀其前後之位元組), 亦不複製', function() {
        let b = head(320, 200)
        //區段不足 24 位元組: 緩衝區之後段雖有內容亦不讀
        let u = new Uint8Array(100)
        u.set(b, 10)
        assert.equal(pngSize(u.subarray(10, 33)), null)
        assert.deepEqual(pngSize(u.subarray(10, 34)), { width: 320, height: 200 })
        //不複製: 不經 slice 等方法
        let v = shifted(b, 5)
        v.slice = () => {
            throw new Error('copied')
        }
        assert.deepEqual(pngSize(v), { width: 320, height: 200 })
    })

    it('R-GC-PNG-01 pngSize: 簽章或 IHDR 之任一位元組不符、空值 → null', function() {
        for (let k of [0, 1, 2, 3, 4, 5, 6, 7, 12, 13, 14, 15]) {
            let b = head(10, 10)
            b[k] ^= 0xFF
            assert.equal(pngSize(b), null, `byte ${k}`)
        }
        for (let v of [null, undefined, new Uint8Array(0)]) {
            assert.equal(pngSize(v), null)
        }
    })

    it('R-GC-DATA-01 shotHashOf: 為內容之 sha256(十六進位, 前綴 sha256:); 只依內容, 與所在緩衝區之位置無關; 改一位元組即不同', function() {
        let b = Buffer.from('w-guidechart')
        let want = `sha256:${crypto.createHash('sha256').update('w-guidechart').digest('hex')}`
        assert.equal(shotHashOf(b), want)
        assert.equal(shotHashOf(shifted(b, 9)), want)
        let c = Buffer.from(b)
        c[3] ^= 1
        assert.notEqual(shotHashOf(c), want)
    })

    it('R-GC-MEASURE-03 fontCss: 一般名稱加雙引號(含空白、逗號、數字開頭者皆為單一名稱), 通用關鍵字不加(不分大小寫); 其後接替代字型', function() {
        for (let [font, name] of [
            ['Microsoft JhengHei', '"Microsoft JhengHei"'],
            ['Arial', '"Arial"'],
            ['Arial, Georgia', '"Arial, Georgia"'],
            ['8bit', '"8bit"'],
            ['monospace', 'monospace'],
            ['Sans-Serif', 'Sans-Serif'],
            ['system-ui', 'system-ui'],
            ['serifs', '"serifs"'],
            ['inherit', '"inherit"'],
        ]) {
            assert.deepEqual(fontCss(font), { name, list: `${name}, 微軟正黑體, sans-serif` })
        }
        for (let s of ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong']) {
            assert.equal(fontCss(s).name, s)
        }
    })

    it('R-GC-ARG-02 isColorName: CSS 具名顏色與 transparent、currentcolor, 不分大小寫; 其他字串(含函數名、非 CSS 之色名、全域關鍵字)不屬之', function() {
        for (let s of ['red', 'RED', 'RebeccaPurple', 'aliceblue', 'yellowgreen', 'grey', 'gray', 'transparent', 'currentColor', 'CURRENTCOLOR']) {
            assert.equal(isColorName(s), true, s)
        }
        for (let s of ['', 'notacolor', 'none', 'inherit', 'initial', 'unset', 'rgb', 'hsl', 'burntsienna', ' red', 'red ', 'red blue', 'constructor', '__proto__', '#fff']) {
            assert.equal(isColorName(s), false, s)
        }
    })

})
