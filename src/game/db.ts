import { makeDb, type Db } from '../sim/field'; import type { LapDb } from '../data/laptimes'; import type { SeriesKey } from '../sim/types';
export interface GameDb extends Db { laps: LapDb }
let db: GameDb | null = null, wait: Promise<GameDb> | null = null;
export type Fetcher = (path: string) => Promise<any>;
const web: Fetcher = async p => { const r = await fetch(`${import.meta.env?.BASE_URL ?? './'}data/${p}.json`); if (!r.ok) throw new Error(`Could not load ${p} (${r.status})`); return r.json(); };
let get: Fetcher = web; export const useFetcher = (f: Fetcher) => { get = f; db = null; wait = null; };
export const theDb = () => { if (!db) throw new Error('Data is not loaded yet'); return db; };
export async function loadDb(): Promise<GameDb> { if (db) return db; return wait ??= (async () => { const [d, t, m, n, f, s] = await Promise.all(['drivers', 'tracks', 'teams', 'series_names', 'laptimes_formula', 'laptimes_stock'].map(x => get(x))); db = { ...makeDb(d, t, m, n), laps: { formula: f, stock: s.tracks, stockModel: s.model } }; return db; })().catch(e => { wait = null; throw e; }); }
const GRIDS = ['formula_1', 'stock_cup', 'stock_second', 'stock_truck'];
/** Loads the calendar and real lineups for the series asked for, only when needed. */
export async function need(...keys: SeriesKey[]) { const d = await loadDb(); const all = new Set<string>(keys); for (const k of keys) { if (k.startsWith('formula')) all.add('formula_1'); if (k === 'rally_national') { all.delete(k); all.add('rally'); } } await Promise.all([...all].flatMap(k => [d.schedules[k] ? null : get('schedules/' + k).then(j => { d.schedules[k] = j; }), !GRIDS.includes(k) || d.grids[k] ? null : get('grids/' + k).then(j => { d.grids[k] = j; })])); return d; }
export const seriesName = (s: SeriesKey) => theDb().names[s]?.name ?? s;
