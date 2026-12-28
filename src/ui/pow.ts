/** Comic noises: a jagged burst with the sound written in it. */
import { h } from './dom'; import { settings } from './settings'; import { panel } from '../audio/audio';
export const NOISE: Record<string, [string[], string]> = {
  gun: [['BRRRAAP!', 'ZZZRRRT!', 'VRRRT!', 'BRAPP!'], '#ffd12b'], wrench: [['CLINK!', 'TINK!', 'CLANG!', 'KLINK!'], '#7fd6ff'], hammer: [['WHAM!', 'BONK!', 'CLONK!'], '#ff7a59'], jack: [['KA-CHUNK!', 'KLUNK!', 'HUFF!', 'KA-CLANK!'], '#ff9d3b'], fuel: [['GLUG GLUG!', 'GLORP!', 'SLOSH!'], '#8be36b'], stop: [['SKREEEEE!', 'SCREEECH!'], '#fffdf4'], tire: [['THUNK!', 'BOING!', 'FWUMP!'], '#c9a2ff'], go: [['VROOOOM!', 'VRRRAAAP!'], '#ff4a22'], bad: [['CRUNCH!', 'SPROING!', 'OOF!'], '#ff4a4a'], rub: [['SQUEAK!', 'SKWIK!'], '#7fd6ff'], click: [['CLICK!', 'SNAP!', 'ZIP!'], '#ffd12b'],
  write: [['SCRIBBLE!', 'HMMM...', 'TAP TAP!'], '#fffdf4'],
};
/** Puts a burst in `layer` at x, y and takes it away again. `room` is the width it must stay inside. */
export function burst(layer: HTMLElement, k: string, x: number, y: number, big = 1, room = [0, layer.clientWidth], top = 34): void {
  const [ws, c] = NOISE[k], t = ws[Math.floor(Math.random() * ws.length)], n = 11, wd = (t.length * 15 + 44) * big, hh = 74 * big; let d = '';
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, q = i % 2 ? .68 + Math.random() * .08 : .92 + Math.random() * .2; d += `${i ? 'L' : 'M'}${(50 + Math.cos(a) * 50 * q).toFixed(1)} ${(50 + Math.sin(a) * 50 * q).toFixed(1)}`; }
  const e = h('div.pow', { 'aria-hidden': 'true', style: { left: Math.max(room[0] + wd / 2, Math.min(room[1] - wd / 2, x)) + 'px', top: Math.max(top, y) + 'px', width: wd + 'px', height: hh + 'px', '--r': (Math.random() * 18 - 9).toFixed(1) + 'deg' }, html: `<svg viewBox="-8 -8 116 116" preserveAspectRatio="none"><path d="${d}Z" fill="${c}" stroke="#0b0d11" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>` }, h('b', { style: { 'font-size': 22 * big + 'px' } }, t));
  while (layer.children.length > 5) layer.firstChild!.remove(); layer.append(e); setTimeout(() => e.remove(), settings.reduceMotion ? 500 : 760);
}

/** A big moment: a slanted comic panel slams across the picture with a face, a car and one huge word. */
export function splash(host: HTMLElement, o: { word: string; sub?: string; color?: string; face?: string; car?: string; ms?: number; size?: number }): void {
  host.querySelector('.splash')?.remove(); const z = o.size ?? Math.min(96, Math.max(44, host.clientWidth * 1.5 / Math.max(5, o.word.length))), e = h('div.splash', { 'aria-hidden': 'true', style: { '--c': o.color ?? '#ff3b2f', '--z': z + 'px', '--hold': (o.ms ?? 950) / 1000 + 's' } }, h('div.strip', o.car ? h('div.ride', { html: o.car }) : null, o.face ? h('div.mug', { html: o.face }) : null), h('div.word', o.word, o.sub ? h('span.sub', o.sub) : null));
  if (settings.reduceMotion) e.style.animation = 'none'; host.append(e); panel(); setTimeout(() => e.remove(), (o.ms ?? 950) + 240);
}

/** A small comic panel at the edge of the picture: a face, one word and what happened. */
export function inset(host: HTMLElement, o: { word: string; sub: string; color: string; face: string; car?: string; ms?: number }): void { host.querySelector('.inset')?.remove(); const e = h('div.inset', { 'aria-hidden': 'true', style: { '--c': o.color, '--hold': (o.ms ?? 1700) / 1000 + 's' } }, o.car ? h('div.ride', { html: o.car }) : null, h('div.mug', { html: o.face }), h('b', o.word), h('span', o.sub)); if (settings.reduceMotion) e.style.animation = 'none'; host.append(e); setTimeout(() => e.remove(), (o.ms ?? 1700) + 220); }
