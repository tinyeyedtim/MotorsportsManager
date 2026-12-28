// @ts-nocheck
/** Makes the game's sounds and engines from numbers, with no recordings. Tim picked these on the sounds-to-choose page (December 28, 2026).
 *  Runs in worker.ts so nothing stutters. Every function returns samples at 44100 a second. */
const SR = 44100, TAU = Math.PI * 2, mk = s => new Float32Array(Math.ceil(s * SR));
const rnd = seed => { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Filter. f can be a number, or a function of time for sweeps.
function filt(x, type, f, q = .7) { const y = new Float32Array(x.length), mov = typeof f === 'function'; let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const set = fr => { const w = TAU * clamp(fr, 15, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; if (type === 'lp') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; } a1 = -2 * c / a0; a2 = (1 - al) / a0; };
  if (!mov) set(f); for (let i = 0; i < x.length; i++) { if (mov && i % 32 === 0) set(f(i / SR)); const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
const mix = (d, s, at = 0, g = 1) => { const o = Math.round(at * SR); for (let i = Math.max(0, -o); i < s.length && i + o < d.length; i++) d[i + o] += s[i] * g; return d; };
const shape = (x, fn) => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / SR); return x; };
const drive = (x, k) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); return x; };
const peak = x => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
/** Same loudness for every sound, then a hard stop below clipping, with short fades so nothing clicks. */
function done(x, loud = .16, pk = .85) { x = filt(x, 'hp', 32); let s = 0, n = 0; const p = peak(x) || 1; for (const v of x) if (Math.abs(v) > p * .05) { s += v * v; n++; } const g = Math.min(loud / Math.sqrt(s / (n || 1)), pk / p * 1.6); for (let i = 0; i < x.length; i++) { const v = x[i] * g; x[i] = Math.abs(v) < pk * .7 ? v : Math.sign(v) * (pk * .7 + pk * .3 * Math.tanh((Math.abs(v) - pk * .7) / (pk * .3))); } const e = Math.min(900, x.length >> 2); for (let i = 0; i < e; i++) x[x.length - 1 - i] *= i / e; return x; }
const noise = (s, seed = 7) => { const x = mk(s), r = rnd(seed); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; };
const decay = (d, a = .001) => t => Math.min(1, t / a) * Math.exp(-t / d);
/** Struck metal, wood or glass: a set of ringing notes. */
function ring(sec, f0, ratios, dec, seed = 3) { const x = mk(sec), r = rnd(seed); ratios.forEach((m, k) => { const f = f0 * m * (1 + (r() - .5) * .01), d = dec / (1 + k * .55), a = 1 / (1 + k * .4), ph = r() * TAU; if (f < SR * .45) for (let i = 0; i < x.length; i++) x[i] += Math.sin(ph + TAU * f * i / SR) * Math.exp(-i / SR / d) * a; }); return shape(x, t => Math.min(1, t / .0008)); }
const METAL = [1, 1.51, 2.32, 2.93, 4.16, 5.43, 6.79], STEEL = [1, 2.76, 5.4, 8.93], BELL = [.5, 1, 1.19, 1.5, 2, 2.74, 3.76];
/** Pitch sweep: sine by default, k > 0 makes it dirtier. */
function sweep(sec, f, env, k = 0) { const x = mk(sec); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += TAU * f(t) / SR; x[i] = Math.sin(p) * env(t); } return k ? drive(x, k) : x; }
/** Buzzy tone with soft corners, so high notes stay clean. */
function saw(sec, f, det = 0, seed = 1) { const x = mk(sec); let p = rnd(seed)(); for (let i = 0; i < x.length; i++) { const fr = (typeof f === 'function' ? f(i / SR) : f) * (1 + det), dt = fr / SR; p += dt; if (p >= 1) p -= 1; let v = 2 * p - 1; if (p < dt) { const u = p / dt; v -= u + u - u * u - 1; } else if (p > 1 - dt) { const u = (p - 1) / dt; v -= u * u + u + u + 1; } x[i] = v; } return x; }
/** Small, medium or big space around a sound. */
function room(x, size = .5, wet = .2, tail = 1) { const y = new Float32Array(x.length + Math.round(SR * tail)); const src = filt(x, 'hp', 160); for (const [n, m] of [[1116, 1], [1277, .97], [1422, .93], [1557, .9]]) { const D = Math.round(n * (.5 + size * 1.6)), b = new Float32Array(D), fb = (.66 + size * .2) * m; let lp = 0; for (let i = 0; i < y.length; i++) { const v = b[i % D]; lp += (v - lp) * .42; b[i % D] = (src[i] || 0) + lp * fb; y[i] += v * .3; } } for (const D of [225, 556]) { const b = new Float32Array(D); for (let i = 0; i < y.length; i++) { const v = b[i % D], w = y[i] + v * .5; b[i % D] = w; y[i] = v - w * .5; } } for (let i = 0; i < y.length; i++) y[i] = y[i] * wet + (x[i] || 0); return y; }

// ---------- engines ----------
// fire: when each cylinder fires within one cycle (0..1). bank: which exhaust side. turns: crank turns per cycle.
const even = n => Array.from({ length: n }, (_, i) => i / n);
const ENG = {
  stock: { fire: even(8), bank: [0, 1, 0, 0, 1, 0, 1, 1], idle: 1350, max: 9000, gears: 4, pipe: 1.5, tau: 1.15, dirt: 2.6, body: [95, 210, 520], top: 3800, crackle: 1 },
  dirt: { fire: even(8), bank: [0, 1, 0, 0, 1, 0, 1, 1], idle: 1500, max: 8400, gears: 1, pipe: .9, tau: .9, dirt: 3.2, body: [130, 330, 900], top: 5200, crackle: 1.3 },
  f60: { fire: even(8), bank: [0, 1, 0, 1, 0, 1, 0, 1], idle: 1900, max: 9600, gears: 5, pipe: 1.0, tau: .7, dirt: 1.7, body: [170, 480, 1100], top: 4800, crackle: .9 },
  f70: { fire: even(8), bank: [0, 1, 0, 1, 0, 1, 0, 1], idle: 2100, max: 11200, gears: 5, pipe: .8, tau: .55, dirt: 2.2, body: [210, 620, 1500], top: 6200, crackle: .8 },
  f80: { fire: [0, .125, .333, .458, .667, .792], bank: [0, 1, 0, 1, 0, 1], idle: 2300, max: 11800, gears: 6, pipe: .7, tau: .8, dirt: 2.3, body: [180, 480, 1150], top: 3700, crackle: 1.6, turbo: 1 },
  f90: { fire: even(10), bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], idle: 3600, max: 17800, gears: 7, pipe: .5, tau: .26, dirt: 1.9, body: [380, 1250, 2900], top: 9500, crackle: .5 },
  f06: { fire: even(8), bank: [0, 1, 0, 1, 0, 1, 0, 1], idle: 3800, max: 18000, gears: 7, pipe: .46, tau: .3, dirt: 2.3, body: [330, 1000, 2500], top: 8800, crackle: .7 },
  f14: { fire: [0, .125, .333, .458, .667, .792], bank: [0, 1, 0, 1, 0, 1], idle: 3400, max: 12200, gears: 8, pipe: .75, tau: .6, dirt: 1.7, body: [190, 520, 1000], top: 3600, crackle: .9, turbo: .55, whine: 1 },
  kart: { fire: [0], bank: [0], turns: 1, idle: 3200, max: 14800, gears: 1, pipe: .55, tau: .55, dirt: 3, body: [420, 980, 2100], top: 6200, crackle: .3 },
  rally: { fire: even(4), bank: [0, 0, 0, 0], idle: 2100, max: 7800, gears: 6, pipe: 1.0, tau: .95, dirt: 2.8, body: [140, 420, 980], top: 4600, crackle: 2.6, turbo: .9 },
  gt: { fire: even(6), bank: [0, 1, 0, 1, 0, 1], idle: 1700, max: 9200, gears: 6, pipe: .8, tau: .6, dirt: 2, body: [180, 560, 1350], top: 6400, crackle: 1 }
};
/** The test drive: idle, a blip, up through the gears, flat out, then brake down again. Returns speed 0..1, revs and pedal. */
function lap(e, sec) { const g = e.gears; return t => { let x, thr, gear, rev;
    if (t < 1.15) { const b = Math.exp(-(((t - .62) / .13) ** 2)); return { rev: .0 + b * .45, thr: .1 + b * .9, cut: 0, x: 0 }; }
    const up = sec - 1.15 - 2.5, u = t - 1.15; if (g === 1) { const k = u < up ? 1 - Math.exp(-u / (up * .42)) : .91 - (u - up) * .27; const lift = u > up * .55 && u < up * .68; return { rev: clamp(.12 + k * .92 - (lift ? .1 : 0), 0, 1), thr: u > up || lift ? .08 : 1, cut: 0, x: k }; }
    if (u < up) { const s = Math.pow(u / up, .72) * g; gear = Math.min(g - 1, Math.floor(s)); const f = gear === g - 1 && s >= g ? 1 : s - gear, lo = gear ? .5 + .22 * gear / g : .1; rev = lo + (1 - lo) * Math.pow(f, .75); const cut = gear && f < .07 ? 1 : 0; return { rev: rev + (cut ? .06 : 0), thr: cut ? .1 : 1, cut, x: s / g }; }
    const d = (u - up) / 2.5 * Math.min(4, g - .5), n = Math.floor(d), f = d - n; return { rev: clamp(.93 - n * .05 - f * .38, .08, 1), thr: f < .14 && n ? .75 : .05, cut: 0, x: 1 - d / g }; }; }
/** v: 'raw' = standing at the fence, 'fat' = comic book big, 'soft' = from the driver's seat, easy to hear for a whole race. */
function engine(kind, v = 'raw', sec = 8, path) { const e = ENG[kind], out = mk(sec), L = mk(sec), Rr = mk(sec), r = rnd(kind.length * 977 + kind.charCodeAt(1)), at = path || lap(e, sec), n = e.fire.length, turns = e.turns || 2;
  const fat = v === 'fat', soft = v === 'soft', amp = e.fire.map(() => 1 + (r() - .5) * (fat ? .5 : .3)); let cyc = 0, rpm = e.idle, thr = .1, spool = 0, k = 0, wh = 0, tp = 0, pops = 0; const live = []; const tauK = e.tau * (fat ? 1.35 : soft ? 1.5 : 1) / 1000, air = mk(sec), extra = mk(sec);
  for (let i = 0; i < out.length; i++) { const t = i / SR; let s = i % 16 ? null : at(t); if (s) { engine.s = s; } s = engine.s; const goal = e.idle + (e.max - e.idle) * s.rev; rpm += (goal - rpm) * (s.cut ? .004 : .0016); rpm *= 1 + (r() - .5) * .0004; thr += (s.thr - thr) * .003; spool += ((thr > .5 ? .35 + .65 * rpm / e.max : .1) - spool) * (thr > .5 ? .00005 : .00016);
    const step = rpm / 60 / turns / SR; cyc += step; while (true) { const c = Math.floor(k / n), when = c + e.fire[k % n]; if (when > cyc) break; const late = (cyc - when) / step / SR, load = .22 + .78 * thr, a = amp[k % n] * load * (1 + (r() - .5) * (.12 + .5 * (1 - thr))); live.push([t - late, a, e.bank[k % n]]); if (thr < .3 && rpm > e.max * .42 && r() < .022 * e.crackle * (fat ? 2.2 : soft ? .35 : 1)) { live.push([t - late + .001, 2.2 + r() * 2, e.bank[k % n]]); pops = 1; } k++; }
    let a = 0, b = 0; for (let j = live.length - 1; j >= 0; j--) { const d = (t - live[j][0]) / tauK; if (d > 9) { live.splice(j, 1); continue; } if (d < 0) continue; const p = live[j][1] * d * Math.exp(1 - d) * (1 - d * .28); if (live[j][2]) b += p; else a += p; }
    L[i] = a; Rr[i] = b; pops *= .9994; air[i] = (r() * 2 - 1) * (.05 + .22 * Math.min(1.5, Math.abs(a + b)) + pops * .5) * (.3 + .7 * thr);
    if (e.turbo) { tp += TAU * (2400 + 6200 * spool) / SR; extra[i] += (Math.sin(tp) * .05 + (r() * 2 - 1) * .045) * spool * spool * e.turbo * (soft ? 1.3 : 1); } if (e.whine) { wh += TAU * (rpm / 60 * 7.3) / SR; extra[i] += Math.sin(wh) * .035 * e.whine * (.4 + thr); } }
  // Exhaust pipes: the pulse bounces back up the pipe. The two sides have slightly different lengths.
  const pipe = (x, m) => { const D = Math.max(20, Math.round(e.pipe * m * 2 / 343 * SR)), y = new Float32Array(x.length); let lp = 0; for (let i = 0; i < x.length; i++) { const b = i >= D ? y[i - D] : 0; lp += (b - lp) * .45; y[i] = x[i] - lp * .52; } return y; };
  const pa = pipe(L, 1), pb = pipe(Rr, 1.13), src = mk(sec); for (let i = 0; i < src.length; i++) src[i] = pa[i] + pb[i] * (n > 1 ? .72 : 1) + air[i];
  mix(out, src, 0, .55); e.body.forEach((f, i) => mix(out, filt(src, 'bp', f * (fat ? .8 : 1), 1.3), 0, [1.1, 1, .8][i] * (fat && i === 0 ? 1.8 : soft && i === 2 ? .4 : 1))); drive(out, e.dirt * (fat ? 1.5 : soft ? .7 : 1) * .5); mix(out, extra, 0, soft ? 1.4 : 1.1);
  let y = filt(out, 'lp', e.top * (fat ? .85 : soft ? .36 : 1), .6); // Phone speakers play nothing below about 300 Hz, so the growl also needs a strong middle.
  y = mix(y, filt(out, 'bp', clamp(e.top * .22, 800, 1700), .8), 0, fat ? 3.4 : soft ? 1.6 : 1); if (fat) y = drive(mix(y, filt(y, 'lp', 160, 1.1), 0, .35), 1.3); if (path) return y; return done(room(y, soft ? .1 : .45, soft ? .06 : .16, .5), soft ? .13 : .17); }
/** A car going by: loudness, brightness and the pitch drop all come from distance. */
function passby(kind, sec = 4.2, speed = 78, far = 9) { const e = ENG[kind], src = engine(kind, 'raw', sec + 1, t => ({ rev: .93 + Math.sin(t * 5) * .004, thr: 1, cut: 0 })), y = mk(sec), mid = sec * .5; for (let i = 0; i < y.length; i++) { const t = i / SR, d = Math.hypot((t - mid) * speed, far), p = (t + .6 - d / 343) * SR, j = Math.floor(p); if (j >= 0 && j + 1 < src.length) y[i] = (src[j] + (src[j + 1] - src[j]) * (p - j)) * far / d; } return filt(y, 'lp', t => 1200 + 9000 * far / Math.hypot((t - mid) * speed, far)); }

// ---------- effects ----------
const pluck = (f, sec, bright = .6, seed = 1, sus = .996) => { const x = mk(sec), N = SR / f, D = Math.floor(N - .5), fr = N - .5 - D, b = new Float32Array(D + 2), r = rnd(seed * 31); let lp = 0; for (let i = 0; i < b.length; i++) { lp += ((r() * 2 - 1) - lp) * bright; b[i] = lp; } const L = b.length; let prev = 0, w = 0; for (let i = 0; i < x.length; i++) { const a = b[(w + L - D) % L], c = b[(w + L - D - 1) % L], v = a + (c - a) * fr; x[i] = v; b[w] = (v + prev) * .5 * sus; prev = v; w = (w + 1) % L; } return x; };
const thump = (f = 90, d = .12, k = 1.5) => sweep(d * 5, t => f * (.55 + 1.3 * Math.exp(-t / .018)), decay(d), k);
const puff = (sec, f, q, d, type = 'bp', seed = 5) => shape(filt(noise(sec, seed), type, f, q), decay(d));
const crunch = (sec, seed, rate, lo, hi) => { const x = mk(sec), r = rnd(seed); let t = 0; while (t < sec) { const s = puff(.09, lo + r() * (hi - lo), 1.5, .006 + r() * .03, 'bp', 9 + Math.floor(r() * 999)); mix(x, s, t, (.3 + r()) * Math.exp(-t / (sec * .4))); t += (.2 + r()) / rate * (1 + t * 2); } return x; };
const reed = (sec, fs, f, env) => { const x = mk(sec); fs.forEach((m, i) => mix(x, saw(sec, t => f(t) * m, 0, i + 1), 0, 1 / fs.length)); return shape(x, env); };
const hold = (sec, a = .02, r = .06) => t => clamp(t / a, 0, 1) * clamp((sec - t) / r, 0, 1);
const crowd = (sec, seed, env, wild) => { const x = mk(sec), r = rnd(seed); for (let v = 0; v < 26; v++) { const f0 = 130 + r() * 260, a = r() * 6, b = 2 + r() * 5, vo = saw(sec, t => f0 * (1 + .12 * Math.sin(a + t * b) + .16 * Math.min(1, t * 1.5) * wild), 0, v + 2), m = 550 + r() * 650, y = mix(filt(vo, 'bp', m, 4), filt(vo, 'bp', m * 2.1, 5), 0, .5); mix(x, shape(y, t => (.5 + .5 * Math.sin(a * 3 + t * b * .7))), 0, .5); } mix(x, filt(noise(sec, seed + 1), 'bp', 900, .6), 0, 1.1); mix(x, filt(noise(sec, seed + 2), 'bp', 2300, .8), 0, .5); return shape(x, env); };
const whistle = (sec, f, env, warble = 26) => mix(sweep(sec, t => f * (1 + .035 * Math.sin(TAU * warble * t)), t => env(t) * (.75 + .25 * Math.sin(TAU * warble * t))), shape(filt(noise(sec, 3), 'bp', f, 7), env), 0, .7);
const gun = (sec, rate, body, seed, whirr = 1) => { const x = mk(sec + .2), r = rnd(seed); let t = .03, i = 0; mix(x, shape(filt(noise(sec, seed), 'bp', 3400, .9), hold(sec, .015, .05)), 0, .4); mix(x, filt(shape(saw(sec, u => 170 + 330 * Math.min(1, u / .09)), hold(sec)), 'bp', 1300, 1.2), 0, .55 * whirr); while (t < sec - .05) { mix(x, ring(.07, body * (1 + (r() - .5) * .05), METAL, .012, ++i), t, .55 + r() * .3); mix(x, puff(.03, 2600, 1, .004, 'bp', i + 40), t, .8); t += (1 / rate) * (.93 + r() * .14); } mix(x, puff(.14, 5200, .7, .04), sec, .55); return x; };
const strum = (f, sec, k = 5, ds = [0, 7, 12]) => { const x = mk(sec); ds.forEach((d, i) => mix(x, pluck(f * 2 ** (d / 12), sec, .7, i + 2), i * .006, .5)); return filt(filt(drive(x, k), 'lp', 3600), 'hp', 90); };
const FX = {
  tap: () => mix(ring(.08, 1900, STEEL, .009), ring(.08, 1250, STEEL, .012, 8), .032, .7),
  good: () => { const b = (f, s) => filt(reed(s, [1, 1.005, .5, 1.26, 1.5], () => f, hold(s, .03, .07)), 'lp', t => 700 + 3800 * Math.min(1, t / .05), 1); return room(mix(mix(mk(.75), b(311, .13), 0), b(415, .45), .15), .4, .2, .3); },
  bad: () => mix(mix(thump(80, .1, 2), ring(.5, 310, METAL, .07), .01, .4), ring(.4, 420, METAL, .05, 5), .13, .28),
  gun: () => room(gun(.42, 34, 950, 4), .2, .12, .2),
  wrench: () => { const x = mk(.45); for (let i = 0; i < 7; i++) mix(x, mix(ring(.05, 2300, STEEL, .007, i + 1), puff(.03, 3600, 2, .004), 0, .7), i * .045 + (i > 3 ? .04 : 0), .7); return x; },
  fuel: () => { const x = mk(1.3), r = rnd(5); for (let i = 0; i < 13; i++) { const f = 190 + r() * 260; mix(x, sweep(.14, t => f * (1 + 3.4 * t), decay(.04, .012)), i * .088 + r() * .03, .5 + r() * .5); } return mix(x, shape(filt(noise(1.3, 4), 'bp', 700, .8), hold(1.3, .1, .3)), 0, .3); },
  radio: () => { const x = mk(.42); mix(x, ring(.04, 2100, STEEL, .006), 0, .7); mix(x, shape(noise(.16, 6), hold(.16, .004, .02)), .02, .5); mix(x, sweep(.12, () => 1240, hold(.12, .004, .01)), .2, .5); return drive(filt(filt(x, 'hp', 500), 'lp', 3000), 2.4); },
  crash: () => { const x = mk(1.9); mix(x, thump(48, .28, 4), 0, 1.7); mix(x, ring(1.8, 118, METAL, .42), 0, 1); mix(x, ring(1.4, 331, METAL, .26, 9), .008, .5); mix(x, puff(.4, 2400, .6, .05), 0, 1.4); return room(drive(x, 1.6), .7, .24, 1); },
  crowd: () => { const x = crowd(3, 42, t => clamp(t / .22, 0, 1) * clamp((3 - t) / 1.6, 0, 1), 1.6); [[.5, 2300], [1.1, 2750], [1.6, 2050]].forEach(([t, f]) => mix(x, sweep(.38, u => f * (1 + .35 * Math.sin(u * 9)), hold(.38, .03, .1)), t, .28)); return room(x, .7, .16, .7); },
  lights: () => filt(shape(mix(sweep(.32, () => 392, () => .8), sweep(.32, () => 784, () => .25)), hold(.32, .005, .12)), 'lp', 2400),
  go: () => mix(shape(mix(sweep(.75, () => 784, () => .8), sweep(.75, () => 1568, () => .3)), hold(.75, .005, .3)), thump(75, .1, 2), 0, .7),
  flag: () => room(mix(mix(mk(.75), whistle(.16, 2850, hold(.16, .015, .03)), 0), whistle(.4, 2850, hold(.4, .015, .06)), .22), .5, .12, .4),
  lock: () => { const s = 1.1; return shape(mix(filt(noise(s, 5), 'bp', t => 1500 - 500 * t, 2.2), filt(saw(s, t => 720 * (1 + .04 * Math.sin(t * 140))), 'bp', 1450, 6), 0, .5), t => clamp(t / .03, 0, 1) * clamp((s - t) / .3, 0, 1) * (.6 + .4 * Math.sin(t * 190))); },
  backfire: () => { const x = mk(1); [[0, 1], [.09, .55], [.15, .8], [.31, .5]].forEach(([t, a], i) => { mix(x, thump(105 + i * 14, .035, 4), t, a); mix(x, puff(.14, 1500, .6, .018, 'bp', i + 3), t, a * 2); }); return room(drive(x, 1.8), .6, .22, .7); },
  rub: () => { const s = .8, x = mk(s); mix(x, thump(95, .06, 2.5), 0, 1.1); mix(x, shape(filt(noise(s, 14), 'bp', t => 1900 + 700 * Math.sin(t * 19), 2.4), t => Math.exp(-t / .22) * (.55 + .45 * Math.sin(t * 160))), 0, 1.2); mix(x, crunch(.6, 31, 45, 600, 2600), 0, .6); return drive(x, 1.4); },
  sling: () => { const s = 1.05, bell = t => Math.exp(-(((t - .6) / .19) ** 2)); return mix(shape(filt(noise(s, 5), 'bp', t => 320 + 2900 * bell(t), 1.4), t => bell(t) + .08 * clamp(t * 4, 0, 1)), sweep(s, t => 60 + 130 * bell(t), t => bell(t) * .45), 0, 1); },
  slam: () => room(mix(mix(thump(66, .13, 3.2), puff(.2, 1200, .5, .025), 0, 1.6), strum(82.4, .8, 9), .015, .55), .4, .16, .4),
  jack: () => { const x = mk(.45), up = t => clamp(t / .02, 0, 1) * clamp((.18 - t) / .01, 0, 1); mix(x, shape(filt(noise(.18, 4), 'bp', t => 700 + 17000 * t, 3), up), 0, 1.3); mix(x, ring(.25, 1480, STEEL, .04), .18, .7); mix(x, sweep(.15, t => 140 * (.6 + 1.2 * Math.exp(-t / .015)), decay(.03), 2), .18, .9); return x; },
  horn: () => { const x = mk(.5), b = () => { const y = mk(.13); [1, 1.26].forEach((m, i) => mix(y, saw(.13, () => 415 * m, 0, i + 1), 0, .5)); return filt(drive(shape(y, t => clamp(t / .01, 0, 1) * clamp((.13 - t) / .05, 0, 1)), 2), 'bp', 1500, .8); }; mix(x, b(), 0); mix(x, b(), .19); return x; },
  passStock: () => passby('stock'), passF90: () => passby('f90', 3.6, 88, 8)
};
export const FX_NAMES = Object.keys(FX);
export const makeFx = k => done(FX[k](), k === 'tap' ? .1 : .17);

// ---------- engines for driving ----------
export const engineSpec = k => ({ idle: ENG[k].idle, max: ENG[k].max, gears: ENG[k].gears });
/** How high each loop revs, 0 = idle, 1 = flat out. The game blends between neighbors. */
export const REVS = [.1, .3, .5, .72, .95];
/** One steady engine note that loops without a seam. */
export function engineLoop(kind, rev, sec = .8) { const x = room(engine(kind, 'fat', sec + .5, () => ({ rev, thr: 1, cut: 0 })), .4, .1, 0), a = Math.round(.35 * SR), f = Math.round(.1 * SR), n = Math.round(sec * SR), y = x.slice(a, a + n); for (let i = 0; i < f; i++) { const w = i / f; y[i] = x[a + i] * Math.sqrt(w) + x[a + n + i] * Math.sqrt(1 - w); } let s = 0; for (const v of y) s += v * v; const g = .2 / Math.sqrt(s / n); for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] * g); return y; }
