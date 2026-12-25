import { Rng, clamp, hash } from './rng';
import { spec, type Spec } from './eras';
import { profile, SEG, type Profile } from './track';
import type { CarStats, Compound, Entry, Mode, Plan, RaceConfig, Stint } from './types';
import { TUNING } from '../data/tuning';
const T = TUNING.race;
export type Flag = 'green' | 'yellow' | 'vsc' | 'finished';
export type EventKind = 'pass' | 'pit' | 'out' | 'crash' | 'spin' | 'flag' | 'green' | 'weather' | 'stage' | 'lead' | 'fast' | 'penalty' | 'finish' | 'order' | 'repair' | 'driver';
export interface RaceEvent { t: number; lap: number; kind: EventKind; car?: number; other?: number; text: string; data?: any }
export interface CarState {
  i: number; prog: number; lap: number; pos: number; base: number; form: number; lapPace: number; lastLap: number; bestLap: number; lapStart: number; tire: string; wear: number; tireLaps: number; fuel: number; damage: number;
  mode: Mode; defend: boolean; yieldTo: number; out: boolean; outReason: string; outLap: number; pit: null | { phase: 'in' | 'stop' | 'out'; left: number; stop: number; total: number }; pitNext: boolean; nextTire: string; tires: 0 | 2 | 4; fuelAdd: number;
  stops: { lap: number; tire: string; time: number; tires: number; fuel: number; pos: number; posAfter?: number }[]; passing: number; passLeft: number; mode_: number; held: number; gapAhead: number; gapLead: number; led: number; stage: number; penalty: number; lat: number; compoundsUsed: string[]; startPos: number;
  morale: number; conf: number; spotRisk: number; spotLeft: number; stint: number; fatigue: number; laps: number[]; tireHist: string[]; posHist: number[]; finished: boolean; finishT: number; partsWear: number; drv?: number; nextDrv?: number; tired?: number[]; onLead: boolean; reaction: number; hurt: number;
}
export interface RaceState { t: number; flag: Flag; flagLeft: number; flagLaps: number; laps: number; cars: CarState[]; order: number[]; rng: number; wet: number; rain: number; forecast: { at: number; rain: number }[]; events: RaceEvent[]; leaderLap: number; stages: number[]; stageDone: number; yellows: number; yellowLaps: number; raceDist: number; finishedCount: number; started: boolean; fastest: number; fastestCar: number; pitOpen: boolean; restartAt: number; pendingStop: number; overtime: number; done: boolean; decided: number }
export interface Result { pos: number; id: string; laps: number; time: number; gap: string; retired: boolean; reason: string; led: number; stops: number; bestLap: number; start: number; stage: number; hurt: number; damage: number }

const DEM_KEYS = ['power', 'downforce', 'grip', 'braking', 'tire'] as const;
/** Car quality from 0 to 1 at this kind of track. */
export function carScore(c: CarStats, d: Profile['demand']): number { const v = { power: (c.power * 2 + (100 - c.drag)) / 3, downforce: c.downforce, grip: (c.grip * 2 + c.weight) / 3, braking: c.braking, tire: c.tireCare }; let s = 0; for (const k of DEM_KEYS) s += v[k] * d[k]; return s / 100; }
export function driverScore(e: Entry, cfg: { kind: string; dirt: boolean }): number { const k = e.skills; const env = cfg.dirt ? k.dirt : cfg.kind === 'oval' ? k.ovals : k.road; return (k.pace * .68 + env * .32) / 100; }

export class Race {
  sp: Spec; pr: Profile; comp: Record<string, Compound> = {}; rng: Rng; dt: number; basePace: number[] = []; s: RaceState; dry: Compound[]; fuelLap: number; onStop?: (car: number) => void;
  constructor(public cfg: RaceConfig, pts: number[], saved?: RaceState) {
    this.sp = spec(cfg.series, cfg.year, { kind: cfg.kind, km: cfg.km, dirt: cfg.dirt }); this.pr = profile(pts, cfg.km, cfg.bank, this.sp, cfg.kind); if (cfg.anchor) { const k = this.pr.lap / (cfg.anchor * .994); this.pr.lap /= k; this.pr.v = this.pr.v.map(x => x * k); this.pr.topSpeed *= k; }
    for (const c of this.sp.compounds) this.comp[c.key] = c; this.dry = this.sp.compounds.filter(c => !c.wet); this.dt = clamp(this.pr.lap / 90, .2, .5); this.fuelLap = this.sp.fuelKgKm * cfg.km;
    this.rng = new Rng(saved?.rng ?? cfg.seed); const cs = cfg.entries.map(e => carScore(e.car, this.pr.demand)), hi = Math.max(...cs, .55);
    this.basePace = cfg.entries.map((e, i) => (hi - cs[i]) / .5 * T.carSpread + (1 - driverScore(e, cfg)) * 1.7 * T.driverSpread + (1 - e.setup) * T.setupSpread + (e.cls ?? 0) * T.classGap);
    this.s = saved ?? this.fresh();
  }
  get lapsScale() { const k = this.cfg.fullLaps / this.cfg.laps; return this.cfg.series !== 'endurance' || k <= 1 ? k : clamp(this.sp.tankKg / this.fuelLap * Math.min(8, this.cfg.laps / 2.8) / this.cfg.laps, 1, k); }
  tankLaps() { return this.sp.tankKg / (this.fuelLap * this.lapsScale); }
  /** Laps until a tire reaches the cliff at normal pace. */
  tireLife(key: string, care = 60) { const c = this.comp[key]; return c.wear / this.cfg.km / this.lapsScale * (1 + (care - 60) / 250) / (.75 + this.pr.demand.tire * .8); }
  private fresh(): RaceState {
    const { cfg, sp } = this, n = cfg.entries.length, r = this.rng; const form = cfg.entries.map(() => r.norm() * T.formNoise);
    const q = cfg.entries.map((e, i) => ({ i, v: this.basePace[i] + form[i] * .6 + r.norm() * .0035 * (({ karting: 2, formula_3: 1.7, formula_2: 1.4 } as Record<string, number>)[cfg.series] ?? 1) * (1.4 - e.skills.consistency / 125) })); if (cfg.qualifyingDone) { const p = new Map(cfg.qualifyingDone.map((id, k) => [id, k])); q.forEach(x => x.v = p.get(cfg.entries[x.i].id) ?? 99 + x.i); }
    q.sort((a, b) => a.v - b.v); const fc: RaceState['forecast'] = []; let wet = 0;
    const roll = r.next(), w = cfg.weather === 'auto' ? (cfg.kind === 'oval' || cfg.series === 'dirt' ? 'dry' : roll < .74 ? 'dry' : roll < .9 ? 'mixed' : 'wet') : cfg.weather;
    if (w === 'wet') { fc.push({ at: 0, rain: r.range(.5, 1) }); if (r.chance(.5)) fc.push({ at: r.range(.4, .8), rain: 0 }); wet = .7; } else if (w === 'mixed') { const a = r.range(.12, .7); fc.push({ at: a, rain: r.range(.3, .95) }, { at: a + r.range(.12, .35), rain: 0 }); }
    const s: RaceState = { t: 0, flag: 'green', flagLeft: 0, flagLaps: 0, laps: cfg.laps, cars: [], order: q.map(x => x.i), rng: 0, wet, rain: w === 'wet' ? fc[0].rain : 0, forecast: fc, events: [], leaderLap: 0, stages: sp.stages ? [Math.round(cfg.laps * .25), Math.round(cfg.laps * .5)] : [], stageDone: 0, yellows: 0, yellowLaps: 0, raceDist: cfg.laps, finishedCount: 0, started: false, fastest: 1e9, fastestCar: -1, pitOpen: true, restartAt: 0, pendingStop: -1, overtime: 0, done: false, decided: 0 };
    const gap = (cfg.kind === 'oval' ? 5 : 8) / (cfg.km * 1000);
    for (let i = 0; i < n; i++) { const pos = s.order.indexOf(i); s.cars.push({ i, prog: -(pos + 1) * gap, lap: 0, pos: pos + 1, base: this.basePace[i], form: form[i], lapPace: 0, lastLap: 0, bestLap: 1e9, lapStart: 0, tire: '', wear: 0, tireLaps: 0, fuel: 0, damage: 0, mode: 'normal', defend: false, yieldTo: -1, out: false, outReason: '', outLap: 0, pit: null, pitNext: false, nextTire: '', tires: 4, fuelAdd: 0, stops: [], passing: -1, passLeft: 0, mode_: 0, held: 0, gapAhead: 9, gapLead: 0, led: 0, stage: 0, penalty: 0, lat: 0, compoundsUsed: [], startPos: pos + 1, morale: 0, conf: 0, spotRisk: 1, spotLeft: 0, stint: 0, fatigue: 0, laps: [], tireHist: [], posHist: [], finished: false, finishT: 0, partsWear: 0, onLead: false, reaction: r.norm(), hurt: 0 }); }
    this.s = s; const plans = this.plans();
    for (const c of s.cars) { const e = cfg.entries[c.i], k = plans.length > 1 ? (r.next() < .35 + e.strategist / 220 ? 0 : r.int(0, plans.length - 1)) : 0; const p = cfg.playerPlans[e.id] ?? plans[k]; this.setPlan(c.i, this.vary(p, r, e.player ? 0 : 2)); c.tire = s.wet > .45 ? 'wet' : s.wet > .2 && this.comp.inter ? 'inter' : this.plan(c.i)[0].tire; c.compoundsUsed.push(c.tire); c.fuel = this.stintFuel(c.i); this.newLap(c); }
    return s;
  }
  planOf: Record<number, Stint[]> = {}; /** Progress made in the current step, to time line crossings. */ private gain = .01;
  plan(i: number) { return this.planOf[i] ?? (this.planOf[i] = this.plans()[0].stints); }
  setPlan(i: number, st: Stint[]) { this.planOf[i] = st.map(x => ({ ...x })); }
  private vary(p: Plan, r: Rng, d: number): Stint[] { return p.stints.map((x, k) => ({ tire: x.tire, toLap: k === p.stints.length - 1 ? x.toLap : clamp(x.toLap + (d ? r.int(-d, d) : 0), 2, this.cfg.laps - 2) })); }
  private stintFuel(i: number) { const { sp } = this, ls = this.fuelLap * this.lapsScale, st = this.plan(i)[this.s.cars[i]?.stint ?? 0], from = this.s.cars[i]?.lap ?? 0; const use = 1 - (this.cfg.entries[i].car.fuelUse - 50) / 900; const need = (sp.refuel ? Math.min(this.s.laps + 1.2, (st?.toLap ?? this.s.laps) - from + (sp.stock ? 4 : 1.4)) : this.s.laps - from + 1.4) * ls * use * 1.02; return clamp(need, 0, sp.refuel ? sp.tankKg : 400); }
  /** Time for one stint, used by the planner and by rival teams. */
  stintTime(tire: string, laps: number, startFuelLaps: number): number { const c = this.comp[tire], L = this.pr.lap, life = this.tireLife(tire); let t = 0; for (let k = 0; k < laps; k++) t += L * (1 + c.pace) + this.wearLoss(k / life) * L + (startFuelLaps - k) * this.fuelLap * this.lapsScale * T.fuelPerKgKm * this.cfg.km * .5; return t; }
  wearLoss(w: number) { const s = this.sp.stock ? .028 : .017; return w * s + (w > 1 ? (w - 1) * .06 + (w - 1) ** 2 * .22 : 0); }
  stopTime(tires: number, fuel: number, series = this.cfg.series) { const sp = this.sp; const tt = tires >= 4 ? sp.stopTires : tires === 2 ? sp.stopTwo : 0; const ft = fuel > 0 ? fuel / sp.fuelRate + (sp.stock ? 1.2 : 2) : 0; return series === 'endurance' ? tt + ft + 6 : Math.max(tt, ft, 1.8); }
  private _plans?: Plan[];
  /** Sensible plans, quickest first. */
  plans(): Plan[] {
    if (this._plans) return this._plans; const { cfg, sp, dry } = this, L = cfg.laps, out: Plan[] = []; const tank = sp.refuel ? Math.max(3, Math.floor(this.tankLaps() - 1)) : 1e9;
    const lane = sp.laneLoss, minStops = Math.max(0, Math.ceil(L / tank) - 1); const maxStops = !sp.tireChange && !sp.refuel ? 0 : Math.max(minStops + 1, sp.stock ? Math.min(12, Math.ceil(L / this.tireLife(dry[0].key))) : 3);
    for (let n = minStops; n <= Math.min(maxStops, 24); n++) {
      const seqs: string[][] = []; if (dry.length === 1 || !sp.tireChange || n > 3) { for (const d of dry) seqs.push(Array(n + 1).fill(d.key)); } else { const rec = (a: string[]) => { if (a.length === n + 1) { seqs.push(a); return; } for (const d of dry) rec([...a, d.key]); }; rec([]); }
      let best: Plan | null = null;
      for (const q of seqs) { if (sp.mustTwo && sp.tireChange && n > 0 && new Set(q).size < 2) continue; if (sp.mustTwo && n === 0 && L > 5) continue; const lives = q.map(k => Math.min(this.tireLife(k), tank)), tot = lives.reduce((a, b) => a + b, 0); let at = 0; const st: Stint[] = q.map((k, i) => { at += L * lives[i] / tot; return { tire: k, toLap: i === n ? L : Math.max(i + 1, Math.round(at)) }; });
        let t = 0, from = 0; for (const x of st) { const len = x.toLap - from; t += this.stintTime(x.tire, len, sp.refuel ? len : L - from); from = x.toLap; } const f = sp.refuel ? L / (n + 1) * this.fuelLap * this.lapsScale : 0; t += n * (lane + this.stopTime(sp.tireChange ? 4 : 0, f));
        if (!best || t < best.estimate) best = { name: n === 0 ? 'No stop' : n === 1 ? 'One stop' : `${n} stops`, stints: st, estimate: t, risk: '' }; }
      if (best) out.push(best);
    }
    if (!out.length) out.push({ name: 'No stop', stints: [{ tire: dry[0].key, toLap: L }], estimate: this.stintTime(dry[0].key, L, L), risk: '' });
    out.sort((a, b) => a.estimate - b.estimate); const r = out.slice(0, 3).filter((p, i) => i === 0 || p.estimate < out[0].estimate + this.pr.lap * 1.4);
    r.forEach(p => { let from = 0, m = 0; for (const x of p.stints) { m = Math.max(m, (x.toLap - from) / this.tireLife(x.tire)); from = x.toLap; } p.risk = m > 1.05 ? 'Tires will be finished before you are' : p.stints.length > r[0].stints.length ? 'Needs clear track after each stop' : p.stints.length < r[0].stints.length ? 'Track position now, old tires later' : 'Balanced'; });
    return this._plans = r;
  }
  log(kind: EventKind, text: string, car?: number, other?: number, data?: any) { const s = this.s; s.events.push({ t: s.t, lap: s.leaderLap, kind, car, other, text, data }); if (s.events.length > 900) s.events.splice(0, 200); }
  nm(i: number) { return this.cfg.entries[i].name; }
  private newLap(c: CarState) { const e = this.cfg.entries[c.i], r = this.rng, k = e.skills; c.form = c.form * .985 + r.norm() * T.formDrift * (({ karting: 2.6, formula_3: 2.2, formula_2: 1.6 } as Record<string, number>)[this.cfg.series] ?? 1); const noise = r.norm() * T.lapNoise * (1.7 - k.consistency / 90) * (1 + this.s.wet); c.lapPace = c.base + c.form + noise + c.fatigue * .006 - c.conf * .0012; }
  /** Share of a lap lost right now, on top of the perfect lap. */
  loss(c: CarState): number {
    const s = this.s, t = this.comp[c.tire], e = this.cfg.entries[c.i], wet = s.wet; let v = c.lapPace + t.pace + this.wearLoss(c.wear) + c.fuel * T.fuelPerKgKm * this.cfg.km / this.pr.lap + c.damage * .05;
    if (t.wet === 0) v += wet * .06 + wet * wet * .22; else if (t.wet === 1) v += Math.abs(wet - .4) * .055 + (wet > .7 ? (wet - .7) * .25 : 0) + .012; else v += (1 - wet) * .055 + wet * .03; if (wet > .1) v += wet * (70 - e.skills.wet) / 100 * .05;
    v += c.mode === 'push' ? -T.pushGain : c.mode === 'fuel' ? T.saveFuelLoss : c.mode === 'tires' ? T.saveTireLoss : 0; if (c.defend) v += .002; if (c.spotLeft > 0) v += c.mode_; return v;
  }
  green() { return this.s.flag === 'green'; }
  private passSpot(p: number) { return this.pr.passSpots[Math.floor(((p % 1) + 1) % 1 * SEG)]; }
  step() {
    const s = this.s, { sp, pr, dt, cfg } = this, r = this.rng; if (s.done || s.pendingStop >= 0) return; s.t += dt; if (!s.started) { s.started = true; this.launch(); }
    const dist = s.leaderLap / s.laps, f = s.forecast; let rain = 0; for (const x of f) if (dist >= x.at) rain = x.rain; if (rain !== s.rain) { this.log('weather', rain > s.rain ? (rain > .6 ? 'Heavy rain has arrived.' : 'Rain is starting to fall.') : 'The rain has stopped. A dry line will come.'); s.rain = rain; }
    s.wet = clamp(s.wet + (s.rain > 0 ? s.rain * dt / 150 * this.lapsScale : -dt / 620 * this.lapsScale), 0, Math.max(s.rain, s.wet)); 
    const slow = s.flag === 'yellow' || s.flag === 'vsc', cars = s.cars, ord = s.order, n = ord.length; const lapGap = 1 / pr.lap; const minGap = (sp.stock ? .16 : .32) * lapGap;
    let ahead: CarState | null = null, lead: CarState | null = null;
    for (let k = 0; k < n; k++) {
      const c = cars[ord[k]]; if (c.out) continue; if (c.finished) { c.prog += dt * lapGap * .6; continue; } if (!lead) lead = c; const seg = Math.floor(((c.prog % 1) + 1) % 1 * SEG), rel = pr.rel[seg];
      if (c.pit) { this.pitStep(c, dt); continue; }
      let loss = this.loss(c); const a = ahead, gp = a ? a.prog - c.prog : 9; c.gapAhead = gp / lapGap; 
      if (a && !slow && gp > 0) { const g = c.gapAhead; if (g < 1.6 && sp.draft && cfg.kind === 'oval') loss -= T.draftGain * sp.draft * (1 - g / 1.6) * Math.min(1, rel); else if (g < 1.6 && sp.dirty) loss += T.dirtyAir * sp.dirty * (1 - g / 1.6) * (rel < 1.05 ? 1 : -.6); }
      let v = lapGap / (1 + loss) * rel; if (cfg.kind === 'oval') v = lapGap / (1 + loss) * (rel * .7 + .3);
      if (slow) { const first = c === lead; if (s.flag === 'vsc') v *= .66; else { const pace = lapGap * .5 * (.55 + .45 * rel); const q = a ? a.prog - c.prog : 9; v = first ? pace : q > minGap * 2.6 ? Math.min(v * .9, pace * 1.75) : pace * clamp((q - minGap * .8) / (minGap), 0, 1.05); } }
      if (c.passLeft > 0) { c.passLeft -= dt; const o = cars[c.passing]; if (!o || o.out || o.pit || c.passLeft <= 0) c.passing = -1; else { v *= 1.018; if (c.prog > o.prog + minGap * .7) { c.passing = -1; c.passLeft = 0; } } c.lat = c.lat * .8 + .2 * (c.i % 2 ? 1 : -1); } else c.lat *= .92;
      let np = c.prog + v * dt;
      if (a && !slow && c.passing !== a.i && gp >= 0 && np > a.prog - minGap) { if (s.t < s.restartAt + 4) np = Math.min(np, Math.max(c.prog, a.prog - minGap * .6)); else { c.held += dt; const la = this.loss(a), edge = la - loss + .0015; const spot = this.passSpot(c.prog); let p = 0; if (spot > 0 && c.held > .8) { const kc = cfg.entries[c.i].skills, ka = cfg.entries[a.i].skills; const fresh = c.lap <= 1 || s.t < s.restartAt + 45 ? 1.9 : 1; p = T.passBase * sp.pass * spot * clamp(.12 + edge * 75, .015, 2.6) * (.6 + kc.racecraft / 150) * (1.35 - ka.racecraft / 170) * (a.defend ? .55 : 1) * (c.mode === 'push' ? 1.2 : 1) * fresh; if (a.yieldTo === c.i) p = 5; }
            if (p && r.chance(p * dt)) { c.passing = a.i; c.passLeft = 7; c.held = 0; if (r.chance(.012 * T.accidentScale * (cfg.entries[c.i].skills.aggression / 60) * (1.4 - cfg.entries[c.i].skills.racecraft / 160) * c.spotRisk * (cfg.kind === 'street' ? 1.4 : 1))) this.contact(c, a); } else np = Math.min(np, Math.max(c.prog + v * dt * .4, a.prog - minGap)); } } else if (c.held > 0) c.held = Math.max(0, c.held - dt * .3);
      if (slow && s.flag === 'yellow' && a && np > a.prog - minGap * .5) np = Math.max(c.prog, a.prog - minGap * .5);
      if (c.spotLeft > 0) { c.spotLeft -= dt; if (c.spotLeft <= 0) { c.spotRisk = 1; c.mode_ = 0; } }
      this.gain = np - c.prog; c.prog = np; if (Math.floor(c.prog) > c.lap - 1 && c.prog >= 0) this.cross(c, k === 0 || c === lead); ahead = c;
    }
    for (let k = 1; k < n; k++) { const x = ord[k]; let j = k - 1; while (j >= 0 && this.key(cars[ord[j]]) < this.key(cars[x])) { const y = cars[ord[j]], z = cars[x]; if (!z.out && !z.finished && !y.out && !y.pit && !z.pit && s.flag === 'green' && z.lap > 0) this.log(j === 0 ? 'lead' : 'pass', j === 0 ? `${this.nm(z.i)} takes the lead from ${this.nm(y.i)}.` : `${this.nm(z.i)} passes ${this.nm(y.i)} for P${j + 1}.`, z.i, y.i); ord[j + 1] = ord[j]; j--; } ord[j + 1] = x; }
    const L = cars[ord[0]]; for (let k = 0; k < n; k++) { const c = cars[ord[k]]; c.pos = k + 1; if (!c.finished) c.gapLead = (L.prog - c.prog) * pr.lap; }
    if (s.flag === 'vsc') { s.flagLeft -= dt; if (s.flagLeft <= 0) { s.flag = 'green'; this.log('green', 'Virtual safety car ending. Racing again.'); } }
    if (cars.every(c => c.out || c.finished)) this.end();
  }
  private key(c: CarState) { return c.finished ? 1e6 - c.finishT / 1e5 + Math.floor(c.lap) * 1e3 : c.prog - (c.out ? 1e4 : 0); }
  private launch() { const { cfg, sp } = this, s = this.s; for (const c of s.cars) { const e = cfg.entries[c.i]; const rolling = cfg.kind === 'oval' || cfg.series === 'endurance'; const q = ((e.skills.starts - 60) / 40 + c.reaction * .5) * (rolling ? .15 : .45); c.prog += q * 7 / (cfg.km * 1000); c.fuel = Math.min(c.fuel, sp.refuel ? sp.tankKg : 999); } s.order.sort((a, b) => s.cars[b].prog - s.cars[a].prog); this.log('green', cfg.kind === 'oval' ? 'Green flag, green flag, green flag!' : 'Lights out. Away they go.'); }
  /** Player's start mini game result, -1 poor to 1 perfect. Call before the first step. */
  setStart(i: number, q: number) { this.s.cars[i].reaction = q * 1.6; }
  private pitStep(c: CarState, dt: number) { const p = c.pit!, s = this.s; p.left -= dt; const lane = p.phase === 'stop' ? 0 : .045 / (this.laneTime() / 2); c.prog += lane * dt; if (p.left > 0) { if (c.prog >= c.lap && c.prog >= 0 && Math.floor(c.prog) > c.lap - 1) this.cross(c, false); return; }
    if (p.phase === 'in') { p.phase = 'stop'; const e = this.cfg.entries[c.i]; const auto = this.autoStop(c); if (e.player && !this.cfg.autoPits) { p.left = auto; p.stop = auto; s.pendingStop = c.i; this.onStop?.(c.i); } else this.serve(c, auto); }
    else if (p.phase === 'stop') { p.phase = 'out'; p.left = this.laneTime() / 2; } else { c.pit = null; const st = c.stops[c.stops.length - 1]; if (st) st.posAfter = c.pos; if (c.prog >= 0 && Math.floor(c.prog) > c.lap - 1) this.cross(c, false); } }
  laneTime() { return this.sp.laneLoss + .09 * this.pr.lap; }
  /** A crew's own stop time, with normal random spread. */
  autoStop(c: CarState): number { const e = this.cfg.entries[c.i], r = this.rng; const add = Math.max(0, c.fuelAdd); const base = this.stopTime(c.tires, add); let t = base * (1 + (62 - e.crew) / 260 + r.norm() * this.sp.pitCrewSpread * .5 + (50 - e.car.pitAccess) / 900); if (r.chance(.02 * (1.6 - e.crew / 100))) t += base * r.range(.4, 1.3); return Math.max(t, base * .84) + c.penalty + (c.damage > .15 ? 4 + c.damage * 22 : 0); }
  /** Finishes a stop. Time is total seconds stationary; the UI passes the mini game result here. */
  serve(c: CarState, time: number) { const s = this.s, p = c.pit!; p.stop = time; p.left = time; p.total = time; const old = c.pos; if (c.tires > 0) { c.wear = c.tires === 2 ? c.wear * .45 : 0; c.tire = c.nextTire || c.tire; c.tireLaps = 0; if (!c.compoundsUsed.includes(c.tire)) c.compoundsUsed.push(c.tire); } c.fuel = Math.min(this.sp.refuel ? this.sp.tankKg : 999, c.fuel + Math.max(0, c.fuelAdd)); c.penalty = 0; if (c.damage > .15) c.damage *= .3; this.swapDriver(c); c.stops.push({ lap: c.lap, tire: c.tire, time, tires: c.tires, fuel: c.fuelAdd, pos: old }); c.pitNext = false; c.stint = Math.min(c.stint + 1, this.plan(c.i).length); s.pendingStop = -1; this.log('pit', `${this.nm(c.i)} stops: ${c.tires === 4 ? this.comp[c.tire].name.toLowerCase() + ' tires' : c.tires === 2 ? 'two tires' : 'fuel only'}, ${time.toFixed(1)} s.`, c.i, undefined, { time }); }
  /** Driver change at a 24-hour stop. Without orders the freshest quick driver gets in. */
  private swapDriver(c: CarState) { const e = this.cfg.entries[c.i]; if (!e.mates || e.mates.length < 2) return; const td = c.tired ??= e.mates.map(() => 0), now = c.drv ?? 0; let n = c.nextDrv ?? -1; if (n < 0) n = e.mates.map((m, j) => ({ j, v: m.skills.pace / 100 - Math.max(0, td[j] - .3) * .7 - (j === now ? .02 : 0) })).sort((a, b) => b.v - a.v)[0].j; c.nextDrv = undefined; if (n === now) return; const old = driverScore(e, this.cfg); c.drv = n; e.skills = e.mates[n].skills; e.name = e.mates[n].name; c.base += (old - driverScore(e, this.cfg)) * 1.7 * T.driverSpread; c.fatigue = Math.max(0, td[n] - .55); }
  resolveStop(time: number) { const i = this.s.pendingStop; if (i >= 0) this.serve(this.s.cars[i], time); }
  private enterPit(c: CarState) { c.pit = { phase: 'in', left: this.laneTime() / 2, stop: 0, total: 0 }; c.passing = -1; c.passLeft = 0; if (!c.nextTire) c.nextTire = this.plan(c.i)[Math.min(c.stint + 1, this.plan(c.i).length - 1)].tire; if (!this.sp.tireChange && this.s.wet < .25 && this.comp[c.tire].wet === 0 && c.damage < .15) c.tires = 0; const need = this.sp.refuel ? Math.max(0, this.nextFuel(c) - c.fuel) : 0; c.fuelAdd = need; }
  nextFuel(c: CarState) { const pl = this.plan(c.i), next = pl[Math.min(c.stint + 1, pl.length - 1)]; const to = next && next.toLap > c.lap ? next.toLap : this.s.laps; const left = this.s.laps - c.lap; const laps = this.sp.stock ? left + 4 : Math.min(left + 1.7, to - c.lap + 1.8); const use = 1 - (this.cfg.entries[c.i].car.fuelUse - 50) / 900; return clamp(laps * this.fuelLap * this.lapsScale * use * 1.015, 0, this.sp.tankKg); }
  fuelLaps(c: CarState) { const e = this.cfg.entries[c.i]; return c.fuel / (this.fuelLap * this.lapsScale * this.fuelMul(c, e, true)); }
  private fuelMul(c: CarState, e: Entry, plan = false) { return (c.mode === 'push' ? T.pushFuel : c.mode === 'fuel' ? T.saveFuelUse - (e.skills.fuelSave - 60) / 900 : 1) * (1 - (e.car.fuelUse - 50) / 900) * (plan || this.green() ? 1 : .45); }
  private cross(c: CarState, isLead: boolean) {
    const s = this.s, { cfg, sp } = this, r = this.rng, e = cfg.entries[c.i], k = e.skills; c.lap++; /* the line was crossed partway through this step */ const at = s.t - clamp((c.prog - c.lap + 1) / Math.max(1e-7, this.gain), 0, 1) * this.dt; if (c.lap === 1) { c.lapStart = at; this.newLap(c); c.posHist.push(c.pos); if (isLead && s.leaderLap < 1) s.leaderLap = 1; return; }
    const lt = at - c.lapStart; c.lapStart = at; c.lastLap = lt; c.laps.push(+lt.toFixed(2)); c.tireHist.push(c.tire); c.posHist.push(c.pos); if (lt < c.bestLap && this.green() && !c.pit) { c.bestLap = lt; if (lt < s.fastest) { if (s.fastestCar >= 0 && c.lap > 6 && s.fastestCar !== c.i) this.log('fast', `${this.nm(c.i)} sets the fastest lap.`, c.i); s.fastest = lt; s.fastestCar = c.i; } }
    const q = this.green() ? 1 : .35, sc = this.lapsScale; if (c.pos === 1) c.led++;
    c.fuel -= this.fuelLap * sc * this.fuelMul(c, e); const close = c.gapAhead < 1.4 && sp.dirty > .3 ? 1.08 : 1; const wetT = this.comp[c.tire].wet; c.wear += q * close * (c.mode === 'push' ? T.pushWear : c.mode === 'tires' ? T.saveTireWear : 1) * (1 - (e.car.tireCare - 50) / 400) / this.tireLife(c.tire, k.tireCare) * (wetT && s.wet < .2 ? 2.6 : 1) * r.range(.93, 1.07); c.tireLaps++;
    const rf = s.laps; c.partsWear += (c.mode === 'push' ? T.pushRisk : c.mode === 'normal' ? 1 : .75) * q / rf; c.fatigue = Math.max(0, c.partsWear - k.stamina / 110) * .8; if (e.mates) { const td = c.tired ??= e.mates.map(() => 0); td.forEach((v, j) => { td[j] = Math.max(0, v + (j === (c.drv ?? 0) ? 4.4 * (1.45 - k.stamina / 120) : -2.4) / rf); }); c.fatigue = Math.max(0, td[c.drv ?? 0] - .55); }
    if (c.fuel <= 0) return this.retire(c, 'Out of fuel');
    const pf = sp.mechFail * T.failureScale * (1.75 - e.car.reliability / 66) * (.55 + c.partsWear * .9) / rf * (c.mode === 'push' ? 1.45 : c.mode === 'normal' ? 1 : .8) * q; if (r.chance(clamp(pf, 0, .5))) { const w = cfg.year < 1990 ? ['Engine', 'Gearbox', 'Oil leak', 'Overheating', 'Clutch', 'Ignition', 'Suspension', 'Brakes', 'Fuel pump', 'Differential'] : cfg.year < 2014 || sp.stock ? ['Engine', 'Gearbox', 'Hydraulics', 'Electrical', 'Overheating', 'Suspension', 'Brakes', 'Clutch'] : ['Power unit', 'Hybrid system', 'Gearbox', 'Hydraulics', 'Electrical', 'Brakes', 'Cooling']; if (r.chance(.72)) return this.retire(c, r.pick(w)); c.damage = Math.min(.9, c.damage + r.range(.1, .4)); this.log('repair', `${this.nm(c.i)} is losing pace with a mechanical problem.`, c.i); }
    const pk = this.pack(c), pa = sp.accident * T.accidentScale / rf * (.45 + k.aggression / 110) * (1.75 - k.consistency / 80) * (1 + s.wet * 1.3 * (1.4 - k.wet / 110)) * (1 + pk * .32) * (c.wear > 1.05 ? 1.7 : 1) * (c.mode === 'push' ? 1.4 : 1) * (1 + c.fatigue * 2) * c.spotRisk * (s.t < s.restartAt + 90 || c.lap < 3 ? 2 : 1) * q * (wetT === 0 && s.wet > .35 ? 2.4 : 1); if (r.chance(clamp(pa, 0, .4))) { this.crash(c); if (c.out) return; }
    if (c.wear > 1.55 && r.chance((c.wear - 1.5) * .1)) { c.damage = Math.min(.9, c.damage + .25); c.wear += .5; c.pitNext = true; this.log('spin', `${this.nm(c.i)} has a tire failure and limps home.`, c.i); }
    if (isLead || c.lap > s.leaderLap) { s.leaderLap = Math.max(s.leaderLap, c.lap); this.leaderLap(c); if (s.done) return; }
    if (s.finishedCount > 0 || c.lap > s.laps) { c.finished = true; c.finishT = at + c.penalty; s.finishedCount++; if (c.pit) c.pit = null; if (s.finishedCount === 1) { s.flag = 'green'; this.log('finish', `${this.nm(c.i)} wins at ${cfg.trackName}.`, c.i); } return; }
    this.newLap(c); if (!e.player) this.aiMode(c); this.decide(c, e); if (c.pitNext && s.pitOpen && c.lap < s.laps + 1 && !c.pit) this.enterPit(c);
  }
  private pack(c: CarState) { const s = this.s, k = c.pos - 1; let n = 0; for (const d of [-3, -2, -1, 1, 2, 3]) { const o = s.cars[s.order[k + d]]; if (o && !o.out && Math.abs(o.prog - c.prog) * this.pr.lap < .9) n++; } return n * (this.sp.draft > 1 ? 1.3 : .6); }
  private aiMode(c: CarState) { const s = this.s, left = s.laps - c.lap + 1, need = this.fuelLaps(c); const pl = this.plan(c.i)[Math.min(c.stint, this.plan(c.i).length - 1)], toStop = this.sp.refuel && !this.sp.stock ? Math.min(left, pl.toLap - c.lap) : left; const tw = c.wear + toStop / this.tireLife(c.tire); if (this.sp.stock ? need < left && need > left * .88 : need < toStop) c.mode = 'fuel'; else if (tw > 1.12 && !this.sp.stock) c.mode = 'tires'; else if ((left < s.laps * .12 && c.gapAhead < 2.5) || (c.gapAhead < 1.2 && c.wear < .55 && this.rng.chance(.3))) c.mode = 'push'; else c.mode = 'normal'; c.defend = left < 6; }
  /** Rival pit choices. The player's car follows its plan unless told otherwise. */
  private decide(c: CarState, e: Entry) {
    const s = this.s, { sp } = this, left = s.laps - c.lap; if (left < 1 || c.pit) return; const pl = this.plan(c.i), cur = pl[Math.min(c.stint, pl.length - 1)], t = this.comp[c.tire], r = this.rng; const canStop = sp.tireChange || sp.refuel;
    if (s.wet > .5 && t.wet === 0 && left > 2) { if (r.chance(.55 + e.strategist / 250)) return this.call(c, s.wet > .72 || !this.comp.inter ? 'wet' : 'inter'); } else if (s.wet > .22 && t.wet === 0 && this.comp.inter && s.rain > 0 && left > 3 && r.chance(.2 + e.strategist / 300)) return this.call(c, 'inter'); else if (t.wet === 2 && s.wet < .5 && this.comp.inter && s.rain === 0 && s.wet > .25 && left > 6 && r.chance(.3)) return this.call(c, 'inter'); else if (t.wet && s.wet < .17 && s.rain === 0 && left > 2 && r.chance(.5 + e.strategist / 250)) return this.call(c, this.bestDry(left));
    if (c.damage > .22 && left > 4 && r.chance(.7)) return this.call(c, c.tire);
    if (!canStop) return; const fl = this.fuelLaps(c);
    if (sp.refuel && fl < 1.7 && left + 1 > fl) return this.call(c, this.nextT(c));
    if (sp.stock) { if (s.flag === 'yellow') return; const life = this.tireLife(c.tire, e.skills.tireCare); const win = this.tankLaps(); if ((c.wear > .92 && left > life * .25) || (fl < 2.6 && left + 1 > fl)) { this.call(c, c.tire); c.tires = left < win * .3 ? 2 : 4; if (left < win * .16) c.tires = 0; } else if (e.player && c.stint < pl.length - 1 && c.lap >= cur.toLap && c.tireLaps > 3) this.call(c, c.tire); return; }
    if (c.stint < pl.length - 1 && c.lap >= cur.toLap && !t.wet) return this.call(c, pl[c.stint + 1].tire);
    if (c.wear > 1.12 && left > this.tireLife(c.tire) * .22 && sp.tireChange) return this.call(c, t.wet ? c.tire : this.bestDry(left)); if (sp.mustTwo && !e.player && left === 3 && s.yellows >= 0 && this.needTwo(c)) return this.call(c, this.dry.find(d => !c.compoundsUsed.includes(d.key))!.key);
    // undercut: stop early when stuck behind a rival near the window
    if (!e.player && c.stint < pl.length - 1 && cur.toLap - c.lap <= Math.max(1, s.laps * .06) && c.gapAhead < 1.5 && r.chance(e.strategist / 260)) this.call(c, pl[c.stint + 1].tire);
  }
  needTwo(c: CarState) { return this.sp.mustTwo && !c.compoundsUsed.some(k => this.comp[k].wet) && c.compoundsUsed.length < 2; }
  bestDry(left: number) { let b = this.dry[0].key, bt = 1e9; for (const d of this.dry) { const t = this.stintTime(d.key, Math.max(1, Math.min(left, 60)), 0); if (t < bt) { bt = t; b = d.key; } } return b; }
  private nextT(c: CarState) { const pl = this.plan(c.i); return this.comp[c.tire].wet ? c.tire : pl[Math.min(c.stint + 1, pl.length - 1)].tire; }
  private call(c: CarState, tire: string) { if (c.pitNext) return; c.pitNext = true; c.nextTire = tire; c.tires = 4; }
  /** Player's box call. */
  callPit(i: number, tire: string, tires: 0 | 2 | 4 = 4) { const c = this.s.cars[i]; if (!c.out && !c.pit) { c.pitNext = true; c.nextTire = tire; c.tires = tires; } }
  cancelPit(i: number) { this.s.cars[i].pitNext = false; }
  private leaderLap(L: CarState) {
    const s = this.s, { sp } = this; if (s.flag === 'yellow') { s.yellowLaps++; s.flagLaps--; if (s.flagLaps === (sp.stock ? 2 : 1) && s.pitOpen === false) s.pitOpen = true; if (s.flagLaps <= 0) { s.flag = 'green'; s.restartAt = s.t; s.pitOpen = true; this.log('green', sp.stock ? 'Back to green. Double file into turn one.' : 'Safety car in this lap. Racing resumes.'); } else if (sp.stock && s.flagLaps >= 1) this.yellowStops(); }
    const st = s.stages[s.stageDone]; if (st && L.lap > st) { s.stageDone++; let p = 10; for (const i of s.order) { const c = s.cars[i]; if (p <= 0) break; if (!c.out) c.stage += p--; } this.log('stage', `Stage ${s.stageDone} goes to ${this.nm(s.order[0])}.`, s.order[0]); if (s.flag !== 'yellow') this.caution('Stage break', 3); }
    if (sp.overtime && s.flag === 'yellow' && L.lap >= s.laps && s.overtime < 3) { s.overtime++; s.laps = L.lap + 2; s.flagLaps = 1; this.log('flag', 'Overtime. Two laps to settle it.'); }
  }
  /** Stock car stops under yellow. */
  private yellowStops() { const s = this.s; if (s.decided === s.yellows) return; s.decided = s.yellows; const left = s.laps - s.leaderLap; for (const c of s.cars) { const e = this.cfg.entries[c.i]; if (c.out || c.pit || c.pitNext || (e.player && !this.cfg.autoPits)) continue; const life = this.tireLife(c.tire), fl = this.fuelLaps(c), r = this.rng; const want = c.wear * 1.6 + (fl < left ? .35 : 0) + (left < life * .12 ? -.75 : 0) + (c.pos < 6 && left < life * .3 ? -.3 : 0); if (want > .45 + r.range(-.2, .2) || c.damage > .15) { this.call(c, c.tire); c.tires = left < life * .3 && r.chance(.5) ? 2 : 4; } } }
  caution(why: string, laps?: number) { const s = this.s, { sp } = this; if (s.flag === 'yellow' || s.finishedCount || s.done) return; if (sp.stock || sp.safetyCar) { s.flag = 'yellow'; s.yellows++; const n = laps ?? (sp.stock ? Math.max(3, Math.min(7, Math.round(9 / this.cfg.km) + 2)) : 3); s.flagLaps = this.lapsScale > 2 ? Math.max(2, Math.round(n * .7)) : n; s.pitOpen = true; this.log('flag', sp.stock ? `Caution: ${why}.` : `Safety car: ${why}.`); if (sp.freePass) { const L = s.cars[s.order[0]]; const lucky = s.order.map(i => s.cars[i]).find(c => !c.out && L.prog - c.prog > 1); if (lucky) { lucky.prog += 1; lucky.lap += 1; this.log('flag', `${this.nm(lucky.i)} gets the free pass.`, lucky.i); } } if (!sp.stock) for (const c of s.cars) { const e = this.cfg.entries[c.i]; if (c.out || c.pit || (e.player && !this.cfg.autoPits)) continue; const pl = this.plan(c.i); if (c.stint < pl.length - 1 && c.lap > pl[c.stint].toLap * .6 && this.rng.chance(.35 + e.strategist / 180)) this.call(c, pl[c.stint + 1].tire); } } }
  private incident(c: CarState, severe: boolean, why: string) { const { sp } = this, s = this.s, r = this.rng; if (!this.green()) return; const p = (sp.stock ? (severe ? .92 : .5) : severe ? .5 : .08) * T.cautionScale; if (sp.stock || sp.safetyCar) { if (r.chance(p)) return this.caution(why); if (sp.vsc && severe && r.chance(.6)) { s.flag = 'vsc'; s.flagLeft = this.pr.lap * r.range(.5, 1.3); this.log('flag', `Virtual safety car: ${why}.`, c.i); } } }
  retire(c: CarState, why: string) { c.out = true; c.outReason = why; c.outLap = c.lap; c.pit = null; c.pitNext = false; this.log('out', `${this.nm(c.i)} is out: ${why.toLowerCase()}.`, c.i); if (this.rng.chance(this.sp.stock ? .16 : .1)) this.incident(c, false, `${this.nm(c.i)} stopped on track`); }
  private crash(c: CarState) { const r = this.rng, s = this.s, sev = r.next(); if (sev < .34) { c.prog -= r.range(3, 14) / this.pr.lap; this.log('spin', `${this.nm(c.i)} spins and rejoins.`, c.i); if (this.sp.stock) this.incident(c, false, `${this.nm(c.i)} spun`); return; }
    const hit: CarState[] = [c], reach = this.sp.draft > 1.5 ? 9 : this.sp.stock ? 4 : 2; if (r.chance(this.sp.stock ? .6 : .35)) for (let d = 1; d <= reach; d++) { const o = s.cars[s.order[c.pos - 1 + d]]; if (o && !o.out && !o.pit && Math.abs(o.prog - c.prog) * this.pr.lap < 1.3 && r.chance(this.sp.draft > 1.5 ? .55 : .4)) hit.push(o); }
    for (const o of hit) this.wreck(o, o === c ? sev : r.next() * .85); if (hit.length > 3) this.log('crash', `Big one! ${hit.length} cars caught up.`, c.i, undefined, { size: hit.length }); this.incident(c, true, hit.length > 1 ? `${hit.length} cars crash` : `${this.nm(c.i)} crashes`); }
  private wreck(o: CarState, sev: number) { const r = this.rng; if (sev > (this.sp.stock ? .6 : .5)) { if (sev > .93 && r.chance(.5)) o.hurt = r.int(1, 6); this.log('crash', `${this.nm(o.i)} crashes out.`, o.i); o.out = true; o.outReason = 'Crash'; o.outLap = o.lap; o.pit = null; o.damage = 1; } else { o.damage = Math.min(.9, o.damage + r.range(.12, .5)); o.prog -= r.range(2, 9) / this.pr.lap; o.pitNext = this.sp.tireChange && !this.cfg.entries[o.i].player ? true : o.pitNext; if (o.pitNext) o.nextTire = o.tire; this.log('spin', `${this.nm(o.i)} is damaged but still running.`, o.i); } }
  private contact(a: CarState, b: CarState) { const r = this.rng; if (r.chance(.5)) this.wreck(a, r.next()); if (r.chance(.5)) this.wreck(b, r.next()); this.incident(a, a.out || b.out, `${this.nm(a.i)} and ${this.nm(b.i)} touch`); }
  /** Spotter or engineer call result for a player car. */
  spot(i: number, q: 'good' | 'late' | 'missed' | 'wrong') { const c = this.s.cars[i], r = this.rng; const lap = this.pr.lap; c.spotLeft = 14; c.spotRisk = q === 'good' ? T.spotterOnTime : q === 'late' ? T.spotterLate : q === 'missed' ? T.spotterMissed : T.spotterWrong; const lose = q === 'good' ? 0 : q === 'late' ? r.range(.1, .3) : r.range(.3, .6); c.prog -= lose / lap; c.conf = clamp(c.conf + (q === 'good' ? .15 : -.25), -1, 1); if (q === 'wrong' && r.chance(.14)) { this.wreck(c, r.next() * .75); this.incident(c, c.out, `contact with ${this.nm(c.i)}`); } return lose; }
  setMode(i: number, m: Mode) { this.s.cars[i].mode = m; }
  private end() { const s = this.s; if (s.done) return; s.done = true; s.flag = 'finished'; for (const c of s.cars) if (this.cfg.series === 'formula_1' && !c.out && this.needTwo(c)) c.finishT += 30; const o = s.cars.slice().sort((a, b) => +a.out - +b.out || (a.out ? b.prog - a.prog : b.lap - a.lap || a.finishT - b.finishT)); s.order = o.map(c => c.i); o.forEach((c, i) => c.pos = i + 1); }
  /** Runs to the flag with no pictures. */
  run() { const max = this.pr.lap * this.cfg.laps * 4 / this.dt + 5000; let k = 0; while (!this.s.done && k++ < max) this.step(); if (!this.s.done) this.end(); return this.results(); }
  results(): Result[] { const s = this.s, w = s.cars[s.order[0]]; return s.order.map((i, k) => { const c = s.cars[i], down = w.lap - c.lap; return { pos: k + 1, id: this.cfg.entries[i].id, laps: Math.max(0, c.lap - 1), time: c.finishT, gap: k === 0 ? 'Winner' : c.out ? 'Out' : down > 0 ? `+${down} lap${down > 1 ? 's' : ''}` : `+${(c.finishT - w.finishT).toFixed(1)}`, retired: c.out, reason: c.outReason, led: c.led, stops: c.stops.length, bestLap: c.bestLap, start: c.startPos, stage: c.stage, hurt: c.hurt, damage: c.out && c.outReason === 'Crash' ? 1 : c.damage }; }); }
  save() { this.s.rng = this.rng.s; return { state: JSON.parse(JSON.stringify(this.s)) as RaceState, plans: JSON.parse(JSON.stringify(this.planOf)) }; }
}
export const raceSeed = (...p: (string | number)[]) => hash(...p);
