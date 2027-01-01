/** Keeps the scenery beside a circuit believable: nothing on the road or in the pit lane, and no building standing inside another. No drawing in here, so tests can use it. */
import { M, type Geo } from './geo';
export interface Spotted { k: string; x: number; z: number; yaw: number; s: number }
/** Ground each piece covers at size 1: left, right, front, back. The road is at the front. A bank counts smaller, because grass banks may run into each other. */
const FOOT: Record<string, [number, number, number, number]> = { stand: [-10.4, 10.4, 0, 9.1], bleach: [-10, 10, 0, 7], tower3: [-8.6, 8.6, -.7, 9.5], bank: [-10.2, 10.2, 1, 17], pits: [-15.5, 15.5, -6.7, 6.7], house: [-4.9, 4.9, -5.2, 5.2], board: [-4.5, 4.5, -1, 1.7], marshal: [-1.7, 1.9, -.4, 1.9], tires: [-.7, .7, -.7, .7], flag: [-.3, .3, -.3, .3], lamp: [-.5, .5, -.5, .5] }, SMALL = [-2.6, 2.6, -1.4, 2.2] as const, TREES = new Set(['round', 'pine', 'snow', 'cactus']);
/** Who stays when two pieces want the same ground. Lower wins. */
const RANK: Record<string, number> = { pits: 1, tower3: 2, stand: 2, bleach: 2, bank: 2, board: 3, marshal: 3, house: 5 };
/** A gantry is built left to right, so it needs the heading of the road, not the direction away from it. */
export const across = (g: Geo, i: number) => { const n = ((Math.round(i) % M) + M) % M; return Math.atan2(-g.ny[n], g.nx[n]); };
/** Metres from a point to the middle of the road. Looks at the pieces between the points too: on a long lap those are 11 metres apart. */
export function toRoad(g: Geo, x: number, y: number): number { let d = 1e18; for (let i = 0, j = M - 1; i < M; j = i++) { const ax = g.x[j], ay = g.y[j], bx = g.x[i] - ax, by = g.y[i] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), u = ax + bx * t - x, v = ay + by * t - y, q = u * u + v * v; if (q < d) d = q; } return Math.sqrt(d); }
/** The middle of the pit lane every few metres, the same path the 3D view paints. */
export function pitPath(g: Geo): number[][] { const hw = g.w / 2, pl = Math.round(M * .045), st = Math.max(1, Math.round(3 / (g.len / M))), r: number[][] = []; for (let k = -pl; k <= pl; k += st) { const e = Math.min(1, (pl - Math.abs(k)) / (pl * .3)); r.push(g.at(k, g.side * (hw * .7 + e * (g.pitOff - hw * .7)))); } return r; }
/** Seats stand shoulder to shoulder, so two of them may share a seam. */ const SEATS = new Set(['stand', 'bleach', 'tower3', 'bank']);
interface Box { seat: boolean; cx: number; cz: number; ux: number; uz: number; hx: number; hz: number; r: number }
const boxOf = (t: Spotted, mark: string): Box => { const f = t.k === mark ? [-7.5, 7.5, -7.5, 7.5] : FOOT[t.k] ?? SMALL, c = Math.cos(t.yaw), s = Math.sin(t.yaw), mx = (f[0] + f[1]) / 2 * t.s, mz = (f[2] + f[3]) / 2 * t.s, hx = (f[1] - f[0]) / 2 * t.s, hz = (f[3] - f[2]) / 2 * t.s; return { seat: SEATS.has(t.k), cx: t.x + mx * c + mz * s, cz: t.z - mx * s + mz * c, ux: c, uz: -s, hx, hz, r: Math.hypot(hx, hz) }; };
const holds = (b: Box, x: number, z: number, m = 0) => { const dx = x - b.cx, dz = z - b.cz; return Math.abs(dx * b.ux + dz * b.uz) < b.hx + m && Math.abs(-dx * b.uz + dz * b.ux) < b.hz + m; };
/** True when two boxes share more than `slack` metres. */
const meet = (a: Box, b: Box, slack = a.seat && b.seat ? 3 : .8) => { const dx = b.cx - a.cx, dz = b.cz - a.cz; if (Math.hypot(dx, dz) > a.r + b.r) return false; for (const [ux, uz] of [[a.ux, a.uz], [-a.uz, a.ux], [b.ux, b.uz], [-b.uz, b.ux]]) { const e = (q: Box) => Math.abs(q.ux * ux + q.uz * uz) * q.hx + Math.abs(-q.uz * ux + q.ux * uz) * q.hz; if (Math.abs(dx * ux + dz * uz) > e(a) + e(b) - slack) return false; } return true; };
/** Returns the pieces that may stay, in the order they came. `mark` is the landmark's name. */
export function tidy<X extends Spotted>(things: X[], g: Geo, mark = ''): X[] {
  const hw = g.w / 2, pit = pitPath(g), pw = g.kind === 'kart' ? 2 : 3.8, edge = g.kind === 'kart' ? 1 : 1.6, keep = new Set<X>(), big: Box[] = [], rank = (t: X) => t.k === mark ? 0 : TREES.has(t.k) ? 9 : RANK[t.k] ?? 4;
  for (const [t] of things.map((t, i) => [t, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])) {
    if (t.k === 'gantry') { keep.add(t); continue; } const tree = TREES.has(t.k), d = toRoad(g, t.x, t.z);
    if (tree) { if (d > hw + 3 && !big.some(b => holds(b, t.x, t.z, 1.2)) && !pit.some(p => Math.hypot(p[0] - t.x, p[1] - t.z) < pw + 1.5)) keep.add(t); continue; }
    const b = boxOf(t, mark), pole = b.r < 1; if (d < hw + edge + b.r * 2) { let on = false; for (let i = 0; i <= 6 && !on; i++) for (let j = 0; j <= 3; j++) { const p = (i / 3 - 1) * b.hx, q = (j / 1.5 - 1) * b.hz; if (toRoad(g, b.cx + p * b.ux - q * b.uz, b.cz + p * b.uz + q * b.ux) < hw + edge) { on = true; break; } } if (on) continue; }
    if (pit.some(p => holds(b, p[0], p[1], pw))) continue; if (!pole && big.some(o => meet(b, o))) continue; keep.add(t); if (!pole) big.push(b);
  }
  return things.filter(t => keep.has(t));
}
