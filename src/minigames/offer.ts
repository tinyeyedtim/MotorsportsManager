/** Every mini game asks first. The race waits, the stakes are shown, and skipping never costs anything. */
import { modal } from '../ui/app'; import { h } from '../ui/dom'; import { saveSettings } from '../ui/settings';
export interface Offer { title: string; text: string; win: string; lose: string; skip?: string; how: string; /** Setting that hands this job to the staff for good. */ auto?: 'autoSpot' | 'autoStart' | 'autoPit' | 'autoDuel'; autoText?: string }
export function offer(o: Offer): { result: Promise<boolean>; cancel: () => void } {
  let ok!: (b: boolean) => void; const result = new Promise<boolean>(z => { ok = z; }), row = (c: string, t: string, s: string) => h('div.stake.' + c, h('b', t), h('span', s));
  const close = modal(shut => { const go = (b: boolean) => { shut(); ok(b); }; return [h('h2.comic', { style: { 'font-size': '30px' } }, o.title), h('p', o.text), h('div.stakes', row('up', 'Do it well', o.win), row('down', 'Get it wrong', o.lose), row('same', 'Skip', o.skip ?? 'Nothing gained, nothing lost')), h('p.small.dim', o.how), h('div.row.mt', h('button.grow', { style: { 'min-height': '64px' }, onclick: () => go(false) }, 'Skip'), h('button.primary.grow', { style: { 'min-height': '64px' }, onclick: () => go(true) }, 'Play')), o.auto ? h('button.ghost.sm.mt', { style: { width: '100%' }, onclick: () => { saveSettings({ [o.auto!]: true }); go(false); } }, o.autoText ?? 'Let my crew do these from now on') : null]; }, () => ok(false));
  return { result, cancel: () => { close(); ok(false); } };
}
/** Mini games run at half speed so there is time to look. */
export const SLOW = .5;
