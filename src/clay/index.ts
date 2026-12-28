/** Everything that scripts/bake.mjs sculpts. Not part of the game itself. */
import { BODIES, HEADS, body, head, lo } from './people'; import { lighter } from './mold'; import { pack } from './pack'; import { TOOLS } from './tools'; import { GEAR } from './gear'; import { TRACK } from './track'; import { LANDMARKS } from './landmarks'; import fs from 'node:fs'; import type { Baked } from './mold';
type Make = Record<string, () => Baked | { b: Baked }>; interface Set1 { make: Make; key: (n: string) => string; lo?: (b: Baked) => Baked; /** Even lighter, for people beside the road. */ far?: (b: Baked) => Baked; /** Which file a model goes in. */ file?: (n: string) => string; split?: boolean }
const P: Make = {}; for (const [k, v] of Object.entries(BODIES)) P['b:' + k] = () => body(v); for (const [k, v] of Object.entries(HEADS)) P['h:' + k] = () => head(v);
/** The shared bits above a list of models: when they change, everything is sculpted again. */ const helpers = (f: string) => { const t = fs.readFileSync(`src/clay/${f}.ts`, 'utf8'); return t.slice(0, t.indexOf('export const ' + f.toUpperCase())); };
const named = (p: string, m: Make): Make => Object.fromEntries(Object.entries(m).map(([k, f]) => [p + k, f]));
/** Track pieces more than about 50 metres away: no small bits, and only a few corners. */ const far = (b: Baked): Baked => lighter({ parts: b.parts.filter(p => { if (p.uv) return true; let e = 0; for (const k of [0, 1, 2]) { let a = 1e9, z = -1e9; for (let i = k; i < p.p.length; i += 3) { a = Math.min(a, p.p[i]); z = Math.max(z, p.p[i]); } e = Math.max(e, z - a); } return e > .55; }) }, .13);
export const SETS: Record<string, Set1> = { people: { make: Object.fromEntries(Object.entries(P).map(([k, f]) => [k.replace(':', '_'), f])), key: n => n[0] === 'b' ? JSON.stringify(BODIES[n.slice(2)]) + body : JSON.stringify(HEADS[n.slice(2)]) + head, lo, far: b => lighter(b, .034), file: n => /\.(lo|far)$/.test(n) ? 'people' : 'hi' },
  tools: { make: named('t_', TOOLS), key: n => String(TOOLS[n.slice(2)]) },
  gear: { make: named('g_', GEAR), key: n => String(GEAR[n.slice(2)]) + helpers('gear') },
  track: { make: named('w_', TRACK), key: n => String(TRACK[n.slice(2)]) + helpers('track'), lo: far },
  land: { make: LANDMARKS, split: true, key: n => (LANDMARKS[n] as unknown as { key: string }).key + helpers('landmarks').split('/** The small stuff')[0] }
};
export { pack };
