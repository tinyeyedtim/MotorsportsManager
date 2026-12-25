type Kid = Node | string | number | null | undefined | false | Kid[];
/** Tiny element builder: h('button.primary', { onclick }, 'Go') */
export function h<K extends keyof HTMLElementTagNameMap = 'div'>(sel: K | string, a?: Record<string, any> | Kid, ...kids: Kid[]): HTMLElement {
  const [tag, ...cls] = sel.split('.'); const el = document.createElement(tag || 'div'); if (cls.length) el.className = cls.join(' ');
  if (a && typeof a === 'object' && !(a instanceof Node) && !Array.isArray(a)) for (const [k, v] of Object.entries(a)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const [p, q] of Object.entries(v)) el.style.setProperty(p, String(q)); else if (k === 'html') el.innerHTML = v; else if (k in el && typeof v !== 'string') (el as any)[k] = v; else el.setAttribute(k, v === true ? '' : String(v)); }
  else kids.unshift(a as Kid); add(el, kids); return el;
}
export function add(el: Element, kids: Kid[]) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(el, k); else el.append(k instanceof Node ? k : String(k)); } }
export const svg = (markup: string, cls = '') => { const s = document.createElement('span'); s.className = 'svg ' + cls; s.innerHTML = markup; return s; };
export const clear = (el: Element) => { while (el.firstChild) el.firstChild.remove(); return el; };
export const money = (v: number) => { const a = Math.abs(v), s = v < 0 ? '-$' : '$'; return a >= 1e6 ? `${s}${(a / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2)}M` : a >= 1e4 ? `${s}${(a / 1e3).toFixed(a >= 1e5 ? 0 : 1)}K` : `${s}${Math.round(a).toLocaleString('en-US')}`; };
export const lapStr = (t: number) => { if (!Number.isFinite(t) || t <= 0 || t > 1e6) return '--'; const m = Math.floor(t / 60); return m ? `${m}:${(t - m * 60).toFixed(3).padStart(6, '0')}` : t.toFixed(3); };
export const clock = (t: number) => { const H = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = Math.floor(t) % 60; return (H ? H + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
export const ord = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
export const ink = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150 ? '#15171c' : '#fff'; };
