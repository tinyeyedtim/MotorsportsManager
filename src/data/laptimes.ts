import type { Db } from '../sim/field';
import type { SeriesKey } from '../sim/types';
import { at } from '../sim/eras';
/** Real benchmark laps: formula = best race lap per round, stock = best pole lap per track and year. Built by scripts, see CREDITS.md. */
export interface LapDb { formula: Record<string, number>; stock: Record<string, [number, number][]>; stockModel: [number, number][] }
type C = [number, number][];
// Approximate benchmark laps in seconds for races with no open per-year table.
const ENDURANCE: Record<string, C> = {
  'en-le-mans': [[1960, 244], [1963, 233], [1967, 204], [1971, 198.4], [1973, 219], [1978, 214], [1985, 205], [1989, 201], [1991, 215], [1999, 215], [2004, 214], [2008, 199.4], [2010, 199.1], [2017, 197.8], [2019, 197.3], [2021, 207.6], [2026, 207]],
  'en-nurburg': [[1970, 640], [1980, 595], [1990, 575], [2000, 540], [2010, 507], [2018, 498], [2023, 488], [2026, 490]],
  'en-daytona-beach': [[1962, 128], [1966, 118], [1970, 109], [1980, 107], [1985, 101], [1993, 94.5], [2003, 108], [2010, 101], [2017, 96.5], [2019, 94], [2026, 95]]
};
const F2: C = [[1960, 1.05], [1967, 1.06], [1975, 1.07], [1984, 1.09], [1990, 1.11], [2004, 1.17], [2010, 1.12], [2017, 1.14], [2026, 1.13]], F3: C = [[1960, 1.12], [1970, 1.14], [1984, 1.18], [1990, 1.2], [2004, 1.26], [2010, 1.2], [2026, 1.2]];
const STOCK: Partial<Record<SeriesKey, number>> = { stock_cup: 1, stock_second: 1.022, stock_truck: 1.045, stock_regional: 1.05 };
/** Best lap to expect at this track in this year, in seconds. Null when nothing real is known and the physics model stands alone. */
export function anchor(l: LapDb, db: Db, series: SeriesKey, year: number, track: string, layout: string, km: number): { lap: number; exact: boolean } | null {
  const y = Math.min(year, 2026); if (ENDURANCE[track]) return { lap: at(ENDURANCE[track], y), exact: false };
  if (series.startsWith('formula')) { const sch = db.schedules.formula_1; if (!sch) return null; let best: [number, number] | null = null; for (const yy in sch) { const gap = Math.abs(+yy - y); if (best && gap >= best[0]) continue; for (const r of sch[yy]) if (r.track === track && String(r.layout ?? 1) === String(layout)) { const v = l.formula[`${yy}-${r.round}`]; if (v) best = [gap, v * drift(+yy, y)]; } } return best && { lap: best[1] * (series === 'formula_2' ? at(F2, y) : series === 'formula_3' ? at(F3, y) : 1), exact: best[0] === 0 && series === 'formula_1' }; }
  const k = STOCK[series]; if (!k) return null; const id = `${track}:${km.toFixed(2)}`, a = l.stock[id]; if (!a?.length) return { lap: NaN, exact: false }; if (y < a[0][0] - 12 || y > a[a.length - 1][0] + 12) return { lap: NaN, exact: false }; return { lap: at(a, y) * k, exact: a.some(x => x[0] === y) && k === 1 };
}
/** Typical year-to-year pace change for the top formula, used when the nearest real lap is from another year. */
const PACE: C = [[1960, 1], [1967, .925], [1975, .865], [1982, .80], [1987, .78], [1993, .755], [2004, .69], [2009, .725], [2014, .74], [2020, .675], [2022, .695], [2026, .7]];
const drift = (from: number, to: number) => at(PACE, to) / at(PACE, from);
