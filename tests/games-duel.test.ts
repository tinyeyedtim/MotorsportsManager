import { describe, expect, it } from 'vitest'; import { all, mean } from './lib/games';
/** Mini games must move the result by a place or two, but never decide it alone. */
describe('mini games change the result by a place or two', () => {
  it('the last lap duel', () => { const o = [1, -1].map(q => { const f = all({ duel: q }).flat().filter(r => r.duel); return { n: f.length, gain: mean(f.map(r => r.was - r.pos)), won: mean(f.map(r => +(r.duel === 'won' || r.duel === 'held'))), kept: mean(f.filter(r => r.duel === 'won' && !r.out).map(r => +(r.pos < r.was))) }; }); console.log(o); expect(o[0].n).toBeGreaterThan(15); expect(o[0].gain - o[1].gain).toBeGreaterThan(.6); expect(o[0].won).toBeGreaterThan(.6); expect(o[0].won).toBeLessThan(1); expect(o[1].won).toBeLessThan(.4); expect(o[0].kept).toBeGreaterThan(.85); }, 180000);
});
