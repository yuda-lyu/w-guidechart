import fs from 'fs'
import path from 'path'
import genTmpFilePath from 'wsemi/src/genTmpFilePath.mjs'
import fsRenameFileSafe from 'wsemi/src/fsRenameFileSafe.mjs'
import fsDeleteFileSafe from 'wsemi/src/fsDeleteFileSafe.mjs'


//輸出檔之暫存與就位(R-GC-OUT-01): 一張圖之輸出檔先寫為目標同夾之暫存檔, 全部步驟成功後才逐一以改名取代目標;
//  任一步失敗者, 既有之檔維持原內容、原本沒有者不留下, 暫存檔皆清除. 暫存檔與目標同夾(經目錄連結亦在同一磁碟區), 改名才為原子取代
//  暫存檔名: .<檔名>.<pid>.<亂數>.tmp


let tmpOf = (fp, ext) => genTmpFilePath(ext, { fd: path.dirname(fp), prefix: `.${path.basename(fp)}.` })


//wsemi 檔案函數失敗時之錯誤物件: 有 cause(系統之原錯誤)者用之; 引數無效者之 error 為說明字串, 包為 Error
function fsErrOf(r) {
    let e = r.cause || r.error
    return e instanceof Error ? e : new Error(e)
}


//刪除暫存檔(已就位或不存在者視為已刪)
function dropFiles(items) {
    for (let it of items) {
        fsDeleteFileSafe(it.tmp)
    }
}


//files: [{ fp, data }]; 回 [{ fp, tmp }]; 任一檔寫入失敗即清除已寫之暫存檔(含寫到一半者)並拋出原錯誤
//  暫存檔以排他方式建立: 該名稱已有檔者(EEXIST)為他人之檔, 不清除(placeFiles 之備份亦同)
function stageFiles(files) {
    let items = []
    try {
        for (let f of files) {
            let it = { fp: f.fp, tmp: tmpOf(f.fp, 'tmp') }
            items.push(it)
            try {
                fs.writeFileSync(it.tmp, f.data, { flag: 'wx' })
            }
            catch (err) {
                if (err.code === 'EEXIST') {
                    items.pop()
                }
                throw err
            }
        }
    }
    catch (err) {
        dropFiles(items)
        throw err
    }
    return items
}


//items: [{ fp, tmp }], 依序就位; 任一檔失敗即還原已就位者並拋出原錯誤; 結束時(不論成敗)不留暫存檔
//  就位前先將既有之檔各複製一份供還原; 還原失敗者(目標被占用)其複本保留為 .<檔名>.<pid>.<亂數>.bak, 不刪除使用者之舊檔
function placeFiles(items) {
    let olds = []
    let done = []
    try {
        for (let it of items) {
            let old = { fp: it.fp, tmp: null }
            olds.push(old)
            if (fs.existsSync(it.fp)) {
                old.tmp = tmpOf(it.fp, 'bak')
                try {
                    fs.copyFileSync(it.fp, old.tmp, fs.constants.COPYFILE_EXCL)
                }
                catch (err) {
                    if (err.code === 'EEXIST') {
                        old.tmp = null
                    }
                    throw err
                }
            }
        }
        items.forEach((it, k) => {
            let r = fsRenameFileSafe(it.tmp, it.fp, { overwrite: true })
            if (r.error) {
                throw fsErrOf(r)
            }
            done.push(olds[k])
        })
    }
    catch (err) {
        for (let old of done) {
            if (old.tmp === null) {
                fsDeleteFileSafe(old.fp)
            }
            else if (fsRenameFileSafe(old.tmp, old.fp, { overwrite: true }).error) {
                old.tmp = null //還原失敗: 留下複本
            }
        }
        throw err
    }
    finally {
        dropFiles(items)
        dropFiles(olds.filter((old) => old.tmp !== null))
    }
}


export { stageFiles, placeFiles, dropFiles, fsErrOf }
