/** Smart speed: quiet laps fly by, big moments run slow, and the whole race fits a set time. No screen code in here, so it can be tested. */
import { clamp } from '../sim/rng'; import { TUNING } from '../data/tuning';
export interface Now { /** Race seconds until our car (or the leader) sees the flag. */ left: number; /** Race seconds for the whole race. */ total: number; lap: number; /** Race seconds since the last green flag. */ green: number; first: boolean; yellow: boolean; /** A car close to ours. */ fight: boolean; /** One of our cars is in the pits or about to be. */ pit: boolean; /** Nothing left to watch: our cars are out or home. */ over: boolean }
/** Seconds to watch, for the share of the full distance picked. */
export const budget = (share: number) => { const [a, b] = TUNING.smart.minutes; return 60 * (a + (b - a) * clamp((share - .25) / .75, 0, 1)); };
export class Pacer {
  rate = 1; hold = 0; private cool = 0; private slow = 0;
  /** `used` is the time already watched, so a saved race carries on where it was. */
  constructor(public total: number, public used = 0) {}
  /** Stay slow for a while: a crash, a spin, a change in the weather. */
  moment(sec: number) { this.hold = Math.max(this.hold, sec); }
  step(dt: number, n: Now): number {
    const K = TUNING.smart; this.used += dt; this.hold = Math.max(0, this.hold - dt); this.cool = Math.max(0, this.cool - dt);
    const end = Math.min(clamp(n.lap * 3, 60, 200), n.total * .3), wall = K.finish, quiet = clamp((n.left - end) / Math.max(this.total * .06, (this.total - this.used - wall) * .62), K.quiet[0], K.quiet[1]);
    if (n.over) return this.rate = Math.max(20, quiet);
    let to = n.yellow ? Math.max(K.yellow, quiet) : quiet; if (n.left < (n.yellow ? 15 : end)) to = n.left < 15 ? 1.5 : Math.max(2, end / wall);
    else if (this.hold > 0) to = K.slow;
    else if (n.first && n.green < 8) to = 1; else if (!n.yellow && n.green < (n.first ? 26 : 14)) to = K.slow;
    else if (n.pit) to = Math.max(K.pit, quiet * .3); // day-long races cannot linger on every stop
    else if (n.fight && !n.yellow && !this.cool && this.slow < this.total * K.fights) { this.hold = K.fight; this.cool = K.fight + K.gap; to = K.slow; }
    if (n.left >= end && !n.yellow) to = Math.min(to, quiet); if (this.hold > 0 && this.cool > 0) this.slow += dt;
    this.rate += (to - this.rate) * Math.min(1, dt * (to < this.rate ? 7 : 1.6)); return this.rate;
  }
}
