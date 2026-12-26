import { describe, expect, it } from 'vitest'; import { deal, judge } from '../src/minigames/lanes'; import { Rng } from '../src/sim/rng';
describe('spotter game', () => {
  const T = 10, r = new Rng(5), hands = Array.from({ length: 3000 }, (_, i) => deal(i % 2 ? 1 : -1, () => r.next()));
  it('always has a right answer, with at least two seconds to give it', () => { let stay = 0; for (const c of hands) { if (judge(c, 0, 0, T).v === 'good') { stay++; continue; } let n = 0; for (let t = 0; t <= 7; t += .1) if ([-1, 1].some(l => judge(c, l, t, T).v === 'good')) n++; expect(n).toBeGreaterThan(20); } expect(stay / hands.length).toBeGreaterThan(.1); expect(stay / hands.length).toBeLessThan(.35); });
  it('staying put is never punished, and guessing is', () => { expect(hands.every(c => judge(c, 0, 3, T).v !== 'wrong')).toBe(true); const g = hands.map((c, i) => judge(c, i % 4 < 2 ? -1 : 1, .5, T).v), f = (k: string) => g.filter(x => x === k).length / g.length; console.log('blind guess', f('good'), f('late'), f('wrong')); expect(f('wrong')).toBeGreaterThan(.3); expect(f('good')).toBeLessThan(.45); });
});
