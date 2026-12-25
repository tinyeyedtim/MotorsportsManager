// Checks every record in data/ and writes compact files for the game to public/data.
import fs from 'node:fs'; import path from 'node:path';
import { svgPathProperties } from 'svg-path-properties';
import { ROAD_POINTS, SHARED, OVALS } from './shapes.mjs';
const J = f => JSON.parse(fs.readFileSync(path.join('data', f), 'utf8'));
const out = 'public/data'; fs.mkdirSync(path.join(out, 'grids'), { recursive: true }); fs.mkdirSync(path.join(out, 'schedules'), { recursive: true });
// A few names in the source data were still too close to real teams, so they get a proper parody here.
const CLOSE = 'docs/too_close_names.json', TOO_CLOSE = fs.existsSync(CLOSE) ? JSON.parse(fs.readFileSync(CLOSE, 'utf8')) : {}; // the public copy of data/ already has them applied
const fix = t => { for (const [a, b] of Object.entries(TOO_CLOSE)) t = t.replaceAll(`"${a} Works"`, `"${b}"`).replaceAll(`"${a}"`, `"${b}"`); return t; };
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
const svgPts = {};
for (const t of road) { const L = {};
  for (const [k, v] of Object.entries(t.layouts)) {
    const f = path.join('data/tracks', v.svg); if (!fs.existsSync(f)) { errors.push('missing outline ' + f); continue; }
    const pp = new svgPathProperties(fs.readFileSync(f, 'utf8').match(/ d="([^"]+)"/)[1]); const len = pp.getTotalLength();
    let p = []; for (let i = 0; i < 900; i++) { const q = pp.getPointAtLength(len*i/900); p.push([q.x, q.y]); }
    p = smooth(resample(p), 1); if ((area(p) > 0) !== (t.direction === 'clockwise')) p.reverse();
    p = startOnStraight(p); svgPts[`${t.id}-${k}`] = p; L[k] = { km: v.length_km, turns: v.turns, pts: normalise(p).flat() };
  }
  tracks[t.id] = { name: t.name, place: t.country, kind: t.kind === 'street' ? 'street' : 'road', layouts: L };
}
const ISROAD = /road|street|roval|airfield/;
for (const t of us) { const isRoad = ISROAD.test(t.shape); let p, bank = 0;
  if (isRoad) { p = SHARED[t.id] ? svgPts[SHARED[t.id]] : ROAD_POINTS[t.id] && startOnStraight(smooth(resample(catmull(ROAD_POINTS[t.id])), 2)); if (!p) { errors.push('no shape for ' + t.id); continue; } }
  else { const o = oval(t.shape); if (!o) continue; bank = o.bank; p = resample(o.pts); }
  const mi = t.lengths_mi.length ? t.lengths_mi[t.lengths_mi.length-1] : 3.0;
  tracks[t.id] = { name: t.name, place: t.location, kind: isRoad ? (/street/.test(t.shape) ? 'street' : 'road') : 'oval', shape: t.shape, bank, layouts: { 1: { km: +(mi*1.609344).toFixed(3), turns: isRoad ? 12 : 4, pts: normalise(p).flat() } } };
}
const add = (id, name, place, kind, km, extra = {}) => { const src = ROAD_POINTS[id]; let p, bank = 0; if (src) p = startOnStraight(smooth(resample(catmull(src)), 2)); else { const o = oval(extra.shape); p = resample(o.pts); bank = o.bank; } tracks[id] = { name, place, kind, bank, ...extra, layouts: { 1: { km, turns: src ? src.length : 4, pts: normalise(p).flat() } } }; };
const kart = J('schedules/karting.json'); for (const r of kart.every_season) add(r.track, r.name, r.country, 'kart', 1.2);
const dirt = J('schedules/dirt.json'); for (const y of Object.values(dirt)) for (const r of y) if (!tracks[r.track]) add(r.track, r.name, r.location, 'oval', +(r.length_mi*1.609344).toFixed(3), { shape: r.length_mi >= .9 ? 'dirt mile' : r.name === 'Rossburg' ? 'high-banked dirt oval' : 'dirt oval', dirt: true });
add('en-le-mans', 'Le Mans', 'France', 'road', 13.626);
tracks['en-nurburg'] = { name: 'Nürburg', place: 'Germany', kind: 'road', bank: 0, layouts: { 1: { km: 25.378, turns: 170, pts: tracks['gp-nurburg'].layouts[1].pts } } };
tracks['en-daytona-beach'] = { ...tracks['ov-daytona-beach-road-course'], name: 'Daytona Beach' };

// The schedules know each oval's real length in each year. Add a layout for any length the track file lacks.
for (const f of ['stock_cup', 'stock_second', 'stock_truck', 'stock_regional']) for (const rows of Object.values(J(`schedules/${f}.json`))) for (const r of rows) { const t = tracks[r.track]; if (!t || !r.length_mi) continue; const km = +(r.length_mi * 1.609344).toFixed(3); if (Object.values(t.layouts).some(l => Math.abs(l.km / km - 1) < .015)) continue; const n = Object.keys(t.layouts).length + 1, base = t.layouts[1]; t.layouts[n] = { km, turns: base.turns, pts: base.pts }; }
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
for (const [id, t] of Object.entries(tracks)) for (const [k, l] of Object.entries(t.layouts)) { if (l.pts.length !== N*2 || l.pts.some(v => !Number.isFinite(v))) errors.push(`bad shape ${id} ${k}`); if (!(l.km > 0)) errors.push(`no length ${id} ${k}`); }
W('drivers.json', compact); W('tracks.json', tracks); W('teams.json', J('teams.json')); W('rules.json', J('rules.json')); W('series_names.json', J('series_names.json'));
const laps = J('laptimes_formula.json'); for (const [k, v] of Object.entries(laps)) if (!(v > 40 && v < 700)) errors.push(`odd lap time ${k}: ${v}`);
W('laptimes_formula.json', laps); W('laptimes_stock.json', fs.existsSync('data/laptimes_stock.json') ? J('laptimes_stock.json') : { tracks: {}, model: [] });
W('manifest.json', { drivers: ids.size, tracks: Object.keys(tracks).length, counts });
if (errors.length) { console.error(`DATA CHECK FAILED: ${errors.length} problems\n` + errors.slice(0, 30).join('\n')); process.exit(1); }
console.log(`Data OK: ${ids.size} drivers, ${Object.keys(tracks).length} tracks, no missing links.`);
