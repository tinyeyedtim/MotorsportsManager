/** Cartoon people for the pits and the garage: jointed, a bit daft looking, always holding something. Faces +x. */
import * as T from 'three'; import { box, fuse, mat, toon } from './models3d';
export type Tool = 'gun' | 'hammer' | 'wrench' | 'tire' | 'can' | 'hose' | 'sign' | 'jack' | 'board' | 'rag' | 'none';
export type Job = 'idle' | 'ready' | 'run' | 'gun' | 'hit' | 'haul' | 'pump' | 'pour' | 'hold' | 'wipe' | 'point' | 'cheer' | 'write';
interface Joints { hip: T.Group; chest: T.Group; head: T.Group; th: T.Group[]; kn: T.Group[]; ar: T.Group[]; el: T.Group[]; hand: T.Group[]; grip: T.Group; seed: number; h: number; build: number }
const SKIN = ['#f1c7a0', '#d99e6e', '#9a6238', '#f6d7bb', '#6e4428', '#c98556'], HAIR = ['#2a1c14', '#7a4a22', '#d9a441', '#8c8c8c', '#b5431f', '#15171c'];
const ball = (r: number, c: string, x: number, y: number, z: number, line = .025) => { const m = toon(new T.SphereGeometry(r, 12, 9), c, line); m.position.set(x, y, z); return m; };
const limb = (len: number, r: number, c: string, line = .025) => { const m = toon(new T.CapsuleGeometry(r, len, 3, 8), c, line); m.position.y = -len / 2; return m; };
const group = (x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); return g; };
export function person(col: string, trim: string, helmet = true, seed = Math.floor(Math.random() * 997)): T.Group {
  const R = (n: number) => (Math.imul(seed + 7, 2654435761 + n * 97) >>> 0) % 1000 / 1000, root = group(), build = [.86, 1, 1.12, 1.36][Math.floor(R(1) * 4)], tall = .94 + R(2) * .16, skin = SKIN[Math.floor(R(3) * 6)], hair = HAIR[Math.floor(R(4) * 6)];
  const hip = group(0, .82), chest = group(0, .06), head = group(.02, .62), th: T.Group[] = [], kn: T.Group[] = [], ar: T.Group[] = [], el: T.Group[] = [], hand: T.Group[] = []; root.add(hip); hip.add(chest);
  for (const s of [-1, 1]) { const a = group(0, 0, s * .11 * build), k = group(0, -.36); a.add(limb(.32, .095 * Math.min(1.2, build), trim)); a.add(k); k.add(limb(.3, .085, trim)); k.add(box(.1, .1, .13, '#23262e', .07, .0, 0, .015)); /* knee pad */ const boot = box(.32, .13, .17, '#1c1e24', .06, -.39, 0, .025); boot.add(box(.34, .04, .19, '#fffdf4', 0, -.07, 0, 0)); k.add(boot); hip.add(a); th.push(a); kn.push(k); }
  const body = toon(new T.CylinderGeometry(.235 * build, .2 * build, .52, 12), col, .03); body.scale.x = .78; body.position.y = .27; chest.add(body, box(.33 * build, .07, .43 * build, '#1c1e24', 0, .02, 0, .015)); if (build > 1.2) { const gut = ball(.22, col, .1, .16, 0); chest.add(gut); }
  chest.add(box(.05, .3, .1, trim, .175 * build, .34, .1, .012), box(.05, .1, .16, '#fffdf4', .178 * build, .4, -.09, .012), box(.04, .22, .26, trim, -.18 * build, .34, 0, .012));
  for (const s of [-1, 1]) { const a = group(0, .47, s * (.25 * build + .02)), e = group(0, -.28), h = group(0, -.29); a.add(limb(.26, .078, col)); const cap = ball(.105, trim, 0, 0, 0, .015); a.add(cap, e); e.add(limb(.24, .068, col)); h.add(ball(.105, '#fffdf4', 0, 0, 0, .025)); const th1 = ball(.045, '#fffdf4', .07, .02, s * -.05, .012); h.add(th1); e.add(h); chest.add(a); ar.push(a); el.push(e); hand.push(h); }
  if (helmet) { head.add(ball(.255, trim, 0, .14, 0, .035)); const v = toon(new T.SphereGeometry(.262, 14, 8, -1.05, 2.1, 1.15, .72), '#1d2a3c', 0); v.rotation.y = 0; v.position.y = .15; v.scale.setScalar(1.02); v.rotation.y = Math.PI; head.add(v); const glint = box(.02, .05, .13, '#bfe6ff', .245, .22, .08, 0); glint.rotation.z = .35; head.add(glint, box(.46, .035, .09, col, -.02, .39, 0, .012), box(.09, .12, .34, trim, .2, -.02, 0, .018)); }
  else { head.add(ball(.225, skin, 0, .13, 0, .03)); for (const s of [-1, 1]) { const w = ball(.068, '#ffffff', .18, .19, s * .08, .014), p = ball(.034, '#0b0d11', .052, 0, s * -.012, 0); w.add(p); head.add(w); const br = box(.03, .032, .11, hair, .215, .29, s * .085, 0); br.rotation.x = s * (R(5) - .35) * .9; head.add(br); head.add(ball(.05, skin, -.02, .13, s * .225, .014)); } head.add(ball(.06, skin, .235, .12, 0, .014));
    const f = Math.floor(R(6) * 4); if (f === 0) { for (const s of [-1, 1]) { const m = box(.05, .05, .13, hair, .215, .05, s * .06, .01); m.rotation.x = s * .35; head.add(m); } } else if (f === 1) { const b = ball(.17, hair, .07, .0, 0, .02); b.scale.set(1, .8, 1.05); head.add(b); } else head.add(box(.02, .025, .11, '#7a2a20', .215, .035, 0, 0));
    const top = Math.floor(R(7) * 3); if (top < 2) { const cap = toon(new T.SphereGeometry(.24, 12, 6, 0, 7, 0, 1.45), top ? trim : col, .025); cap.position.y = .17; const back = top && R(8) > .5 ? -1 : 1, peak = box(.2, .03, .27, top ? col : trim, .27 * back, .22, 0, .015); head.add(cap, peak); } else { const hr = toon(new T.SphereGeometry(.24, 12, 6, 0, 7, 0, 1.25), hair, .02); hr.position.set(-.03, .15, 0); head.add(hr); }
    if (R(9) > .45) { const band = new T.Mesh(new T.TorusGeometry(.255, .02, 5, 14, Math.PI), mat('#15171c')); band.rotation.y = Math.PI / 2; band.position.y = .15; head.add(band, ball(.08, '#ffd12b', 0, .13, .25, .015), ball(.08, '#ffd12b', 0, .13, -.25, .015)); const mic = box(.02, .02, .2, '#15171c', .2, .02, .16, 0); mic.rotation.y = -.7; head.add(mic); } }
  const grip = group(.36, .3); chest.add(head, grip); root.scale.set(tall, tall, tall); const j: Joints = { hip, chest, head, th, kn, ar, el, hand, grip, seed: R(10) * 9, h: tall, build }; fuse(root); root.userData.j = j; root.userData.job = 'idle'; return root;
}
/** Puts a tool in someone's hands and returns it. */
export function give(p: T.Group, t: Tool, col = '#e8442e'): T.Object3D | null {
  const j = p.userData.j as Joints; (p.userData.tool as T.Object3D | undefined)?.removeFromParent(); p.userData.tool = undefined; if (t === 'none') return null; const g = group(); let at: T.Object3D = j.hand[1];
  if (t === 'gun') { g.add(box(.36, .15, .15, '#ffd12b', .16, -.04, 0, .025), box(.1, .24, .11, '#23262e', .04, -.16, 0, .02), box(.16, .09, .09, '#c9ced6', .4, -.04, 0, .02)); const hose = new T.Mesh(new T.TorusGeometry(.26, .025, 5, 12, 2.4), mat('#e8442e')); hose.position.set(-.14, -.36, 0); g.add(hose); }
  else if (t === 'hammer') { g.add(box(.05, .5, .05, '#a9713f', .06, .1, 0, .015), box(.3, .17, .17, '#8a9099', .06, .38, 0, .025)); }
  else if (t === 'wrench') { g.add(box(.045, .42, .045, '#c9ced6', .07, .08, 0, .015), box(.15, .06, .06, '#c9ced6', .07, .3, 0, .015)); for (const s of [-1, 1]) g.add(box(.05, .09, .06, '#c9ced6', .07 + s * .055, .36, 0, .012)); }
  else if (t === 'tire') { at = j.grip; const w = toon(new T.CylinderGeometry(.36, .36, .28, 18).rotateX(Math.PI / 2), '#1c1e24', .03), r = new T.Mesh(new T.CylinderGeometry(.2, .2, .3, 12).rotateX(Math.PI / 2), mat('#c9ced6')), b = new T.Mesh(new T.TorusGeometry(.29, .018, 5, 18), new T.MeshBasicMaterial({ color: col })); b.position.z = .145; const b2 = b.clone(); b2.position.z = -.145; w.add(r, b, b2); w.rotation.y = Math.PI / 2; w.position.set(.08, -.02, 0); g.add(w); }
  else if (t === 'can') { at = j.grip; const c = toon(new T.CylinderGeometry(.17, .19, .62, 12), '#e8442e', .03); c.add(box(.05, .1, .3, '#fffdf4', .17, .05, 0, 0)); const n = toon(new T.CylinderGeometry(.03, .06, .3, 8), '#c9ced6', .015); n.position.y = .44; c.add(n); c.rotation.z = -1.95; c.position.set(.18, .22, 0); g.add(c); }
  else if (t === 'hose') { at = j.grip; const n = box(.5, .16, .16, '#c9ced6', .18, 0, 0, .025); n.add(box(.12, .22, .22, '#ffd12b', .26, 0, 0, .02)); const h = new T.Mesh(new T.TorusGeometry(.7, .065, 6, 16, 1.7), mat('#2b2f38')); h.position.set(-.3, -.7, 0); h.rotation.z = .5; g.add(n, h); }
  else if (t === 'sign') { at = j.hand[1]; g.add(box(.05, 1.3, .05, '#fffdf4', .04, .35, 0, .015)); const d = toon(new T.CylinderGeometry(.3, .3, .05, 18).rotateZ(Math.PI / 2), col, .03); d.position.set(.04, 1.1, 0); d.add(box(.07, .1, .38, '#fffdf4', 0, 0, 0, 0)); g.add(d); }
  else if (t === 'jack') { at = j.grip; const s = box(.05, .95, .05, '#c9ced6', .14, -.32, 0, .015); s.rotation.z = .6; s.add(box(.06, .06, .34, '#23262e', 0, .48, 0, .015)); g.add(s); }
  else if (t === 'board') { at = j.hand[0]; const b = box(.04, .34, .26, '#a9713f', .1, .02, .06, .02); b.add(box(.05, .28, .21, '#fffdf4', .008, -.01, 0, 0)); g.add(b); }
  else if (t === 'rag') g.add(box(.2, .05, .22, '#4aa3df', .08, -.06, 0, .018));
  fuse(g); at.add(g); p.userData.tool = g; p.userData.two = at === j.grip; return g;
}
/** Moves someone towards the pose for a job. Call every frame. */
export function act(p: T.Group, job: Job, t: number, dt: number) {
  const j = p.userData.j as Joints; if (!j) return; t += j.seed; const s = Math.sin, k = 1 - Math.exp(-dt * 16); let hip = .82, lean = 0, hy = 0, hz = 0, th = [0, 0], kn = [0, 0], ar = [.12, .12], el = [.35, .35], ax = [.14, .14], bob = 0;
  const crouch = (d = 1) => { hip = .82 - .4 * d; th = [1.5 * d, .55 * d]; kn = [-1.75 * d, -1.95 * d]; lean = -.34 * d; };
  switch (job) {
    case 'idle': bob = s(t * 2.1) * .012; hy = s(t * .7) * .5; hz = s(t * 1.3) * .06; ar = [.1 + s(t * 2.1) * .05, .35]; el = [.4, 1.3]; break;
    case 'ready': crouch(.32); bob = Math.abs(s(t * 6)) * .03; ar = [.7, .8]; el = [.9, .9]; hy = s(t * 1.6) * .3; break;
    case 'run': { const q = s(t * 15), c = s(t * 15 + 1.57); th = [q * .95, -q * .95]; kn = [-.55 - Math.max(0, c) * 1.1, -.55 - Math.max(0, -c) * 1.1]; ar = p.userData.tool && p.userData.two ? [1.25, 1.25] : [-q * 1.1, q * 1.1]; el = p.userData.two ? [.5, .5] : [1.4, 1.4]; lean = -.24; bob = Math.abs(c) * .09; break; }
    case 'gun': crouch(); ar = [1.2, 1.35 + s(t * 62) * .05]; el = [.35, .2]; ax = [-.25, -.1]; hz = s(t * 58) * .04; bob = s(t * 60) * .012; break;
    case 'hit': { crouch(.85); const q = (t * 2.1) % 1, sw = q < .55 ? 2.7 - q * .6 : 2.4 - (q - .55) * 4.4; ar = [.9, sw]; el = [.6, q < .55 ? 1.1 : .2]; hz = q > .6 && q < .75 ? -.15 : 0; break; }
    case 'haul': { const q = s(t * 5); hip = .7; th = [.65, -.35]; kn = [-.8, -.5]; lean = .22 + q * .16; ar = [1.35, 1.35]; el = [.35 + q * .25, .35 + q * .25]; ax = [-.1, -.1]; break; }
    case 'pump': { const q = s(t * 9); hip = .74 + q * .07; th = [.5, -.2]; kn = [-.7, -.4]; lean = -.28 + q * .3; ar = [1.05 + q * .55, 1.05 + q * .55]; el = [.4, .4]; ax = [-.2, -.2]; hz = -q * .12; break; }
    case 'pour': hip = .78; th = [.35, -.3]; kn = [-.3, -.2]; lean = -.12; ar = [1.75, 1.95]; el = [.5, .25]; ax = [-.15, -.15]; bob = s(t * 11) * .012; hz = .12; break;
    case 'hold': th = [.18, -.18]; ar = [.25, 1.5]; el = [1.2, .1]; bob = s(t * 3) * .015; hy = s(t * 1.1) * .35; break;
    case 'wipe': th = [.3, -.25]; lean = -.42; ar = [.7, 1.5 + s(t * 13) * .35]; el = [.7, .35]; ax = [.1, s(t * 13 + 1) * .4]; break;
    case 'point': th = [.25, -.25]; ar = [.2, 1.6 + s(t * 9) * .12]; el = [1.6, 0]; hz = s(t * 9) * .06; break;
    case 'cheer': ar = [2.8 + s(t * 12) * .25, 2.8 - s(t * 12) * .25]; el = [.3, .3]; ax = [.4, .4]; bob = Math.abs(s(t * 8)) * .2; th = [.2, -.2]; break;
    case 'write': ar = [1.05, .95]; el = [1.1, 1.25 + s(t * 14) * .08]; ax = [-.1, -.45]; hz = -.28; break;
  }
  const L = (a: number, b: number) => a + (b - a) * k; j.hip.position.y = L(j.hip.position.y, hip + bob); j.hip.rotation.z = L(j.hip.rotation.z, lean * .35); j.chest.rotation.z = L(j.chest.rotation.z, lean); j.head.rotation.y = L(j.head.rotation.y, hy); j.head.rotation.z = L(j.head.rotation.z, hz - lean * .8);
  for (const i of [0, 1]) { const d = i ? 1 : -1; j.th[i].rotation.z = L(j.th[i].rotation.z, th[i] - lean * .35); j.kn[i].rotation.z = L(j.kn[i].rotation.z, kn[i]); j.ar[i].rotation.z = L(j.ar[i].rotation.z, ar[i] - lean * .6); j.ar[i].rotation.x = L(j.ar[i].rotation.x, -d * ax[i]); j.el[i].rotation.z = L(j.el[i].rotation.z, el[i]); }
}
