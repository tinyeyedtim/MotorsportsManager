// Sets the stock car calendars to the laps each race was planned for, not the laps run that day (overtime, rain).
// node scripts/planned-laps.mjs [--dry]. Safe to run again: planned laps stay as they are.
import fs from 'node:fs'; const dry = process.argv.includes('--dry');
/** Checked by hand: "year round" to planned laps. */
const HAND = JSON.parse(fs.readFileSync('scripts/planned-laps.json', 'utf8'));
for (const f of ['stock_cup', 'stock_second', 'stock_truck']) {
  const file = `data/schedules/${f}.json`, raw = fs.readFileSync(file, 'utf8'), d = JSON.parse(raw), all = Object.entries(d).flatMap(([y, l]) => l.map(r => ({ y: +y, r, was: r.laps }))); const log = [];
  /** A planned race stops on the first lap past a round number of miles or kilometres, or on a round number of laps. */
  const round = (n, mi) => n % 25 === 0 || (mi && [[25, 1], [100, .621371]].some(([q, k]) => { const t = n * mi / k, u = Math.floor(t / q + 1e-6) * q; return u > 0 && Math.ceil(u * k / mi - .03) === n; }));
  const pick = (y, r, was) => {
    if (y < 1972) return was; // race lengths jumped around too much to guess
    const near = all.filter(q => q.r !== r && q.r.track === r.track && q.was && Math.abs(q.y - y) <= 8 && Math.abs((q.r.length_mi ?? 1) / (r.length_mi ?? 1) - 1) < .03), n = {}; near.forEach(q => n[q.was] = (n[q.was] ?? 0) + 1); if (was) n[was] = (n[was] ?? 0) + 1;
    const real = Object.keys(n).map(Number).filter(v => n[v] >= 5 || (n[v] >= 2 && round(v, r.length_mi))).sort((a, b) => a - b); const pos = (q, yy) => q.round / d[yy].length;
    const slot = v => near.filter(q => v.includes(q.was)).sort((a, b) => (Math.abs(a.y - y) + Math.abs(pos(a.r, a.y) - pos(r, y)) * 14) - (Math.abs(b.y - y) + Math.abs(pos(b.r, b.y) - pos(r, y)) * 14))[0]?.was;
    if (!was) return slot(real) ?? near.sort((a, b) => b.y - a.y)[0]?.was; if (real.includes(was)) return was;
    if (y >= 2004 || f === 'stock_truck') { const under = real.filter(v => v < was && was <= v * 1.2).pop(); if (under) return under; }
    if (y === 1974 || (f === 'stock_truck' && y < 2005) || round(was, r.length_mi)) return was; /* 1974: the fuel crisis cut every race by a tenth */ return slot(real.filter(v => v > was)) ?? was; };
  for (const { y, r, was } of all) { const v = HAND[f]?.[`${y} ${r.round}`] ?? pick(y, r, was); if (v && v !== was) { log.push(`${y} ${r.round} ${r.name}: ${was ?? 'none'} to ${v}`); r.laps = v; } }
  console.log(f, log.length, 'changed\n' + log.join('; ')); let k = 0; const out = raw.replace(/\{[^{}]*\}/g, t => { const { r, was } = all[k++]; if (r.laps === was) return t; t = was === undefined ? t.replace(/("round": \d+,)( ?\r?\n *)/, (_, a, b) => `${a}${b}"laps": ${r.laps},${b}`) : t.replace(/"laps": \d+/, `"laps": ${r.laps}`); return r.length_mi ? t.replace(/"distance_mi": [\d.]+/, `"distance_mi": ${Math.round(r.laps * r.length_mi * 10) / 10}`) : t; }); const again = Object.values(JSON.parse(out)).flat(); if (k !== all.length || again.some((r, i) => r.laps !== all[i].r.laps)) throw new Error('did not store cleanly: ' + f); if (!dry) fs.writeFileSync(file, out);
}
