// Checks every record in data/ and writes compact files for the game to public/data.
import fs from 'node:fs'; import path from 'node:path';
import { svgPathProperties } from 'svg-path-properties';
import { ROAD_POINTS, SHARED, OVALS, STRAIGHT, ANTI, BRIDGES, STARTS } from './shapes.mjs';
const J = f => { const d = JSON.parse(fs.readFileSync(path.join('data', f), 'utf8')); if (/schedules\/stock/.test(f)) for (const rows of Object.values(d)) for (const r of rows) { if (r.track === 'ov-augusta' && r.length_mi < 1) { r.track = 'ov-augusta-short-track'; r.name = 'Augusta Short Track'; } } return d; }; // the half-mile races were on the oval next door
const out = 'public/data'; fs.mkdirSync(path.join(out, 'grids'), { recursive: true }); fs.mkdirSync(path.join(out, 'schedules'), { recursive: true });
// A few names in the source data were still too close to real teams, so they get a proper parody here.
const CLOSE = 'docs/too_close_names.json', TOO_CLOSE = fs.existsSync(CLOSE) ? JSON.parse(fs.readFileSync(CLOSE, 'utf8')) : {}; // the public copy of data/ already has them applied
const SPOOFS = JSON.parse(fs.readFileSync('src/data/spoofs.json', 'utf8'));
const fix = t => { for (const [a, b] of Object.entries(TOO_CLOSE)) t = t.replaceAll(`"${a} Works"`, `"${b}"`).replaceAll(`"${a}"`, `"${b}"`); /* Tim's funny team names. Only a whole name changes, so drivers with the same surname keep theirs. */ for (const [a, b] of Object.entries(SPOOFS)) t = t.replaceAll(`"${a}"`, `"${b}"`); return t; };
const W = (f, d) => fs.writeFileSync(path.join(out, f), fix(JSON.stringify(d)));
const errors = []; const N = 256;

function normalise(pts) { // centre, unit perimeter
  let L = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b[0]-a[0], b[1]-a[1]); }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const cx = (Math.min(...xs)+Math.max(...xs))/2, cy = (Math.min(...ys)+Math.max(...ys))/2;
  return pts.map(p => [Math.round((p[0]-cx)/L*1e5), Math.round((p[1]-cy)/L*1e5)]);
}
function resample(pts, n = N) {
  const d = [0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i+1)%pts.length]; d.push(d[i] + Math.hypot(b[0]-a[0], b[1]-a[1])); }
  const L = d[pts.length], r = []; let k = 0;
  for (let i = 0; i < n; i++) { const t = L*i/n; while (d[k+1] < t) k++; const f = (t-d[k])/((d[k+1]-d[k])||1), a = pts[k], b = pts[(k+1)%pts.length]; r.push([a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f]); }
  return r;
}
const smooth = (p, times) => { for (let t = 0; t < times; t++) p = p.map((q, i) => { const a = p[(i+p.length-1)%p.length], b = p[(i+1)%p.length]; return [(a[0]+2*q[0]+b[0])/4, (a[1]+2*q[1]+b[1])/4]; }); return p; };
const area = p => p.reduce((s, a, i) => { const b = p[(i+1)%p.length]; return s + a[0]*b[1]-b[0]*a[1]; }, 0); // >0 = clockwise on screen (y down)
function catmull(c) { const r = []; for (let i = 0; i < c.length; i++) { const [a,b,d,e] = [-1,0,1,2].map(k => c[(i+k+c.length)%c.length]); for (let j = 0; j < 24; j++) { const t = j/24; r.push([0,1].map(q => .5*((2*b[q])+(-a[q]+d[q])*t+(2*a[q]-5*b[q]+4*d[q]-e[q])*t*t+(-a[q]+3*b[q]-3*d[q]+e[q])*t*t*t))); } } return r; }
function startOnStraight(p) { // rotate so index 0 sits two thirds along the longest straight
  const n = p.length, turn = p.map((q, i) => { const a = p[(i+n-3)%n], b = p[(i+3)%n]; let d = Math.atan2(b[1]-q[1], b[0]-q[0]) - Math.atan2(q[1]-a[1], q[0]-a[0]); while (d > Math.PI) d -= 2*Math.PI; while (d < -Math.PI) d += 2*Math.PI; return Math.abs(d); });
  let best = 0, at = 0, run = 0; for (let i = 0; i < 2*n; i++) { if (turn[i%n] < .09) { run++; if (run > best && run <= n) { best = run; at = i; } } else run = 0; }
  const s = Math.round(at - best*.35 + n) % n; return p.slice(s).concat(p.slice(0, s));
}
function oval(shape) {
  const o = OVALS[shape]; if (!o) { errors.push('no oval recipe: ' + shape); return null; }
  const S = o.segs.reduce((s, x) => s + x[0], 0), T = o.segs.reduce((s, x) => s + x[1], 0); const p = []; let x = 0, y = 0, h = 0; const step = .0005;
  for (const [len, ang, w] of o.segs) { const a = len/S*(1-o.arc), b = (w ?? ang/T)*o.arc; for (let d = 0; d < a; d += step) { p.push([x,y]); x += Math.cos(h)*step; y += Math.sin(h)*step; } const k = Math.round(b/step); for (let i = 0; i < k; i++) { p.push([x,y]); h -= ang*Math.PI/180/k; x += Math.cos(h)*step; y += Math.sin(h)*step; } }
  const n = p.length, q = p.map((v, i) => [v[0]-x*i/n, v[1]-y*i/n]);
  // start line: at the front bend on tri-ovals, otherwise mid straight
  const back = o.segs[0], st = back[0]/S*(1-o.arc) + (back[2] ?? back[1]/T)*o.arc, half = o.segs[1][0]/S*(1-o.arc)*(o.segs.length === 3 ? .97 : o.segs.length === 2 ? .55 : .9);
  const k0 = Math.round((st+half)*n) % n; return { pts: q.slice(k0).concat(q.slice(0, k0)), bank: o.bank };
}
const road = J('tracks/road.json'), us = J('tracks/oval_and_us.json'); const tracks = {};
const svgPts = {}, real = J('tracks/real.json'), bridges = {};
const pairs = f => f.reduce((r, v, i) => (i & 1 ? r[r.length-1].push(v) : r.push([v]), r), []);
const fineN = (km, kind) => kind === 'oval' ? 256 : km > 9 ? 1024 : 512;
// Every place where the outline crosses itself, as pairs of lap shares.
export function crossings(p) { const n = p.length, o = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]), r = []; for (let i = 0; i < n; i++) for (let j = i+2; j < n; j++) { if (!i && j === n-1) continue; const a = p[i], b = p[(i+1)%n], c = p[j], d = p[(j+1)%n]; if (Math.max(a[0],b[0]) < Math.min(c[0],d[0]) || Math.max(c[0],d[0]) < Math.min(a[0],b[0])) continue; if (o(a,b,c)*o(a,b,d) < 0 && o(c,d,a)*o(c,d,b) < 0) r.push([(i+.5)/n, (j+.5)/n]); } return r; }
// Two different pieces of road never sit closer than `sep` metres, so the drawn road, kerbs and cars cannot run into each other.
function spread(p, km, sep, cross) { const n = p.length; let L = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i+1)%n]; L += Math.hypot(b[0]-a[0], b[1]-a[1]); } const u = km*1000/L, ds = km*1000/n; p = p.map(q => [q[0]*u, q[1]*u]); const far = (i, f) => { let d = Math.abs(i/n - f); return Math.min(d, 1-d)*km*1000; };
  for (let it = 0; it < 400; it++) { let hit = false; const mv = p.map(() => [0, 0, 0]); for (let i = 0; i < n; i++) for (let j = i+1; j < n; j++) { const dx = p[j][0]-p[i][0], dy = p[j][1]-p[i][1]; if (Math.abs(dx) > sep || Math.abs(dy) > sep) continue; const d = Math.hypot(dx, dy); if (d >= sep) continue; const arc = Math.min(j-i, n-j+i)*ds; if (arc < sep*2.6 || cross.some(([a, b]) => Math.min(far(i, a), far(i, b)) < 130 && Math.min(far(j, a), far(j, b)) < 130)) continue; hit = true; const a = p[(i+n-1)%n], b = p[(i+1)%n], tx = b[0]-a[0], ty = b[1]-a[1], tl = Math.hypot(tx, ty) || 1; let nx = d > .5 ? dx/d : -ty/tl, ny = d > .5 ? dy/d : tx/tl; const k = (sep*1.02-d)*.25; mv[i][0] -= nx*k; mv[i][1] -= ny*k; mv[i][2]++; mv[j][0] += nx*k; mv[j][1] += ny*k; mv[j][2]++; }
    if (!hit) break; let m = mv.map(v => v[2] ? [v[0]/v[2], v[1]/v[2]] : [0, 0]); const R = Math.max(1, Math.round(18/ds)); m = m.map((_, i) => { let x = 0, y = 0, w = 0; for (let k = -R; k <= R; k++) { const v = m[(i+k+n)%n], g = 1-Math.abs(k)/(R+1); x += v[0]*g; y += v[1]*g; w += g; } return [x/w*1.6, y/w*1.6]; }); p = p.map((q, i) => [q[0]+m[i][0], q[1]+m[i][1]]); }
  return p; }
// One recipe for every road course: even spacing, light smoothing, right direction, start on the real straight, safe gaps.
function finish(raw, key, km, kind, clockwise, soft = 6) { const n = fineN(km, kind), ds = km*1000/n, t = Math.min(80, Math.max(1, Math.round(2*(soft/ds)**2))); let p = smooth(resample(raw, n), t); const cx = crossings(p); if (cx.length && !BRIDGES.has(key)) errors.push(`${key} crosses itself ${cx.length} times`); if (clockwise !== null && !cx.length && (area(p) > 0) !== clockwise) p.reverse();
  const at = STARTS[key] ?? STARTS[key.replace(/-1$/, '')]; if (at) { const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), S = Math.max(Math.max(...xs)-x0, Math.max(...ys)-y0); let b = 0, bd = 1e9; p.forEach((q, i) => { const d = Math.hypot(q[0]-x0-at[0]*S, q[1]-y0-at[1]*S); if (d < bd) { bd = d; b = i; } }); p = p.slice(b).concat(p.slice(0, b)); } else p = startOnStraight(p);
  p = resample(spread(p, km, kind === 'kart' ? 11.5 : 23, crossings(p)), n); const c2 = crossings(p); if (c2.length) bridges[key] = c2[0]; return p; }
// Real oval outlines start in the middle of the front stretch, the side with the longer run between the two end turns.
function ovalReal(f) { let p = resample(pairs(f), 256); const L = p.reduce((s, a, i) => { const b = p[(i+1)%256]; return s + Math.hypot(b[0]-a[0], b[1]-a[1]); }, 0); p = smooth(p, 40); if (area(p) > 0) p.reverse(); let bi = 0, bj = 0, bd = 0; for (let i = 0; i < 256; i++) for (let j = i+1; j < 256; j++) { const d = Math.hypot(p[i][0]-p[j][0], p[i][1]-p[j][1]); if (d > bd) { bd = d; bi = i; bj = j; } } const s = bj-bi > 128 ? (bi+bj)/2 : (bj+256+bi)/2; const b = Math.round(s)%256; return p.slice(b).concat(p.slice(0, b)); }
for (const t of road) { const L = {};
  for (const [k, v] of Object.entries(t.layouts)) {
    const f = path.join('data/tracks', v.svg); if (!fs.existsSync(f)) { errors.push('missing outline ' + f); continue; }
    const pp = new svgPathProperties(fs.readFileSync(f, 'utf8').match(/ d="([^"]+)"/)[1]); const len = pp.getTotalLength();
    const key = `${t.id}-${k}`; let p = []; if (real[key]) p = pairs(real[key].pts); else for (let i = 0; i < 3000; i++) { const q = pp.getPointAtLength(len*i/3000); p.push([q.x, q.y]); }
    p = finish(p, key, v.length_km, t.kind, t.direction === 'clockwise', 4); svgPts[`${t.id}-${k}`] = p; L[k] = { km: v.length_km, turns: v.turns, pts: normalise(p).flat(), ...(bridges[key] ? { bridge: bridges[key] } : {}) };
  }
  tracks[t.id] = { name: t.name, place: t.country, kind: t.kind === 'street' ? 'street' : 'road', layouts: L };
}
const roadOf = (id, km, kind) => { const r = real[id], h = ROAD_POINTS[id]; return r ? finish(pairs(r.pts), `${id}-1`, km, kind, BRIDGES.has(`${id}-1`) ? null : !ANTI.has(id), kind === 'kart' ? 3 : 13) : h && finish(STRAIGHT.has(id) ? h : catmull(h), `${id}-1`, km, kind, !ANTI.has(id), STRAIGHT.has(id) ? 14 : kind === 'kart' ? 4 : 12); };
const ISROAD = /road|street|roval|airfield/;
for (const t of us) { const isRoad = ISROAD.test(t.shape); let p, bank = 0;
  if (isRoad) { p = SHARED[t.id] ? svgPts[SHARED[t.id]] : roadOf(t.id, (t.lengths_mi.length ? Math.max(...t.lengths_mi) : 3.4)*1.609344, /street/.test(t.shape) ? 'street' : 'road'); if (!p) { errors.push('no shape for ' + t.id); continue; } }
  else { const o = oval(t.shape); if (!o) continue; bank = o.bank; p = real[t.id] ? ovalReal(real[t.id].pts) : resample(o.pts); }
  const ls = isRoad ? t.lengths_mi.filter(x => x > .6 * Math.max(...t.lengths_mi)) : t.lengths_mi, mi = ls.length ? ls[ls.length-1] : 3.4;
  tracks[t.id] = { name: t.name, place: t.location, kind: isRoad ? (/street/.test(t.shape) ? 'street' : 'road') : 'oval', shape: t.shape, bank, layouts: { 1: { km: +(mi*1.609344).toFixed(3), turns: isRoad ? 12 : 4, pts: normalise(p).flat() } } };
}
const add = (id, name, place, kind, km, extra = {}) => { const src = ROAD_POINTS[id]; let p, bank = 0; if (src || (real[id] && kind !== 'oval')) p = roadOf(id, km, kind); else { const o = oval(extra.shape); p = real[id] ? ovalReal(real[id].pts) : resample(o.pts); bank = o.bank; } tracks[id] = { name, place, kind, bank, ...extra, layouts: { 1: { km, turns: kind === 'oval' ? 4 : 14, pts: normalise(p).flat(), ...(bridges[`${id}-1`] ? { bridge: bridges[`${id}-1`] } : {}) } } }; };
const kart = J('schedules/karting.json'); for (const r of kart.every_season) add(r.track, r.name, r.country, 'kart', real[r.track]?.km ?? 1.2);
const dirt = J('schedules/dirt.json'); for (const y of Object.values(dirt)) for (const r of y) if (!tracks[r.track]) add(r.track, r.name, r.location, 'oval', +(r.length_mi*1.609344).toFixed(3), { shape: r.length_mi >= .9 ? 'dirt mile' : r.name === 'Rossburg' ? 'high-banked dirt oval' : 'dirt oval', dirt: true });
add('en-le-mans', 'Le Mans', 'France', 'road', 13.626);
tracks['en-nurburg'] = { name: 'Nürburg', place: 'Germany', kind: 'road', bank: 0, layouts: { 1: { km: 25.378, turns: 170, pts: tracks['gp-nurburg'].layouts[1].pts } } };
tracks['en-daytona-beach'] = { ...tracks['ov-daytona-beach-road-course'], name: 'Daytona Beach' };

// The schedules know each oval's real length in each year. Add a layout for any length the track file lacks.
for (const f of ['stock_cup', 'stock_second', 'stock_truck', 'stock_regional']) for (const rows of Object.values(J(`schedules/${f}.json`))) for (const r of rows) { const t = tracks[r.track]; if (!t || !r.length_mi) continue; const km = +(r.length_mi * 1.609344).toFixed(3); if (t.kind !== 'oval' && km < .6 * t.layouts[1].km) continue; if (Object.values(t.layouts).some(l => Math.abs(l.km / km - 1) < .015)) continue; const n = Object.keys(t.layouts).length + 1, base = t.layouts[1]; t.layouts[n] = { km, turns: base.turns, pts: base.pts }; }
{ const l = real['ov-sonoma/long'], t = tracks['ov-sonoma']; for (const L of Object.values(t.layouts)) if (L.km > 3.6) L.pts = normalise(finish(pairs(l.pts), 'ov-sonoma/long', L.km, 'road', true, 13)).flat(); }
const drivers = J('drivers/drivers.json'), ids = new Set(); 
const compact = drivers.map(d => { if (ids.has(d.id)) errors.push('duplicate driver ' + d.id); ids.add(d.id); if (!d.name) errors.push('unnamed driver ' + d.id);
  const s = {}; for (const [k, v] of Object.entries(d.series)) s[k] = [v.first, v.last, v.starts, v.wins, v.ratings || 0]; return [d.id, d.name, d.nat, d.born, d.peak, s]; });
const counts = {};
for (const f of fs.readdirSync('data/grids')) { const g = J('grids/' + f);
  for (const [y, rows] of Object.entries(g)) for (const r of rows) for (const i of r.id ? [r.id] : r.drivers.map(d => d.id)) if (!ids.has(i)) errors.push(`${f} ${y}: unknown driver ${i}`);
  W('grids/' + f, g); counts['grid ' + f] = Object.keys(g).length; }
for (const f of fs.readdirSync('data/schedules')) { const s = J('schedules/' + f);
  for (const [y, rows] of Object.entries(s)) for (const r of rows) if (r.track) { const t = tracks[r.track]; if (!t) errors.push(`${f} ${y}: unknown track ${r.track}`); else if (r.layout && !t.layouts[r.layout]) errors.push(`${f} ${y}: unknown layout ${r.track} ${r.layout}`); }
  W('schedules/' + f, s); counts['schedule ' + f] = Object.keys(s).length; }
for (const [id, t] of Object.entries(tracks)) for (const [k, l] of Object.entries(t.layouts)) { if (![256, 512, 1024].includes(l.pts.length/2) || l.pts.some(v => !Number.isFinite(v))) errors.push(`bad shape ${id} ${k}`); if (!(l.km > 0)) errors.push(`no length ${id} ${k}`); }
W('drivers.json', compact); W('tracks.json', tracks); W('teams.json', J('teams.json')); W('rules.json', J('rules.json')); W('series_names.json', J('series_names.json'));
const laps = J('laptimes_formula.json'); for (const [k, v] of Object.entries(laps)) if (!(v > 40 && v < 700)) errors.push(`odd lap time ${k}: ${v}`);
W('laptimes_formula.json', laps); W('laptimes_stock.json', fs.existsSync('data/laptimes_stock.json') ? J('laptimes_stock.json') : { tracks: {}, model: [] });
W('manifest.json', { drivers: ids.size, tracks: Object.keys(tracks).length, counts });
if (errors.length) { console.error(`DATA CHECK FAILED: ${errors.length} problems\n` + errors.slice(0, 30).join('\n')); process.exit(1); }
console.log(`Data OK: ${ids.size} drivers, ${Object.keys(tracks).length} tracks, no missing links.`);
