/** The comic book look in 3D: flat bold colours, printed dots in the shade, fat ink outlines and hard black shadows.
 *  Colours here are plain screen colours (no colour management), so a paint hex looks the same as it does in the menus. */
import * as T from 'three'; import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export type Hex = string; export type Paint = Hex | 'A' | 'B' | 'T' | 'I';
export const rgb = (h: Hex): [number, number, number] => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
/** Shared by every ink material on screen. */
export const G = { uL: { value: new T.Vector3(.42, .8, .43).normalize() }, uDot: { value: 7 }, uNight: { value: 0 }, uFog: { value: new T.Vector3(1, 1, 1) }, uFar: { value: 400 }, uPx: { value: .002 }, uT: { value: .13 }, uTime: { value: 0 } };
const TAIL = `uniform float uNight,uFar;uniform vec3 uFog;vec3 finish(vec3 c,float d){c=mix(c,c*vec3(.36,.38,.72),uNight);return mix(c,mix(uFog,uFog*vec3(.2,.22,.45),uNight),smoothstep(uFar*.5,uFar,d));}`;
const DOTS = `uniform float uDot;float dots(float k){vec2 q=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot;float r=length(fract(q)-.5),e=.9/uDot;return smoothstep(-e,e,(1.-k)*.78-r);}`;
const VERT = `attribute vec3 aCol;attribute float aSel;varying vec3 vN,vC,vI,vW;varying float vS,vD;varying vec2 vU;
#include <skinning_pars_vertex>
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vI=vec3(1.);
#ifdef USE_SKINNING
mat4 sk=bindMatrixInverse*(skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y))*bindMatrix;p=sk*p;n=mat3(sk)*n;
#endif
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
vI=instanceColor;
#endif
vec4 w=modelMatrix*p;vN=mat3(modelMatrix)*n;vW=w.xyz;vC=aCol;vS=aSel;vU=uv;vec4 v=viewMatrix*w;vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
const FRAG = `uniform vec3 uL,uA,uB;uniform sampler2D uMap;uniform float uFlat,uTime,uWave;varying vec3 vN,vC,vI,vW;varying float vS,vD;varying vec2 vU;${TAIL}${DOTS}
void main(){vec2 u=vU;if(uWave>0.)u.y+=sin(uTime*7.+floor(vU.x*17.)*2.1)*uWave;
if(vS>2.5&&vS<3.5&&texture2D(uMap,u).a<.5)discard;
vec3 b=vS<.5?vC:vS<1.5?uA:vS<2.5?uB:vS<3.5?texture2D(uMap,u).rgb:vI;
float l=dot(normalize(vN),uL)*.5+.5,k=mix(smoothstep(.34,.66,l),1.,uFlat);
vec3 s=b*vec3(.56,.44,.68);vec3 c=mix(b,s,dots(k));c=mix(c,min(vec3(1.),c*1.12+.1),step(.955,l)*(1.-uFlat));
gl_FragColor=vec4(finish(c,vD),1.);}`;
let white: T.DataTexture | null = null; const blank = () => white ??= (() => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
export const inkMat = (o: { a?: Hex; b?: Hex; map?: T.Texture; flat?: boolean; wave?: number; double?: boolean } = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: o.double ? T.DoubleSide : T.FrontSide, uniforms: { ...G, uA: { value: new T.Vector3(...rgb(o.a ?? '#ffffff')) }, uB: { value: new T.Vector3(...rgb(o.b ?? '#ffffff')) }, uMap: { value: o.map ?? blank() }, uFlat: { value: o.flat ? 1 : 0 }, uWave: { value: o.wave ?? 0 } } });
export const lineMat = new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...G }, vertexShader: `attribute vec3 aS;attribute float aW;uniform float uT,uPx;varying float vD;void main(){vec4 p=vec4(position,1.);vec3 n=aS;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 w=modelMatrix*p;n=normalize(mat3(modelMatrix)*n);float d=-(viewMatrix*w).z;w.xyz+=n*aW*max(uT,uPx*1.5*d);vD=d;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying float vD;${TAIL}void main(){gl_FragColor=vec4(finish(vec3(.043,.05,.067),vD*.8),1.);}` });
/** Squashes a model flat on the road: a solid black comic shadow. */
export const shadowMat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...G, uY: { value: .16 } }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: `uniform float uY;uniform vec3 uL;void main(){vec4 p=vec4(position,1.);float y0=modelMatrix[3].y;
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;float h=max(0.,w.y-y0);w.xz-=uL.xz/uL.y*h*.8;w.y=y0+uY;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform float uNight;void main(){gl_FragColor=vec4(mix(vec3(.13,.14,.2),vec3(.05,.05,.12),uNight),1.);}` });
export interface Model { solid: T.BufferGeometry; line: T.BufferGeometry; /** A different outline pen, for sculpted things. */ pen?: T.Material }
type UV = (x: number, y: number, z: number, n: T.Vector3) => [number, number];
/** Collects coloured parts and bakes them into one mesh and one ink outline. */
export class Kit {
  private P: number[] = []; private N: number[] = []; private C: number[] = []; private S: number[] = []; private U: number[] = []; private LP: number[] = []; private LS: number[] = []; private LW: number[] = [];
  /** `line` 1 is a fat outline, .5 is a thin one, 0 is none. `crease` rounds the shading off, in radians. */
  add(g: T.BufferGeometry, paint: Paint, o: { line?: number; crease?: number; uv?: UV; at?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number] } = {}): this {
    let q = g.index ? g.toNonIndexed() : g; if (o.crease) { q.deleteAttribute('uv'); q = toCreasedNormals(q, o.crease); }
    if (o.at || o.rot || o.scale) { q = q.clone(); q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...(o.at ?? [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.rot ?? [0, 0, 0]))), new T.Vector3(...(o.scale ?? [1, 1, 1])))); }
    const p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv, lit = paint.length > 1 ? rgb(paint) : [1, 1, 1], sel = { A: 1, B: 2, T: 3, I: 4 }[paint] ?? 0, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    const sum = new Map<string, T.Vector3>(), key = (i: number) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, seen = new Set<string>();
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const f = b.clone().cross(c).normalize(); for (let k = i; k < i + 3; k++) { this.P.push(p.getX(k), p.getY(k), p.getZ(k)); this.N.push(n.getX(k), n.getY(k), n.getZ(k)); this.C.push(...lit); this.S.push(sel); const w = o.uv ? o.uv(p.getX(k), p.getY(k), p.getZ(k), f) : u ? [u.getX(k), 1 - u.getY(k)] : [0, 0]; this.U.push(w[0], w[1]); const kk = key(k), t = `${kk}|${f.x.toFixed(1)},${f.y.toFixed(1)},${f.z.toFixed(1)}`; if (!sum.has(kk)) sum.set(kk, new T.Vector3()); if (!seen.has(t)) { seen.add(t); sum.get(kk)!.add(f); } } }
    const w = o.line ?? 1; if (w) for (let i = 0; i < p.count; i++) { const s = sum.get(key(i))!, l = s.length() || 1; this.LP.push(p.getX(i), p.getY(i), p.getZ(i)); this.LS.push(s.x / l, s.y / l, s.z / l); this.LW.push(w); } return this;
  }
  box(w: number, h: number, d: number, paint: Paint, x = 0, y = 0, z = 0, line = 1, rot?: [number, number, number]) { return this.add(new T.BoxGeometry(w, h, d), paint, { at: [x, y, z], line, rot }); }
  ball(r: number, paint: Paint, x: number, y: number, z: number, line = 1, scale?: [number, number, number]) { return this.add(new T.SphereGeometry(r, 12, 9), paint, { at: [x, y, z], line, scale }); }
  /** A round bar. `axis` is the way it points. */
  tube(r0: number, r1: number, len: number, paint: Paint, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' = 'y', line = 1, seg = 14) { return this.add(new T.CylinderGeometry(r1, r0, len, seg), paint, { at: [x, y, z], line, rot: axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : undefined }); }
  done(): Model { const g = new T.BufferGeometry(), l = new T.BufferGeometry(), F = (b: T.BufferGeometry, k: string, a: number[], n: number) => b.setAttribute(k, new T.Float32BufferAttribute(a, n)); F(g, 'position', this.P, 3); F(g, 'normal', this.N, 3); F(g, 'aCol', this.C, 3); F(g, 'aSel', this.S, 1); F(g, 'uv', this.U, 2); F(l, 'position', this.LP, 3); F(l, 'aS', this.LS, 3); F(l, 'aW', this.LW, 1); return { solid: g, line: l }; }
}
/** Skin over a row of cross-sections [x, half width, bottom, top]. `prof` runs from the left sill over the top to the right sill, in shares. */
export function loft(secs: number[][], prof: [number, number][]): T.BufferGeometry {
  const P: number[] = [], pt = (s: number[], q: [number, number]) => [s[0], s[2] + (s[3] - s[2]) * q[1], s[1] * q[0]], n = prof.length, tri = (a: number[], b: number[], c: number[], o: number[]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...f) < 1e-7) return; const m = a.map((v, i) => (v + b[i] + c[i]) / 3 - o[i]); P.push(...a, ...(f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0 ? [...c, ...b] : [...b, ...c])); };
  for (let i = 0; i < secs.length - 1; i++) { const s = secs[i], t = secs[i + 1], o = [(s[0] + t[0]) / 2, (s[2] + s[3] + t[2] + t[3]) / 4, 0]; for (let k = 0; k < n; k++) { const q = prof[k], r = prof[(k + 1) % n]; tri(pt(s, q), pt(s, r), pt(t, r), o); tri(pt(s, q), pt(t, r), pt(t, q), o); } }
  for (const [s, d] of [[secs[0], -1], [secs[secs.length - 1], 1]] as [number[], number][]) { const in2 = Math.sign(s[0] - (secs[0][0] + secs[secs.length - 1][0]) / 2) || d; for (let k = 1; k < n - 1; k++) tri(pt(s, prof[0]), pt(s, prof[k]), pt(s, prof[k + 1]), [s[0] - in2, (s[2] + s[3]) / 2, 0]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
export const canvasTex = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void, repeat = false) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d')!); const t = new T.CanvasTexture(cv); t.flipY = false; t.colorSpace = T.NoColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = T.RepeatWrapping; return t; };
/** Many copies of one model, placed again every frame. */
export class Pool { /** Where we look from. */ static eye = new T.Vector3(); /** A lighter model for copies far away. */ far: Pool | null = null; reach = 48; a: T.InstancedMesh; b: T.InstancedMesh; s: T.InstancedMesh | null; n = 0; private m = new T.Matrix4(); private q = new T.Quaternion(); private e = new T.Euler(); private p = new T.Vector3(); private k = new T.Vector3();
  constructor(public model: Model, mat: T.Material, public max: number, scene: T.Object3D, shadow = false) { this.a = new T.InstancedMesh(model.solid, mat, max); this.b = new T.InstancedMesh(model.line, model.pen ?? lineMat, max); this.s = shadow ? new T.InstancedMesh(model.solid, shadowMat, max) : null; const c = new Float32Array(max * 3).fill(1); this.a.instanceColor = new T.InstancedBufferAttribute(c, 3); for (const x of [this.a, this.b, this.s]) if (x) { x.frustumCulled = false; x.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(x); } this.b.instanceMatrix = this.a.instanceMatrix; if (this.s) this.s.instanceMatrix = this.a.instanceMatrix; }
  start() { this.n = 0; this.far?.start(); }
  put(x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx, col?: Hex): void { if (this.far && Math.hypot(x - Pool.eye.x, y - Pool.eye.y, z - Pool.eye.z) > this.reach * Math.max(1, sy)) return this.far.put(x, y, z, yaw, sx, sy, sz, col); if (this.n >= this.max) return; this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, yaw, 0)), this.k.set(sx, sy, sz)); this.m.toArray(this.a.instanceMatrix.array, this.n * 16); if (col) this.a.instanceColor!.array.set(rgb(col), this.n * 3); this.n++; }
  end() { this.far?.end(); for (const x of [this.a, this.b, this.s]) if (x) { x.count = this.n; x.visible = this.n > 0; } this.a.instanceMatrix.needsUpdate = true; this.a.instanceColor!.needsUpdate = true; }
}
/** Flat strips on the ground (road, kerbs, paint), built again every frame or once. Later strips lie on top. */
export class Ground { mesh: T.Mesh; private pos: Float32Array; private col: Float32Array; private fx: Float32Array; private n = 0; private g = new T.BufferGeometry();
  constructor(max: number, scene: T.Object3D, public lift = .012) { this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.fx = new Float32Array(max); const u = (a: Float32Array, k: number) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); return b; }; this.g.setAttribute('position', u(this.pos, 3)); this.g.setAttribute('aCol', u(this.col, 3)); this.g.setAttribute('aFx', u(this.fx, 1)); this.mesh = new T.Mesh(this.g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...G, uOff: { value: new T.Vector3() } }, vertexShader: `attribute vec3 aCol;attribute float aFx;varying vec3 vC,vW;varying float vF;void main(){vC=aCol;vF=aFx;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;}`,
      /* aFx 1: printed dots, like cheap paper. 2: tarmac grain. */ fragmentShader: `uniform vec3 uOff;varying vec3 vC,vW;varying float vF;${TAIL}float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}void main(){float vD=distance(vW,cameraPosition);vec3 c=vC;float ca=cos(uOff.z),sa=sin(uOff.z);vec2 p=vec2(ca*vW.x-sa*vW.z,sa*vW.x+ca*vW.z)+uOff.xy;float f=1.-smoothstep(45.,120.,vD);if(vF>1.5){vec2 q=p*vec2(1.1,1.1),i=floor(q);float r=h(i);c*=1.-.16*f*step(.86,r)*step(length(fract(q)-.5),.12+.2*h(i+3.));}else if(vF>.5){vec2 q=mat2(.707,-.707,.707,.707)*p*.62;float big=.5+.5*sin(p.x*.11)*sin(p.y*.13+1.);c*=1.-.17*f*step(length(fract(q)-.5),.12+.26*big);}gl_FragColor=vec4(finish(c,vD),1.);}` })); this.mesh.frustumCulled = false; scene.add(this.mesh); }
  start() { this.n = 0; } layer = 0;
  tri(a: number[], b: number[], c: number[], k: [number, number, number], fx = 0) { if (this.n + 3 > this.fx.length) return; const y = this.layer * this.lift; for (const p of [a, b, c]) { const i = this.n * 3; this.pos[i] = p[0]; this.pos[i + 1] = p[1] + y; this.pos[i + 2] = p[2]; this.col[i] = k[0]; this.col[i + 1] = k[1]; this.col[i + 2] = k[2]; this.fx[this.n++] = fx; } }
  quad(a: number[], b: number[], c: number[], d: number[], k: [number, number, number], fx = 0) { this.tri(a, b, c, k, fx); this.tri(a, c, d, k, fx); }
  /** Keeps the printed pattern still on the ground while we drive over it. */ offset(x: number, z: number, turn = 0) { (this.mesh.material as T.ShaderMaterial).uniforms.uOff.value.set(x, z, turn); }
  end() { this.g.setDrawRange(0, this.n); for (const k of ['position', 'aCol', 'aFx']) { const a = this.g.attributes[k] as T.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}
