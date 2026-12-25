import rulesJson from '../../data/rules.json';
import type { Compound, SeriesKey } from './types';
const rules: any = rulesJson;
type Curve = [number, number][];
/** Straight-line blend between dated anchor values. */
export function at(c: Curve, y: number): number { if (y <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (y <= c[i][0]) { const [a, b] = c[i - 1], [d, e] = c[i]; return b + (e - b) * (y - a) / (d - a); } return c[c.length - 1][1]; }
export interface Spec {
  vmax: number; mech: number; aero: number; power: number; fuelKgKm: number; tankKg: number; mechFail: number; accident: number; pass: number; dirty: number; draft: number;
  compounds: Compound[]; refuel: boolean; tireChange: boolean; mustTwo: boolean; laneLoss: number; stopTires: number; stopTwo: number; fuelRate: number; field: number; raceKm: number;
  safetyCar: boolean; vsc: boolean; yellow: boolean; stages: boolean; overtime: boolean; freePass: boolean; pitLimit: boolean; pitCrewSpread: number; stock: boolean; radio: boolean;
}
const F = {
  vmax: [[1960, 262], [1965, 268], [1967, 292], [1976, 292], [1986, 335], [1995, 322], [2004, 350], [2010, 318], [2016, 345], [2021, 338], [2026, 345]] as Curve,
  mech: [[1960, 1.0], [1966, 1.15], [1971, 1.45], [1980, 1.7], [1990, 1.85], [1998, 1.75], [2004, 1.95], [2010, 1.9], [2020, 2.0], [2026, 1.95]] as Curve,
  aero: [[1967, 0], [1969, .35], [1976, .75], [1982, 1.7], [1983, 1.3], [1992, 2.1], [1998, 1.6], [2004, 2.5], [2009, 1.9], [2013, 2.0], [2014, 1.7], [2017, 2.6], [2020, 2.9], [2022, 2.5], [2025, 2.8], [2026, 2.2]] as Curve,
  power: [[1960, 330], [1961, 290], [1965, 340], [1967, 500], [1976, 560], [1986, 1080], [1989, 860], [1995, 850], [2004, 1120], [2006, 960], [2013, 930], [2014, 880], [2020, 1010], [2026, 1000]] as Curve,
  fuel: [[1960, .27], [1967, .38], [1976, .45], [1984, .53], [1993, .52], [2004, .5], [2013, .48], [2014, .33], [2026, .26]] as Curve,
  fail: [[1960, .55], [1970, .54], [1985, .56], [1990, .47], [1996, .38], [2004, .19], [2012, .08], [2020, .065], [2026, .1]] as Curve,
  acc: [[1960, .1], [1970, .13], [1990, .14], [2000, .13], [2010, .08], [2020, .055], [2026, .055]] as Curve,
  pass: [[1960, 1.25], [1968, 1.1], [1980, .9], [1995, .5], [2004, .38], [2010, .42], [2011, .8], [2021, .72], [2022, .95], [2026, 1.05]] as Curve,
  dirty: [[1960, 0], [1968, .15], [1980, .5], [1995, 1.1], [2008, 1.4], [2011, 1], [2021, 1.15], [2022, .75], [2026, .6]] as Curve,
  stop: [[1960, 34], [1970, 26], [1978, 16], [1984, 9.5], [1990, 6.8], [1993, 5.4], [1994, 6.4], [2009, 5.2], [2010, 3.7], [2015, 2.8], [2020, 2.5], [2026, 2.5]] as Curve
};
const S = {
  vmax: [[1960, 245], [1964, 275], [1969, 312], [1975, 300], [1987, 335], [1988, 315], [2004, 318], [2013, 322], [2019, 312], [2026, 310]] as Curve,
  mech: [[1960, .82], [1970, .98], [1985, 1.12], [2000, 1.25], [2013, 1.38], [2022, 1.42]] as Curve,
  power: [[1960, 175], [1970, 262], [1974, 235], [1990, 300], [2005, 370], [2014, 400], [2015, 345], [2019, 300], [2026, 305]] as Curve,
  fail: [[1960, .4], [1970, .36], [1985, .26], [1995, .12], [2005, .07], [2015, .04], [2026, .03]] as Curve,
  acc: [[1960, .06], [1985, .07], [2000, .085], [2015, .08], [2026, .085]] as Curve,
  stop: [[1960, 40], [1970, 27], [1980, 22], [1990, 17.5], [2000, 14.6], [2015, 13.4], [2021, 13.6], [2022, 11], [2026, 9.8]] as Curve
};
const C = (key: string, name: string, short: string, color: string, pace: number, life: number, wet = 0): Compound => ({ key, name, short, color, pace, wear: life, wet });
/** pace = share of a lap slower than the fastest dry tire. wear = km before the cliff. wet = 0 dry, 1 damp, 2 soaked. */
export function compounds(series: SeriesKey, y: number): Compound[] {
  const wet = C('wet', 'Wet', 'W', '#2e7bd6', .05, 260, 2), inter = C('inter', 'Intermediate', 'I', '#35a853', .022, 190, 1);
  if (series.startsWith('formula') || series === 'endurance') {
    if (series === 'endurance') return [C('hard', 'Hard', 'H', '#f4f4f4', .009, 480), C('medium', 'Medium', 'M', '#ffd12b', 0, 330), wet];
    if (y <= 1970) return [C('treaded', 'Treaded', 'T', '#d9b26a', 0, 760), { ...wet, name: 'Rain treaded', pace: .035, wear: 700 }];
    const k = series === 'formula_1' ? 1 : .62;
    if (y <= 1982) return [C('hard', 'Hard', 'H', '#f4f4f4', .008, 560), C('medium', 'Medium', 'M', '#ffd12b', .003, 420), C('soft', 'Soft', 'S', '#ff4b3e', 0, 250), { ...wet, wear: 420 }];
    if (y <= 1993) return [C('hard', 'Hard', 'H', '#f4f4f4', .0075, 330), C('medium', 'Medium', 'M', '#ffd12b', .003, 210), C('soft', 'Soft', 'S', '#ff4b3e', 0, 125), wet];
    if (y <= 2008) { const m = y === 2005 ? 2.6 : 1; return [C('hard', y >= 1998 ? 'Grooved hard' : 'Hard', 'H', '#f4f4f4', .004, 185 * m), C('soft', y >= 1998 ? 'Grooved soft' : 'Soft', 'S', '#ff4b3e', 0, 120 * m), inter, wet]; }
    return [C('hard', 'Hard', 'H', '#f4f4f4', .0085, 215 * k), C('medium', 'Medium', 'M', '#ffd12b', .004, 150 * k), C('soft', 'Soft', 'S', '#ff4b3e', 0, 92 * k), inter, wet];
  }
  if (series === 'karting') return [C('slick', 'Kart slick', 'K', '#ffd12b', 0, 120), { ...wet, wear: 80 }];
  if (series === 'dirt') return [C('hard', 'Hard dirt', 'H', '#f4f4f4', .004, 90), C('soft', 'Soft dirt', 'S', '#ff4b3e', 0, 45)];
  return [C('race', y < 1970 ? 'Treaded race' : 'Race slick', 'R', '#ffd12b', 0, y < 1980 ? 165 : 185), { ...wet, pace: .04 }];
}
const inR = (list: any[], y: number) => list.find(r => y >= r.from && y <= r.to) ?? list[list.length - 1];
export const isStock = (s: SeriesKey) => s.startsWith('stock');
export function spec(series: SeriesKey, year: number, track: { kind: string; km: number; dirt?: boolean }): Spec {
  const y = Math.min(year, 2026), oval = track.kind === 'oval', r = rules.formula_1, c = rules.stock_cup;
  const lane = (limit: boolean) => oval ? (limit ? 9 + track.km * 4.6 : 7 + track.km * 3.4) : limit ? 17.5 : 13;
  if (isStock(series) || series === 'dirt') {
    const k = ({ stock_cup: 1, stock_second: .965, stock_truck: .94, stock_regional: .92, dirt: 1 } as any)[series];
    const dirt = series === 'dirt', limit = y >= c.pit_speed_limit_from;
    return { vmax: at(S.vmax, y) * k * (dirt ? .72 : 1), mech: at(S.mech, y) * (track.dirt || dirt ? .68 : 1) * (dirt ? 1.15 : 1), aero: y < 1970 ? .02 : dirt ? .15 : .22, power: at(S.power, y) * k * (dirt ? 1.35 : 1),
      fuelKgKm: .36, tankKg: dirt ? 60 : y < 2007 ? 62 : 51, mechFail: at(S.fail, y) * (series === 'stock_cup' ? 1 : 1.15) * (dirt ? .3 : 1), accident: at(S.acc, y) * (dirt ? .8 : 1),
      pass: dirt ? 4.5 : oval ? 1.1 : .75, dirty: y < 1990 ? .25 : .7, draft: oval && track.km > 3.4 ? 2.4 : oval && track.km > 2.2 ? .7 : 0, compounds: compounds(series, y), refuel: !dirt, tireChange: !dirt, mustTwo: false,
      laneLoss: lane(limit), stopTires: at(S.stop, y) * (series === 'stock_cup' ? 1 : 1.12), stopTwo: at(S.stop, y) * .56, fuelRate: y < 1990 ? 4.2 : 5.4, field: dirt ? 24 : series === 'stock_regional' ? 30 : series === 'stock_truck' ? 34 : 40,
      raceKm: dirt ? 32 : series === 'stock_regional' ? 240 : 480, safetyCar: false, vsc: false, yellow: true, stages: !dirt && series !== 'stock_regional' && y >= c.stages_from, overtime: !dirt && y >= c.overtime_finish_from, freePass: y >= c.free_pass_from, pitLimit: limit, pitCrewSpread: .11, stock: true, radio: y >= 1980 };
  }
  if (series === 'karting') return { vmax: 112, mech: 1.55, aero: 0, power: 125, fuelKgKm: .06, tankKg: 9, mechFail: .06, accident: .08, pass: 6, dirty: 0, draft: .5, compounds: compounds(series, y), refuel: false, tireChange: false, mustTwo: false, laneLoss: 25, stopTires: 40, stopTwo: 25, fuelRate: 1, field: 20, raceKm: 20, safetyCar: false, vsc: false, yellow: false, stages: false, overtime: false, freePass: false, pitLimit: true, pitCrewSpread: .2, stock: false, radio: false };
  const q = ({ formula_1: [1, 1, 1], formula_2: [.94, .86, .72], formula_3: [.86, .76, .5], endurance: [.99, .74, .6] } as any)[series] ?? [1, 1, 1];
  const refuel = series === 'endurance' || (series === 'formula_1' && inR(r.refuelling, y).allowed), limit = y >= r.pit_speed_limit_from, f1 = series === 'formula_1';
  return { vmax: at(F.vmax, y) * q[0], mech: at(F.mech, y) * (.5 + .5 * q[1]) , aero: at(F.aero, y) * q[1], power: at(F.power, y) * q[2], fuelKgKm: at(F.fuel, y) * (f1 ? 1 : series === 'endurance' ? .95 : .7), tankKg: series === 'endurance' ? (y < 1975 ? 105 : 68) : y >= 1994 && y < 2010 ? 96 : 230,
    mechFail: at(F.fail, y) * (f1 ? 1 : series === 'endurance' ? .9 : .6), accident: at(F.acc, y) * (f1 ? 1 : 1.35), pass: at(F.pass, y) * (f1 ? 1 : 1.8), dirty: at(F.dirty, y) * q[1], draft: y < 1968 ? 1 : .3, compounds: compounds(series, y), refuel, tireChange: !(f1 && r.no_tyre_change_in_race.includes(year)) && !(series === 'formula_3'),
    mustTwo: f1 && y >= r.must_use_two_dry_compounds_from, laneLoss: lane(limit), stopTires: at(F.stop, y) * (f1 ? 1 : series === 'endurance' ? 4 : 1.7), stopTwo: 0, fuelRate: y < 1984 ? 5 : series === 'endurance' ? 2.2 : 9, field: f1 ? (y < 1980 ? 22 : y < 1996 ? 26 : y < 2010 ? 20 : y < 2013 ? 24 : 20) : series === 'endurance' ? 30 : 22,
    raceKm: f1 ? 305 : series === 'formula_2' ? 165 : series === 'formula_3' ? 100 : 5000, safetyCar: y >= r.safety_car_from, vsc: y >= r.virtual_safety_car_from, yellow: false, stages: false, overtime: false, freePass: false, pitLimit: limit, pitCrewSpread: .14, stock: false, radio: y >= 1985 };
}
export function pointsTable(series: SeriesKey, year: number, sprint = false): number[] {
  const y = Math.min(year, 2026);
  if (series === 'formula_1') return inR(sprint ? rules.formula_1.sprint : rules.formula_1.points, y).table;
  if (series === 'formula_2' || series === 'formula_3') return sprint ? rules[series].sprint : rules[series].feature;
  if (series === 'karting') return rules.karting.final;
  if (series === 'dirt') return rules.dirt.feature;
  if (series.startsWith('rally')) return inR(rules.rally.points, y).table;
  if (series === 'endurance') return [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  return inR(rules.stock_cup.points, y).table;
}
export interface Finish { id: string; pos: number; led: number; retired: boolean; stage: number; bestLap: boolean }
export function awardPoints(series: SeriesKey, year: number, fin: Finish[], sprint = false): Record<string, number> {
  const y = Math.min(year, 2026), t = pointsTable(series, year, sprint), out: Record<string, number> = {}, most = Math.max(0, ...fin.map(f => f.led)), b = isStock(series) ? inR(rules.stock_cup.points, y) : null;
  for (const f of fin) { let p = b || !f.retired ? t[f.pos - 1] ?? (b ? 1 : 0) : 0;
    if (b) { if (f.led > 0) p += b.lead_a_lap ?? 0; if (f.led === most && most > 0) p += b.most_laps_led ?? 0; if (f.pos === 1) p += b.win_bonus ?? 0; if (b.stage) p += f.stage; }
    const fl = rules.formula_1.fastest_lap_point; if (series === 'formula_1' && !sprint && f.bestLap && y >= fl.from && y <= fl.to && f.pos <= fl.top) p += 1;
    out[f.id] = p; }
  return out;
}
/** Title format for stock series: null, or how the last races work. */
export function titleFormat(series: SeriesKey, year: number): null | { kind: 'chase' | 'knockout'; drivers: number; races: number } {
  if (!isStock(series) || series === 'stock_regional') return null; const y = Math.min(year, 2026);
  if (series !== 'stock_cup') return y < 2016 ? null : y < 2026 ? { kind: 'knockout', drivers: series === 'stock_second' ? 12 : 10, races: 7 } : { kind: 'chase', drivers: series === 'stock_second' ? 12 : 10, races: series === 'stock_second' ? 9 : 7 };
  if (y < 2004) return null; if (y < 2014) return { kind: 'chase', drivers: y < 2007 ? 10 : y === 2013 ? 13 : 12, races: 10 };
  return y < 2026 ? { kind: 'knockout', drivers: 16, races: 10 } : { kind: 'chase', drivers: 16, races: 10 };
}
