//輸出檔之暫存與就位(src/stageFiles.mjs; 帳本 R-GC-OUT-01): 真檔案系統, 只寫 test/_tmp/stage/
//  各案皆斷言資料夾內之檔案全集(檔名與內容), 故多留或少留任一檔(含暫存檔、備份)皆會紅
import fs from 'fs'
import path from 'path'
import assert from 'assert/strict'
import { stageFiles, placeFiles, dropFiles } from '../src/stageFiles.mjs'


let fdTmp = path.resolve('./test/_tmp/stage')
let mkDir = (name, files = {}) => {
    let fd = path.join(fdTmp, name)
    fs.mkdirSync(fd, { recursive: true })
    for (let [k, v] of Object.entries(files)) {
        fs.writeFileSync(path.join(fd, k), v)
    }
    return fd
}
let snap = (fd) => Object.fromEntries(fs.readdirSync(fd).sort().map((k) => {
    let fp = path.join(fd, k)
    return [k, fs.statSync(fp).isDirectory() ? '(dir)' : fs.readFileSync(fp, 'utf8')]
}))
let throwOf = (fn) => {
    try {
        fn()
    }
    catch (err) {
        return err
    }
    return null
}


describe('unit-stageFiles', function() {

    before(function() {
        fs.rmSync(fdTmp, { recursive: true, force: true })
        fs.mkdirSync(fdTmp, { recursive: true })
    })

    after(function() {
        fs.rmSync(fdTmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
        try {
            fs.rmdirSync(path.resolve('./test/_tmp')) //尚有其他測試之暫存時非空, 略過
        }
        catch (err) {} // eslint-disable-line no-empty
    })

    it('R-GC-OUT-01 stageFiles: 只寫目標同夾之暫存檔, 目標不變; 暫存檔名以 . 起首並含目標檔名與 .tmp', function() {
        let fd = mkDir('stage-ok', { 'a.txt': 'old-a' })
        let items = stageFiles([{ fp: path.join(fd, 'a.txt'), data: 'new-a' }, { fp: path.join(fd, 'b.txt'), data: Buffer.from('new-b') }])
        assert.deepEqual(items.map((it) => it.fp), [path.join(fd, 'a.txt'), path.join(fd, 'b.txt')])
        for (let [k, nm] of ['a.txt', 'b.txt'].entries()) {
            assert.equal(path.dirname(items[k].tmp), fd)
            let bn = path.basename(items[k].tmp)
            assert.ok(bn.startsWith(`.${nm}.`) && bn.endsWith('.tmp'), bn)
        }
        assert.deepEqual(snap(fd), { [path.basename(items[0].tmp)]: 'new-a', [path.basename(items[1].tmp)]: 'new-b', 'a.txt': 'old-a' })
        dropFiles(items)
        assert.deepEqual(snap(fd), { 'a.txt': 'old-a' })
        assert.equal(throwOf(() => dropFiles(items)), null) //已刪者再刪不拋錯
    })

    it('R-GC-OUT-01 stageFiles: 任一檔寫入失敗即拋出原錯誤, 已寫之暫存檔清除, 目標不變', function() {
        let fd = mkDir('stage-fail', { 'a.txt': 'old-a' })
        let err = throwOf(() => stageFiles([{ fp: path.join(fd, 'a.txt'), data: 'new-a' }, { fp: path.join(fd, 'none', 'b.txt'), data: 'new-b' }]))
        assert.equal(err && err.code, 'ENOENT')
        assert.deepEqual(snap(fd), { 'a.txt': 'old-a' })
    })

    it('R-GC-OUT-01 stageFiles: 暫存檔名已有同名之檔時拋 EEXIST 而不覆寫後照用, 目標不變', function() {
        let fd = mkDir('stage-exist', { 'a.txt': 'old-a' })
        let real = fs.writeFileSync
        fs.writeFileSync = (fp, ...rest) => {
            real(fp, 'taken')
            return real(fp, ...rest)
        }
        let err = null
        try {
            err = throwOf(() => stageFiles([{ fp: path.join(fd, 'a.txt'), data: 'new-a' }]))
        }
        finally {
            fs.writeFileSync = real
        }
        assert.equal(err && err.code, 'EEXIST')
        assert.equal(snap(fd)['a.txt'], 'old-a')
    })

    it('R-GC-OUT-01 placeFiles: 全部就位(取代既有者、新建原無者), 不留暫存檔與備份', function() {
        let fd = mkDir('place-ok', { 'a.txt': 'old-a' })
        placeFiles(stageFiles([{ fp: path.join(fd, 'a.txt'), data: 'new-a' }, { fp: path.join(fd, 'b.txt'), data: 'new-b' }]))
        assert.deepEqual(snap(fd), { 'a.txt': 'new-a', 'b.txt': 'new-b' })
    })

    it('R-GC-OUT-01 placeFiles: 後一檔就位失敗 → 拋錯, 先就位者還原為原內容、原無者刪除, 後面之檔不變, 不留暫存檔與備份', function() {
        let fd = mkDir('place-fail', { 'a.txt': 'old-a', 'c.txt': 'old-c', 'd.txt': 'old-d' })
        let items = stageFiles(['a', 'b', 'c', 'd'].map((k) => ({ fp: path.join(fd, `${k}.txt`), data: `new-${k}` })))
        fs.unlinkSync(items[2].tmp) //第 3 檔之改名必失敗
        let err = throwOf(() => placeFiles(items))
        assert.ok(err instanceof Error)
        assert.deepEqual(snap(fd), { 'a.txt': 'old-a', 'c.txt': 'old-c', 'd.txt': 'old-d' })
    })

    it('R-GC-OUT-01 placeFiles: 目標為資料夾 → 拋錯, 其他目標皆不變, 該資料夾與其內容仍在', function() {
        let fd = mkDir('place-dir', { 'a.txt': 'old-a' })
        fs.mkdirSync(path.join(fd, 'b.txt'))
        fs.writeFileSync(path.join(fd, 'b.txt', 'x'), 'x')
        let items = stageFiles([{ fp: path.join(fd, 'a.txt'), data: 'new-a' }, { fp: path.join(fd, 'b.txt'), data: 'new-b' }])
        assert.ok(throwOf(() => placeFiles(items)) instanceof Error)
        assert.deepEqual(snap(fd), { 'a.txt': 'old-a', 'b.txt': '(dir)' })
        assert.equal(fs.readFileSync(path.join(fd, 'b.txt', 'x'), 'utf8'), 'x')
    })

    it('R-GC-OUT-01 placeFiles: 還原失敗(目標於其間被占用)時保留舊檔之複本, 不刪除使用者之舊檔', function() {
        if (process.platform !== 'win32') {
            this.skip() //其他平台可取代開啟中之檔, 還原不會失敗
        }
        let fd = mkDir('place-keep', { 'a.txt': 'old-a' })
        let items = stageFiles([{ fp: path.join(fd, 'a.txt'), data: 'new-a' }, { fp: path.join(fd, 'b.txt'), data: 'new-b' }])
        let h = null
        let real = items[1].tmp
        let n = 0
        //第 2 檔之暫存檔路徑於就位時才被讀取: 此時第 1 檔已就位, 開啟它使其後之還原失敗
        Object.defineProperty(items[1], 'tmp', {
            get() {
                n++
                if (n === 1) {
                    h = fs.openSync(items[0].fp, 'r')
                    return path.join(fd, 'none', 'x')
                }
                return real
            },
        })
        try {
            assert.ok(throwOf(() => placeFiles(items)) instanceof Error)
        }
        finally {
            fs.closeSync(h)
        }
        let s = snap(fd)
        let baks = Object.keys(s).filter((k) => k.endsWith('.bak'))
        assert.equal(baks.length, 1, Object.keys(s).join(','))
        assert.ok(baks[0].startsWith('.a.txt.'), baks[0])
        assert.equal(s[baks[0]], 'old-a')
        assert.deepEqual(Object.keys(s).filter((k) => k !== baks[0]), ['a.txt']) //暫存檔皆已清除
    })

})
