import { clamp, lerp } from '../sim/rng';
import type { Race } from '../sim/race';
export const M = 2048;
/** Shape of one circuit in metres: centre line, normals, bends, racing line, widths and bridge. No drawing in here, so tests can use it. */
export class Geo {
  x = new Float32Array(M); y = new Float32Array(M); nx = new Float32Array(M); ny = new Float32Array(M); cv = new Float32Array(M); line = new Float32Array(M);
  /** Distance to the nearest other piece of road at each point, capped at 90 m. */
  room = new Float32Array(M).fill(90); w: number; car: number; side = 1; inner = 1; pitOff: number; len: number;
  constructor(pts: number[], public km: number, public kind: string, public bridge: [number, number] | null = null) {
    this.len = km * 1000; this.w = kind === 'kart' ? 7.5 : kind === 'oval' ? (km < 1.3 ? 18 : 21) : kind === 'street' ? 15.5 : 17; this.car = kind === 'kart' ? 3.7 : 6.6;
    const s = this.len / 1e5, n = pts.length / 2, k = M / n, g = (i: number, o: number) => pts[((i + n) % n) * 2 + o] * s, ds = this.len / M, J = (i: number) => (i + M) % M;
    for (let i = 0; i < M; i++) { const q = Math.floor(i / k), t = (i % k) / k; for (const [o, A] of [[0, this.x], [1, this.y]] as const) { const a = g(q - 1, o), b = g(q, o), c = g(q + 1, o), d = g(q + 2, o); A[i] = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); } }
    for (let i = 0; i < M; i++) { const dx = this.x[J(i + 1)] - this.x[J(i - 1)], dy = this.y[J(i + 1)] - this.y[J(i - 1)], l = Math.hypot(dx, dy) || 1; this.nx[i] = -dy / l; this.ny[i] = dx / l; }
    for (let i = 0; i < M; i++) { const a = J(i - 3), b = J(i + 3); this.cv[i] = (this.nx[a] * this.ny[b] - this.ny[a] * this.nx[b]) / (6 * ds); }
    const R = Math.max(4, Math.round((kind === 'oval' ? 60 : kind === 'kart' ? 14 : 38) / ds)); for (let i = 0; i < M; i++) { let t = 0, c = 0; for (let q = -R; q <= R; q += Math.max(1, R >> 2)) { t += clamp(this.cv[J(i + q)] * (kind === 'kart' ? 16 : 45), -1, 1); c++; } this.line[i] = t / c; }
    const T = 4; for (let i = 0; i < M; i += T) for (let j = i + T; j < M; j += T) { const d = Math.hypot(this.x[i] - this.x[j], this.y[i] - this.y[j]); if (d >= 90) continue; const arc = Math.min(j - i, M - j + i) * ds; if (arc < Math.max(kind === 'kart' ? 22 : 45, d * 2.4) || (this.nearBridge(i / M, 60) && this.nearBridge(j / M, 60))) continue; for (const q of [i, j]) for (let z = 0; z < T; z++) this.room[q + z] = Math.min(this.room[q + z], d); }
    let ar = 0; for (let i = 0; i < M; i += 8) { const j = J(i + 8); ar += this.x[i] * this.y[j] - this.x[j] * this.y[i]; } const inner = this.inner = Math.sign(ar) || 1;
    // The pit lane goes on the inside unless another piece of road is in the way.
    const hw = this.w / 2, pl = Math.round(M * .05); let best = -1; this.pitOff = hw + 12; const offs = kind === 'kart' ? [6, 4, 3.2] : [12, 9, 7]; find: for (const o of offs) for (const sd of [inner, -inner]) { let c = 90; for (let q = -pl; q <= pl; q += 8) { const [px, py] = this.at(q, sd * (hw + o)); for (let i = 0; i < M; i += 4) { if (Math.min(Math.abs(i - J(q)), M - Math.abs(i - J(q))) * ds < 60) continue; c = Math.min(c, Math.hypot(this.x[i] - px, this.y[i] - py)); } } if (c > best) { best = c; this.side = sd; this.pitOff = hw + o; } if (c > hw + 5) break find; }
  }
  nearBridge(f: number, m: number) { return !!this.bridge && this.bridge.some(b => { const d = Math.abs(f - b); return Math.min(d, 1 - d) * this.len < m; }); }
  /** 0 on the road that goes under the bridge, 1 everywhere else. */
  level(f: number) { if (!this.bridge) return 1; const d = Math.abs(f - this.bridge[0]); return Math.min(d, 1 - d) * this.len < 45 ? 0 : 1; }
  at(i: number, o: number): [number, number] { i = ((Math.round(i) % M) + M) % M; return [this.x[i] + this.nx[i] * o, this.y[i] + this.ny[i] * o]; }
  /** World position and heading at a lap share, `o` metres off the centre line. */
  point(p: number, o: number): [number, number, number] { const f = ((p % 1) + 1) % 1 * M, i = Math.floor(f) % M, j = (i + 1) % M, t = f - Math.floor(f), nx = lerp(this.nx[i], this.nx[j], t), ny = lerp(this.ny[i], this.ny[j], t); return [lerp(this.x[i], this.x[j], t) + nx * o, lerp(this.y[i], this.y[j], t) + ny * o, Math.atan2(-nx, ny)]; }
  ideal(p: number) { return this.line[Math.floor(((p % 1) + 1) % 1 * M) % M] * this.w * .27; }
}
export interface Spot { x: number; y: number; r: number; p: number; o: number; on: boolean }
/** True when two car-sized boxes touch. */
export function touch(a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }, L: number, W: number): boolean {
  const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy > L * L + W * W) return false; const c = Math.abs(Math.cos(a.r - b.r)), s = Math.abs(Math.sin(a.r - b.r)), h = (L + L * c + W * s) / 2, v = (W + L * s + W * c) / 2;
  for (const q of [a, b]) { const u = Math.cos(q.r), w = Math.sin(q.r); if (Math.abs(dx * u + dy * w) >= h || Math.abs(-dx * w + dy * u) >= v) return false; } return true;
}
/** Turns race positions into places on the road. The race says who is where. This makes sure no two cars ever share a piece of road:
 *  cars queue nose to tail in the slow corners, move to a free lane to pass, and never slide backwards or through each other. */
export class Placer {
  spots: Spot[]; prev: Float64Array; L: number; W: number; private t = -1; private half: number;
  constructor(public g: Geo, public race: Race) { this.prev = Float64Array.from(race.s.cars.map(c => c.prog)); this.spots = race.s.cars.map(c => ({ x: 0, y: 0, r: 0, p: c.prog, o: 0, on: false })); this.L = g.car * 1.07; this.W = g.car * .5; this.half = g.w / 2 - this.W * .56; }
  before() { const cs = this.race.s.cars; for (let i = 0; i < cs.length; i++) this.prev[i] = cs[i].prog; }
  private pitK(p: number) { const f = ((p % 1) + 1) % 1, d = Math.min(f, 1 - f); return clamp((.05 - d) / .014, 0, 1); }
  private set(s: Spot, p: number, o: number) { const [x, y, r] = this.g.point(p, o); s.x = x; s.y = y; s.r = r; s.p = p; s.o = o; }
  update(a: number) {
    const { g, race, L, W, half } = this, S = race.s, cs = S.cars, len = g.len, now = S.t + a * race.dt; if (now === this.t) return; const dt = this.t < 0 || now < this.t || now - this.t > 4 ? 0 : now - this.t, fresh = dt === 0; this.t = now;
    const act: number[] = [], want: number[] = [], minT = race.sp.stock ? .16 : .32, lap = race.pr.lap, D = W * 1.16, two = S.flag === 'yellow' && race.sp.stock && S.flagLaps <= 1;
    cs.forEach((c, i) => { want[i] = lerp(this.prev[i], c.prog, a); const s = this.spots[i], was = s.on; s.on = !c.out || S.leaderLap - c.outLap <= 1; if (s.on) act.push(i); if (s.on && !was && !fresh) s.p = NaN; });
    const frac = (p: number) => ((p % 1) + 1) % 1, ahead = (a: number, b: number) => { const d = frac(a - b); return (d > .5 ? d - 1 : d) * len; };
    // Order cars round the lap by where they were drawn, starting at the car with the most free road ahead of it.
    const ref = (i: number) => fresh || Number.isNaN(this.spots[i].p) ? want[i] : this.spots[i].p; let ord = act.slice().sort((i, j) => frac(ref(j)) - frac(ref(i))); if (ord.length > 1) { let b = 0, bg = -1; ord.forEach((i, k) => { const f = ord[(k + ord.length - 1) % ord.length], d = frac(ref(f) - ref(i)); if (d > bg) { bg = d; b = k; } }); ord = ord.slice(b).concat(ord.slice(0, b)); }
    const old = this.spots.map(s => ({ ...s })), done: number[] = [], bridge = (i: number, j: number) => !!g.bridge && g.nearBridge(frac(this.spots[i].p), 70) && g.nearBridge(frac(old[j].p), 70) && Math.abs(ahead(this.spots[i].p, old[j].p)) > 50;
    for (let k = 0; k < ord.length; k++) {
      const i = ord[k], c = cs[i], s = this.spots[i], wp = want[i], wasP = fresh || Number.isNaN(s.p) ? NaN : s.p; let ty: number, vy = g.kind === 'kart' ? 3.4 : 5;
      if (c.out) { let k = 0; for (const j of act) if (j !== i && cs[j].out && Math.abs(ahead(ref(j), ref(i))) < L * 1.3 && Math.abs(this.spots[j].o) > g.w / 2 && Math.abs(this.spots[j].o) >= Math.abs(s.o)) k++; ty = -g.side * (g.w / 2 + W * (1 + k * 1.4)); vy = 14; } else if (c.pit) { ty = 0; } else {
        const grid = !S.started || wp < .002; ty = grid ? (c.pos % 2 ? 1 : -1) * g.w * .22 : two ? (c.pos % 2 ? 1 : -1) * g.w * .2 : race.tac.lanes ? g.inner * (c.lane ? -1 : 1) * g.w * .19 : g.kind === 'oval' ? (i % 3 - 1) * D * 1.08 : g.ideal(wp);
        if (!grid) { let ti = 1e9, o = -1, back = -1; for (const j of ord) { if (j === i || Math.abs(old[j].o) > half + W || (cs[j].pit && Math.abs(old[j].o) > g.w / 2)) continue; const e = ahead(ref(j), ref(i)); if (e > -L * .4 && e < L * 2.6 && e < ti) { ti = e; o = j; } else if (e < 0 && e > -L * 1.5) back = j; }
          const go = (r: number, f: number) => { if (cs[f].out || cs[f].pit) return true; if (cs[r].out || cs[r].pit) return false; if (race.tac.lanes && cs[r].passing !== f && Math.abs(want[f] - want[r]) < .5) return false; const tg = ahead(want[f], want[r]) / len * lap; return tg < minT * .8 || cs[r].passing === f; }; const beside = (r: number, y: number) => { const my = this.spots[i].o; let q = Math.abs(my - y) > .4 ? Math.sign(my - y) : y > 0 ? -1 : 1; if (Math.abs(y + q * D) > half) q = -q; return clamp(y + q * D * 1.04, -half, half); };
          if (o >= 0 && go(i, o)) { ty = beside(o, old[o].o); vy *= 1.5; } else if (back >= 0 && go(back, i) && Math.abs(ty - old[back].o) < D) ty = beside(back, old[back].o); }
        ty = clamp(ty, -half, half);
      }
      const jump = Number.isNaN(wasP); let p = wp; if (!jump) { const back = ahead(wasP, wp); /* metres drawn ahead of where the race has it */ if (back > 0) p = wp + back / len; else { const mv = Math.max(0, (wp - this.prevWant(i, wp, dt)) * len) + (9 + clamp(-back * .25, 0, 45)) * dt; if (-back > mv + .01) p = wp + (back + mv) / len; } }
      const pitO = (q: number) => g.side * g.pitOff * (c.pit ? .62 + .38 * this.pitK(q) : 0); let o = jump ? ty : s.o + clamp(ty - s.o, -vy * dt, vy * dt); if (c.pit) { const q = pitO(p); o = jump ? q : s.o + clamp(q - s.o, -30 * dt, 30 * dt); }
      const hits = () => { for (const j of done) if (touch(s, this.spots[j], L, W * 1.04) && !bridge(i, j)) return true; if (!fresh) for (let z = k + 1; z < ord.length; z++) { const j = ord[z]; if (!Number.isNaN(old[j].p) && touch(s, old[j], L, W * 1.04) && !bridge(i, j)) return true; } return false; };
      // The spot a car had a moment ago is always clear, so it only ever moves to a clear spot ahead of that, or waits.
      const step = Math.min(.4, L * .06) / len, down = (lo: number, oo: number) => { for (let q = p, n = 0; n < 900; n++, q -= step) { if (q <= lo) q = lo; this.set(s, q, oo); if (!hits()) return true; if (q <= lo) return false; } return false; };
      if (jump) down(-1e9, o); else { const o0 = old[i].o, lo = Math.min(p, wasP); this.set(s, p, o); if (hits()) { let ok = false; for (const f of [.5, 0]) { this.set(s, p, lerp(o0, o, f)); if (!hits()) { ok = true; break; } } if (!ok && !down(lo, o) && !down(lo, o0)) this.set(s, wasP, o0); } }
      done.push(i);
    }
    this.last.set(want);
  }
  private last = new Float64Array(200); private prevWant(i: number, wp: number, dt: number) { const l = this.last[i]; return l === 0 || Math.abs(wp - l) > .5 ? wp - dt / this.race.pr.lap : l; }
}
