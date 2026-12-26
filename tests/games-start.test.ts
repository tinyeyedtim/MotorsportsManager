import { describe, expect, it } from 'vitest'; import { all, mean, show } from './lib/games';
/** Mini games must move the result by a place or two, but never decide it alone. */
describe('mini games change the result by a place or two', () => {
  it('the start', () => { const [g, b] = [1, -1].map(q => all({ start: q }).map(a => mean(a.map(r => r.lap1)))), d = g.map((v, i) => v - b[i]); show('places on lap one, perfect against awful start', d); expect(mean(d)).toBeGreaterThan(1); expect(mean(d)).toBeLessThan(6); }, 180000);
});
