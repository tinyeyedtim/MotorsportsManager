/** The rules of the spotter game: three lanes, moving cars, and one question. Where is there room? */
export interface LaneCar { lane: -1 | 0 | 1; /** Car lengths ahead of us, minus is behind. */ y: number; /** Lengths gained on us each second. */ v: number; who: number }
export type Verdict = 'good' | 'late' | 'wrong';
/** Seconds a lane change takes, and how close two cars can be before they touch. */
export const MOVE = 1, TOUCH = 1.15, ROOM = 3;
const at = (c: LaneCar, t: number) => c.y + c.v * t;
export const blocker = (cars: LaneCar[], lane: number, t: number) => cars.find(c => c.lane === lane && Math.abs(at(c, t)) < TOUCH);
/** What happens if we move to a lane at time t. */
export function judge(cars: LaneCar[], lane: number, t: number, until: number): { v: Verdict; car?: LaneCar; why: 'hit' | 'stuck' | 'clear' | 'patient' | 'safe' } {
  if (!lane) { for (let q = 0; q <= until; q += .1) for (const l of [-1, 1]) if (judge(cars, l, q, until).v === 'good') return { v: 'late', why: 'safe' }; return { v: 'good', why: 'patient' }; }
  for (let q = t + MOVE * .4; q <= t + MOVE * 1.5; q += .05) { const c = blocker(cars, lane, q); if (c) return { v: 'wrong', car: c, why: 'hit' }; }
  const slow = cars.find(c => c.lane === lane && at(c, t + MOVE) > 0 && at(c, t + MOVE) < ROOM && c.v <= .2); return slow ? { v: 'late', car: slow, why: 'stuck' } : { v: 'good', why: 'clear' };
}
/** Deals a situation. `rival` is ahead (1) or behind (-1) in our own lane. */
export function deal(rival: 1 | -1, r: () => number = Math.random): LaneCar[] {
  const s = (r() < .5 ? -1 : 1) as -1 | 1, o = -s as -1 | 1, j = (a: number, b: number) => a + r() * (b - a), me: LaneCar = { lane: 0, y: rival * 1.9, v: 0, who: 0 }, k = Math.floor(r() * 5);
  const C = (lane: -1 | 1, y: number, v: number, who: number): LaneCar => ({ lane, y, v, who });
  return [me, ...[
    /* one lane is clear, a fast car is about to fill the other */ () => [C(o, j(-2.7, -2.3), j(.8, 1.05), 1), C(s, j(-3, -2.6), j(-.1, 0), 2)],
    /* the car alongside is dropping back, the other lane is stuck behind a slow one */ () => [C(s, j(-.4, 0), j(-.42, -.32), 1), C(o, j(1.8, 2.3), j(-.1, -.04), 2)],
    /* both lanes are full and stay full: sit tight */ () => [C(s, j(-.4, .4), j(-.03, .03), 1), C(o, j(-.4, .4), j(-.03, .03), 2)],
    /* both lanes are open but only one leads anywhere */ () => [C(o, j(1.9, 2.3), j(-.06, 0), 1), C(s, j(-3, -2.5), j(-.05, .03), 2)],
    /* the open looking lane is a trap, the shut one is about to open */ () => [C(o, j(-2.6, -2.2), j(.5, .7), 1), C(s, j(.2, .6), j(.38, .5), 2)]
  ][k]()];
}
