/** People beside the road: single fans, groups at the fence, marshals, the flag man and the spotter. Each group is posed once and then drawn as one model. They all look towards -z, where the road is. */
import * as T from 'three'; import { scene3, who, type Job, type Look, type Stand, type Tool } from './folk'; import type { Model } from './ink3d'; import type { Pal } from './clay';
const R90 = Math.PI / 2, FAR = 'far' as const;
interface P { s: number; col?: string; x?: number; y?: number; z?: number; /** Turn away from the road. */ r?: number; t?: number; tool?: Tool; tc?: string; k?: number; look?: Partial<Look>; pal?: Partial<Pal> }
const fan = (job: Job, p: P): Stand => { const l = who(p.col ?? '#ff3b2f', '#fffdf4', false, p.s, true); return { look: { ...l, ...p.look, pal: { ...l.pal, ...p.pal } as Look['pal'] }, job, t: p.t ?? p.s * .37, tool: p.tool, col: p.tc, x: p.x ?? 0, y: p.y ?? 0, z: p.z ?? 0, ry: R90 + (p.r ?? 0), k: p.k ?? 1.32 }; };
const official = { body: 'ace', head: 'hank' } as Partial<Look>, w = (n: string, pal?: Pal, m?: T.Matrix4) => ({ n: 'w_' + n, pal, m }), tr = ['track'], C = { r: '#ff3b2f', y: '#ffd12b', b: '#19b5fe', g: '#2fd06b', v: '#8b4be0', w: '#fffdf4', o: '#ff7a1a' };
/** One fan. The shirt takes its colour from each copy. */ const lone = (s: number, job: Job, tool?: Tool): (() => Model) => () => scene3([fan(job, { s, tool, pal: { A: 'I' } })]);
export const FANS = ['fan', 'fan1', 'fan2', 'fan3', 'fan4', 'fan5'];
export const SCENES: Record<string, () => Model> = {
  fan: lone(3, 'cheer'), fan1: lone(11, 'film', 'camera'), fan2: lone(24, 'wave'), fan3: lone(37, 'cheer', 'flag'), fan4: lone(52, 'clap'), fan5: lone(68, 'hold', 'finger'),
  bbq: () => scene3([fan('hips', { s: 5, x: -.5, z: .5, col: C.r, r: -.7, look: { body: 'fanB' } }), fan('drink', { s: 17, x: 1.9, z: .5, col: C.y, tool: 'cup', r: .6 }), fan('point', { s: 31, x: -1.7, z: 1.1, col: C.b })], [w('bbq')], FAR, tr),
  camper: () => scene3([fan('cheer', { s: 8, x: -1.6, y: 3.15, z: 1.5, col: C.v }), fan('drink', { s: 21, x: .1, y: 3.15, z: 1.7, col: C.r, tool: 'cup' }), fan('film', { s: 40, x: 1.3, y: 3.15, z: 1.4, col: C.b, tool: 'camera' }), fan('arms', { s: 63, x: -2.4, z: -.7, col: C.g })], [w('camper')], FAR, tr),
  sofa: () => scene3([fan('sit', { s: 12, x: -.72, y: .28, z: .3, col: C.g, look: { body: 'fanB' } }), fan('sit', { s: 29, x: .72, y: .28, z: .3, col: C.y, tool: 'cup' }), fan('wave', { s: 44, x: 2.7, z: 1.3, col: C.r })], [w('sofa')], FAR, tr),
  camera: () => scene3([fan('film', { s: 14, z: .15, col: '#8a9a4a' }), fan('film', { s: 33, x: 1.7, z: .3, col: C.o }), fan('write', { s: 50, x: -1.3, z: .9, col: C.w, r: .4 })], [w('camera')], FAR, tr),
  scarf: () => scene3([[C.r, 'cheer', 2], [C.y, 'cheer', 15], [C.b, 'clap', 27], [C.g, 'cheer', 39], [C.w, 'wave', 55]].map(([col, job, s], i) => fan(job as Job, { s: s as number, col: col as string, x: -2.5 + i * 1.25, z: (i % 2) * .5 })), [w('scarf')], FAR, tr),
  marshal: () => scene3([fan('wave', { s: 19, y: 1.32, x: .1, z: .35, col: C.o, tool: 'flag', tc: C.y, look: official, pal: { P: C.o }, k: 1.28 })], [w('marshal')], FAR, tr),
  finish: () => scene3([fan('cheer', { s: 26, x: 9.6, y: 2.72, col: C.w, look: official, pal: { P: '#22242f' }, k: 1.4 })], [w('finish')], FAR, tr),
  chalet: () => scene3([fan('wave', { s: 47, x: -1.1, y: 3.07, z: -4.1, col: '#ff5fa8', look: { body: 'fanC', head: 'dot' }, k: 1.2 }), fan('lean', { s: 58, x: 1.2, y: 3.07, z: -4.1, col: C.b, look: { head: 'vern' }, k: 1.2 })], [w('chalet')], FAR, tr),
  roof: () => scene3([fan('lean', { s: 71, z: .5, k: 2.5, look: { body: 'lou', head: 'hank' }, pal: { A: 'I', P: '#2b3550' } })], [w('roof')], true, tr)
};
let tex: T.Texture | null = null;
/** Four rows of twenty metres of fans, photographed from the real models by scripts/crowd.mjs. See-through between the heads. */
export const crowdTex = (): T.Texture => tex ??= (() => { const t = new T.TextureLoader().load('./pics/crowd.webp'); t.flipY = false; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; t.premultiplyAlpha = false; return t; })();
/** The same picture for drawing on flat canvases. */
export const crowdPic = (): Promise<HTMLImageElement> => { const i = new Image(); i.src = './pics/crowd.webp'; return i.decode().then(() => i); };
