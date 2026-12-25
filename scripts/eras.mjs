// Runs test races for one series in parallel by decade: node scripts/eras.mjs formula_1 1000
import { build } from 'vite'; import { Worker } from 'node:worker_threads'; import fs from 'node:fs'; import os from 'node:os';
const [series = 'formula_1', n = '200', frac = '.25'] = process.argv.slice(2); const out = `node_modules/.cache/sim-${series}`;
await build({ logLevel: 'error', configFile: false, build: { ssr: 'scripts/sim-era.ts', outDir: out, emptyOutDir: true, copyPublicDir: false } });
const f = fs.readdirSync(out).find(x => /sim-era/.test(x)); const eras = [[1960,1969],[1970,1979],[1980,1989],[1990,1999],[2000,2009],[2010,2019],[2020,2026]].filter(e => series !== 'stock_truck' || e[0] >= 1995 || e[1] === 1999).map(e => series === 'stock_truck' && e[0] === 1990 ? [1995,1999] : e);
const src = `const{workerData:w,parentPort:p}=require('worker_threads');import(w.f).then(m=>p.postMessage(m.sampleEra(m.loadDb(),w.s,w.e[0],w.e[1],w.n,w.fr)))`;
const url = new URL('../' + out + '/' + f, import.meta.url).href; const q = eras.slice(), res = []; const run = async () => { while (q.length) { const e = q.shift(); res.push(await new Promise((ok, no) => { const w = new Worker(src, { eval: true, workerData: { f: url, s: series, e, n: +n, fr: +frac } }); w.once('message', ok); w.once('error', no); })); } };
await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length - 2)) }, run)); console.table(res.sort((a, b) => a.era < b.era ? -1 : 1).map(({ series: _, ...r }) => r));
