import type { Spec } from './eras';
export const SEG = 256;
/** Corner constants, fitted to known lap times by tests/track.test.ts. */
export const FIT = { win: 10, open: 1.05, add: 0, aero: .6, brake: 1, acc: 1, short: .66, long: .9 };
export interface Profile { v: Float32Array; rel: Float32Array; lap: number; curv: Float32Array; passSpots: Float32Array; demand: { power: number; downforce: number; grip: number; braking: number; tire: number }; topSpeed: number; corners: { at: number; v: number }[] }
/** Turns a centre line and a car spec into a speed trace. Lap time comes out of the physics, so every era gets its own. */
export function profile(pts: number[], km: number, bankDeg: number, s: Spec, kind: string): Profile {
  const n = pts.length / 2, scale = km * 1000 / 1e5, ds = km * 1000 / n, g = 9.81; const head = new Float32Array(n), curv = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; head[i] = Math.atan2((pts[j * 2 + 1] - pts[i * 2 + 1]) * scale, (pts[j * 2] - pts[i * 2]) * scale); }
  const raw = new Float32Array(n); for (let i = 0; i < n; i++) { let d = head[i] - head[(i + n - 1) % n]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; raw[i] = d / ds; }
  const w = Math.max(1, Math.round((kind === 'oval' ? 26 : kind === 'kart' ? 7 : FIT.win) / ds)); /* racing lines blend bends over a few car lengths, whatever the outline's detail */ for (let i = 0; i < n; i++) { let t = 0; for (let k = -w; k <= w; k++) t += raw[(i + k + n) % n]; curv[i] = t / (2 * w + 1); }
  const vmax = s.vmax / 3.6, v = new Float32Array(n), bank = bankDeg * Math.PI / 180, tb = Math.tan(bank), mean = 2 * Math.PI / (km * 1000), aero = s.aero * (kind === 'oval' ? 1 : FIT.aero), bk = kind === 'oval' ? 1 : FIT.brake, ac = kind === 'oval' ? 1 : FIT.acc;
  // Racing line opens a corner up. Tight corners gain the most.
  for (let i = 0; i < n; i++) { const c = Math.abs(curv[i]); const open = kind === 'oval' ? (km < 1.7 ? FIT.short : FIT.long) : FIT.open; const R = Math.min(5000, open / Math.max(c, 1e-5) + (kind === 'oval' ? 6 : FIT.add)); const b = c > mean * .7 ? tb : tb * .4; const m = Math.min(4.2, (s.mech + b) / Math.max(.25, 1 - s.mech * b)); const den = 1 - aero * g * R / 4823; v[i] = den <= .02 ? vmax : Math.min(vmax, Math.sqrt(m * g * R / den)); }
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < n * 2; k++) { const i = k % n, j = (i + 1) % n, a = ac * Math.max(0, Math.min((s.mech * .5 + s.aero * .25) * g, s.power / Math.max(v[i], 8) * (1 - (v[i] / vmax) ** 3))); v[j] = Math.min(v[j], Math.sqrt(v[i] ** 2 + 2 * a * ds)); }
    for (let k = n * 2; k > 0; k--) { const i = k % n, j = (i + n - 1) % n, a = bk * (s.mech * .85 + aero * .9 * (v[i] / 69.4) ** 2) * g; v[j] = Math.min(v[j], Math.sqrt(v[i] ** 2 + 2 * a * ds)); }
  }
  let lap = 0; for (let i = 0; i < n; i++) lap += ds / v[i];
  return summary(shrink(v), shrink(curv, true), lap, km, kind, s); }
/** The race runs on 256 steps a lap: speeds become the average over each step, bends keep their tightest point. */
function shrink(a: Float32Array, peak = false) { const k = a.length / SEG; if (k === 1) return a; const r = new Float32Array(SEG); for (let i = 0; i < SEG; i++) { let t = 0; for (let q = 0; q < k; q++) { const x = a[i * k + q]; if (peak) { if (Math.abs(x) > Math.abs(t)) t = x; } else t += 1 / x; } r[i] = peak ? t : k / t; } return r; }
function summary(v: Float32Array, curv: Float32Array, lap: number, km: number, kind: string, s: Spec): Profile { const n = SEG, ds = km * 1000 / n;
  const avg = km * 1000 / lap, rel = v.map(x => x / avg); const passSpots = new Float32Array(n), corners: { at: number; v: number }[] = [];
  let fast = 0, slow = 0, mid = 0, brake = 0; const top = Math.max(...v);
  for (let i = 0; i < n; i++) { const a = v[(i + n - 1) % n], b = v[(i + 1) % n]; if (v[i] < a && v[i] <= b && v[i] < top * .93) corners.push({ at: i / n, v: v[i] * 3.6 }); if (v[i] > top * .88) fast++; else if (v[i] < 38) slow++; else mid++; brake += Math.max(0, v[i] - v[(i + 1) % n]); }
  if (kind === 'oval') passSpots.fill(.75); else for (const c of corners) { const i0 = Math.round(c.at * n); let hi = c.v / 3.6; for (let k = 1; k < 40; k++) hi = Math.max(hi, v[(i0 - k + n) % n]); const drop = (hi - c.v / 3.6) / Math.min(40, top * .5); if (drop > .35) for (let k = 0; k < Math.max(3, 260 / ds); k++) passSpots[(i0 - k + n) % n] = Math.max(passSpots[(i0 - k + n) % n], Math.min(1.3, drop)); }
  const dem = { power: .25 + fast / n, downforce: .1 + mid / n * Math.min(1, s.aero), grip: .25 + slow / n, braking: .15 + brake / avg / 12, tire: .3 };
  const sum = dem.power + dem.downforce + dem.grip + dem.braking + dem.tire; (Object.keys(dem) as (keyof typeof dem)[]).forEach(k => dem[k] /= sum);
  return { v, rel, lap, curv, passSpots, demand: dem, topSpeed: top * 3.6, corners };
}
