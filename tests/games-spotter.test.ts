import { describe, expect, it } from 'vitest'; import { all, mean, show } from './lib/games';
/** Mini games must move the result by a place or two, but never decide it alone. */
describe('mini games change the result by a place or two', () => {
  it('the spotter', () => { const [g, b] = (['good', 'missed'] as const).map(q => all({ spot: q }).map(a => mean(a.filter(r => !r.out).map(r => r.pos)))), d = b.map((v, i) => v - g[i]); show('places at the flag, good against missed calls', d); expect(mean(d)).toBeGreaterThan(.8); expect(mean(d)).toBeLessThan(6); }, 180000);
});
