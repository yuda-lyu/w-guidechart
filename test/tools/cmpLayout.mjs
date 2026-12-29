//排版與 svg 之新舊對拍(純 Node, 不起瀏覽器; 固定種子之合成案, 每次之案相同; R-GC-LAYOUT-00)
//  用法: node test/tools/cmpLayout.mjs <改前之 src 夾> [案數, 預設 1500]
//  改前之 src 夾: 動工前之複本, 須位於本套件之下(其 import 之 wsemi 由上層之 node_modules 解析)
//  輸出一列 JSON: N 案數、same 相同、onlySvg 只有 svg 不同、diff 排版結果不同、planted 植入差異(引線起點移 1 像素)而驗出之案數(須等於 N,
//    否則本工具看不見差異, 其 same 不可採信); 另印前 3 個不同之案. 差異須逐類說明; 有不同時離開碼 1
import path from 'path'
import { pathToFileURL } from 'url'
import layoutB from '../../src/layout.mjs'
import genSvgB from '../../src/genSvg.mjs'
import { defaultStyle as stB, defaultLayout as layB } from '../../src/defaults.mjs'

let fdA = process.argv[2]
let N = Number(process.argv[3] || 1500)
if (!fdA) {
    throw new Error('usage: node test/tools/cmpLayout.mjs <old src folder> [cases]')
}
let imp = (f) => import(pathToFileURL(path.resolve(fdA, f)).href)
let layoutA = (await imp('layout.mjs')).default
let genSvgA = (await imp('genSvg.mjs')).default
let { defaultStyle: stA, defaultLayout: layA } = await imp('defaults.mjs')

let seed = 20261230
let rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
}
let ri = (a, b) => a + Math.floor(rnd() * (b - a + 1))
let pick = (a) => a[ri(0, a.length - 1)]

let mkRegion = (k, W0, H0) => {
    let x1 = ri(3, W0 - 120)
    let y1 = ri(3, H0 - 60)
    let r = { label: `標籤${k}`, box: { x1, y1, x2: Math.min(W0 - 3, x1 + ri(20, 400)), y2: Math.min(H0 - 3, y1 + ri(12, 300)) } }
    let q = rnd()
    if (q >= 0.6) {
        return r
    }
    let sides = q < 0.2 ? ['left', 'right'] : ['top', 'bottom']
    if (q < 0.2 || rnd() < 0.4) {
        r.side = pick(sides)
    }
    if (rnd() < 0.3) {
        r.ax = ri(0, 10) / 10
    }
    if (rnd() < 0.3) {
        r.anchor = { edge: pick(['top', 'bottom', 'left', 'right']), at: ri(0, 10) / 10 }
    }
    if (rnd() < 0.2) {
        r.tier = ri(0, 3)
    }
    if (rnd() < 0.2) {
        r.dx = ri(-60, 60)
    }
    if (rnd() < 0.2) {
        r.join = pick(['l', 'r', 'auto'])
    }
    return r
}
let mkCase = () => {
    let W0 = pick([600, 1000, 1600])
    let H0 = pick([120, 400, 900])
    let regions = Array.from({ length: ri(0, 5) }, (v, k) => mkRegion(k, W0, H0))
    let widths = Object.fromEntries(regions.map((r) => [r.label, ri(40, 300)]))
    let q = rnd()
    let lay = q < 0.3 ? { spread: 'near' } : q < 0.6 ? { ext: ri(0, 200), sideGap: ri(20, 80) + 0.3, join: pick(['l', 'r', 'auto']) } : {}
    let p = rnd()
    let st = p < 0.2 ? { shadow: null } : p < 0.5 ? { fs: ri(16, 60), shadow: { dx: ri(-20, 20), dy: ri(-20, 20), blur: ri(0, 60), color: '#000000', opacity: 0.5 } } : {}
    return { W0, H0, regions, widths, lay, st }
}
let run = (c, layout, genSvg, st0, lay0) => {
    let st = { ...st0, ...c.st }
    let L = layout({ W0: c.W0, H0: c.H0, regions: c.regions, widths: c.widths, st, lay: { ...lay0, ...c.lay } })
    return { L, svg: genSvg({ L, regions: c.regions, st, W0: c.W0, H0: c.H0, b64: 'AA==' }) }
}

let kindOf = (a, b) => (JSON.stringify(a.L) !== JSON.stringify(b.L) ? 'diff' : a.svg !== b.svg ? 'onlySvg' : 'same')

let stat = { N, same: 0, onlySvg: 0, diff: 0, planted: 0 }
for (let k = 0; k < N; k++) {
    let c = mkCase()
    let a = run(c, layoutA, genSvgA, stA, layA)
    let b = run(c, layoutB, genSvgB, stB, layB)
    let kind = kindOf(a, b)
    stat[kind]++
    if (kind !== 'same' && stat.diff + stat.onlySvg <= 3) {
        console.log(JSON.stringify({ case: k, kind, input: c, issuesOld: a.L.issues, issuesNew: b.L.issues, notesOld: a.L.notes, notesNew: b.L.notes }).slice(0, 1500))
    }
    let P = JSON.parse(JSON.stringify(b.L))
    if (P.placed.length > 0) {
        P.placed[0].A.x += 1
    }
    else {
        P.w += 1
    }
    stat.planted += kindOf({ L: P, svg: b.svg }, b) === 'diff' ? 1 : 0
}
console.log(JSON.stringify(stat))
process.exitCode = stat.same === N ? 0 : 1
