/** Teaching by playing: one short bubble the first time you meet something, and a first-week job list. */
import { h } from './dom'; import { face } from './art'; import { saveSettings, settings } from './settings'; import type { Career } from '../game/career';
const TIPS: Record<string, string> = {
  office: 'Welcome to the glamour. Run it your way, week by week, or press Auto prep and the crew does it all up to the next race. Try not to touch anything hot.',
  car: 'Pick a part, pick how brave to be, and wait. Quick jobs break. Careful jobs cost weeks. That is racing.',
  people: 'Tap a face to see what they are made of. Happy drivers find speed. Unhappy ones find walls.',
  money: 'If this line crosses zero, we sell the coffee machine first. Sponsors fix that. They always want something back.',
  world: 'Standings, calendar and gossip. Two of those are reliable.',
  setup: 'Send it out, listen to the driver, move the sliders. The green band is where we think the sweet spot hides. Every run makes it smaller.',
  service: 'The clock is real. Fix what loses time, leave what only looks bad.'
};
export function coach(k: keyof typeof TIPS | string, who: string, id: string, colors: [string, string]): HTMLElement | null { if (settings.seen['c-' + k] || !TIPS[k]) return null; const el = h('div.coach', h('div', { style: { width: '64px', flex: 'none' }, html: face(id, 52, colors, 1) }), h('div.bubble.grow', h('span.who', who), TIPS[k], h('button.sm', { style: { display: 'block', 'margin-top': '8px' }, onclick: () => { saveSettings({ seen: { ...settings.seen, ['c-' + k]: 1 } }); el.remove(); } }, 'Got it'))); return el; }
/** Shown around the first race of the first career. */
export function firstWeek(c: Career, jump: (t: any, s?: string) => void): HTMLElement | null { if (c.hist.length || c.fin.length > 1 || settings.seen.first) return null; const J: [string, string, boolean, () => void][] = [
  ['Sign a sponsor', 'Somebody has to pay for tires', c.sponsors.length > 0, () => jump('money', 'spons')], ['Start building a part', 'Your car is not going to fix itself', c.projects.length > 0, () => jump('car', 'parts')], ['Meet your driver', 'See what they are good at', !!settings.seen.met, () => { saveSettings({ seen: { ...settings.seen, met: 1 } }); jump('people', 'drivers'); }], ['Go racing', c.fin.length ? 'Auto prep takes you straight to the next one. Next week goes slowly' : 'The race is this week. Press the big button', false, () => jump('world', 'cal')]];
  const n = J.filter(j => j[2]).length; return h('div.card', h('div.row.between', h('h3', c.fin.length ? 'Now run the team' : 'Your first week'), h('span.dim.small', `${n} of ${J.length} done`)), J.map(([t, s, ok, f]) => h('button.ghost', { style: { width: '100%', 'text-align': 'left', display: 'flex', gap: '10px', 'align-items': 'center', 'margin-top': '7px', font: '600 16px Barlow', opacity: ok ? .55 : 1 }, onclick: f }, h('b' + (ok ? '.good' : ''), { style: { font: '800 20px var(--head)', width: '20px' } }, ok ? '✓' : '›'), h('span.grow', h('span', { style: { display: 'block' } }, t), h('span.small.dim', s))))); }

