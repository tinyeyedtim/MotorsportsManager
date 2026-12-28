/** Auto prep: what a sensible team does by itself between races. Used by the Auto prep button, the start of a career and the career tests.
 *  It renews the people you have and fills empty places. It never swaps out somebody you chose. */
import * as C from './career'; import type { Career } from './career'; import { moveFund } from './purse'; import { BUILD, FLEET, ROLES, partsFor } from '../data/career';
export type Kind = 'start' | 'rebuild' | 'car' | 'tech' | 'build' | 'next' | 'sponsor' | 'driver' | 'staff' | 'loan' | 'note' | 'bad';
export interface Did { k: Kind; t: string }
const low = (c: Career) => Math.min(...C.forecast(c).map(f => f.m)); const short = (id: string) => C.last(C.nameOf(id));
/** Contracts are talked about from here on, as the office does. */
export const TALKS = 40;
/** The pay our own driver would say yes to, or 0 when they want out. */
export function renewWage(c: Career, id: string): number { const s = c.seats.find(x => x.id === id); if (!s) return 0; const x = { id, v: C.rate(c, id), free: true, wage: C.wageFor(c, id), fee: 0, age: C.ageOf(c, id) }; for (const k of [1, 1.1, 1.2, 1.35, 1.5]) if (C.interest(c, x, { wage: x.wage * k, years: 1, bonus: s.bonus, one: s.one }).score + 6 + (s.morale - 60) * .25 >= 100) return Math.round(x.wage * k); return 0; }
/** One week of management. `light` leaves money and a workshop slot for the player. */
export function prepWeek(c: Career, light = false): Did[] {
  const out: Did[] = [], did = (k: Kind, t: string) => { out.push({ k, t }); }, B = C.B(c), P = partsFor(c.series, c.year);
  // Sponsors first: they pay for the rest. Goals far above our own target only end in a goodbye letter.
  for (const s of C.offers(c).sort((a, b) => b.pay - a.pay)) if (C.addSponsor(c, s)) did('sponsor', s.name);
  if (c.money < 0 && !c.loan) { C.takeLoan(c); did('loan', 'Took the bank loan to stay out of the red'); }
  const fund = moveFund(c), free = () => Math.min(low(c) - B * .05, fund ? c.money - fund : Infinity); let room = free(); const spend = (cost: number, keep = 1) => { if (cost * keep > room || cost > c.money) return false; room -= cost; return true; };
  // The car has to finish races before it can win them, so worn parts may eat into the reserve.
  const worn = C.wornCost(c); if (worn > 0) { if (worn < room || (worn < c.money * .6 && low(c) - worn > 0)) { room -= worn; C.rebuildAll(c); did('rebuild', 'worn parts'); } else for (const p of P.filter(p => c.parts[p.k].w > .5).sort((a, b) => c.parts[b.k].w - c.parts[a.k].w)) { const cost = C.refresh$(c, p) * Math.max(.25, c.parts[p.k].w); if (cost < c.money * .5) { room -= cost; C.rebuild(c, p.k); did('rebuild', p.n.toLowerCase()); } } }
  for (const k in c.fleet) if (c.fleet[k].n < 1 && spend(C.chassisCost(c))) { C.buyCar(c, k); did('car', FLEET[k].toLowerCase()); }
  if (C.fillSeats(c)) did('staff', 'Filled the empty places');
  if (c.week >= TALKS || c.round >= C.cal(c).length) { for (const s of c.seats) if (s.until <= c.year) { const w = renewWage(c, s.id); if (w) { s.wage = w; s.until = c.year + 1; s.morale = Math.min(100, s.morale + 10); did('driver', short(s.id)); } else did('bad', `${short(s.id)} would not sign. Try talking in person`); } for (const s of c.staff) if (s.until <= c.year) { C.renewStaff(c, s); did('staff', `${s.name} (${ROLES[s.role].n.toLowerCase()}) stays`); } room = free(); }
  const max = light ? 1 : C.slots(c); while (c.projects.length < max) { const b = P.filter(p => !c.projects.some(q => q.k === p.k)).map(p => { const [a, z] = C.gainRange(c, p, 'perf'), cost = C.partCost(c, p, 'perf'); return { p, cost, v: (a + z) * Object.values(p.on).reduce((n, x) => n + x!, 0) / cost / C.partWeeks(c, p, 'perf') }; }).sort((a, z) => z.v - a.v)[0]; if (!b || !spend(b.cost)) break; C.startProject(c, b.p.k, 'perf'); did('start', b.p.n.toLowerCase()); }
  if (light) return out;
  for (const t of C.techList(c)) if (!c.tech[t.id] && spend(C.techCost(c), 1.4)) { C.startTech(c, t.id); did('tech', t.n); }
  for (const k of ['workshop', 'fab', 'engine', 'tunnel', 'pit']) if (!c.works.length && (c.build[k] ?? 0) < 3 && c.year >= BUILD[k].from && spend(C.buildCost(c, k), 1.6)) { C.startBuild(c, k); did('build', BUILD[k].n.toLowerCase()); }
  if (c.week > 34 && c.next < .8 && spend(C.nextCost(c), 1.5)) { C.investNext(c); did('next', 'Work on next year\'s car'); }
  return out;
}
/** The old crew did the winter work: a new boss arrives in the week of the first race. */
export function quickStart(c: Career): void { const keep = c.inbox.slice(); for (let i = 0; i < 30 && c.phase === 'run' && !C.raceWeek(c); i++) { prepWeek(c, true); C.advance(c, true); } prepWeek(c, true); c.inbox = [...c.inbox.filter(m => m.from === 'The series'), ...keep]; c.ledger = c.ledger.filter(l => l.w === c.week); }
