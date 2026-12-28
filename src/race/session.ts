import type { RaceConfig } from '../sim/types'; import { Race, type Result } from '../sim/race'; import { theDb } from '../game/db'; import { clearLive, writeLive } from '../game/save';
/** A race in progress plus where to go when it is over. Everything here can be saved. */
export interface Session { cfg: RaceConfig; layout: string; meta: { kind: string; title: string; [k: string]: any }; race: Race; pts: number[]; started: boolean }
/** Extra cards for the race report, by kind of race. */
export const extras: Record<string, (res: Result[], s: Session) => Node | null> = {};
export const handlers: Record<string, (res: Result[], s: Session) => any> = {};
export function newSession(cfg: RaceConfig, layout: string, meta: Session['meta']): Session { const pts = theDb().tracks[cfg.trackId].layouts[layout].pts; return { cfg, layout, meta, pts, race: new Race(cfg, pts), started: false }; }
export function fromLive(l: any): Session { const pts = theDb().tracks[l.cfg.trackId].layouts[l.layout].pts, race = new Race(l.cfg, pts, l.state); race.planOf = l.plans; return { cfg: l.cfg, layout: l.layout, meta: l.meta, pts, race, started: l.started }; }
export const persist = (s: Session) => { const x = s.race.save(); return writeLive({ cfg: s.cfg, layout: s.layout, meta: s.meta, state: x.state, plans: x.plans, started: s.started }).catch(() => {}); };
export const forget = () => clearLive().catch(() => {});
