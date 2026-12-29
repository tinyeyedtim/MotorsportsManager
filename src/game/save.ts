import { createStore, del, get, keys, set } from 'idb-keyval'; import SPOOFS from '../data/spoofs.json';
export const SAVE_VERSION = 2; const st = createStore('motorsports-manager', 'saves');
export interface SaveMeta { slot: number; name: string; detail: string; at: number; v: number }
export interface SaveFile { meta: SaveMeta; data: any }
/** Gives every team in a save its new name, wherever the whole name stands. */
function spoofed(v: any): any { const S = SPOOFS as Record<string, string>, n = (s: string) => Object.hasOwn(S, s) ? S[s] : s; if (typeof v === 'string') return n(v); if (Array.isArray(v)) return v.map(spoofed); if (v && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [n(k), spoofed(x)])); return v; }
/** Each step lifts an older save by one version. Add to this list, never edit it. */
const UPGRADES: Record<number, (d: any) => any> = { /* 2: the funny team names of December 2026 */ 1: spoofed };
export function upgrade(f: SaveFile): SaveFile { let v = f.meta.v; while (v < SAVE_VERSION) { f.data = (UPGRADES[v] ?? (d => d))(f.data); if (v === 1) f.meta.name = spoofed(f.meta.name); v++; } f.meta.v = v; if (v > SAVE_VERSION) throw new Error('This save was made by a newer version of the game.'); return f; }
let chain: Promise<unknown> = Promise.resolve(); const q = <T>(f: () => Promise<T>) => { const p = chain.then(f, f); chain = p.catch(() => {}); return p; };
export const writeSave = (slot: number, name: string, detail: string, data: any) => { const copy = structuredClone(data); return q(() => set('slot' + slot, { meta: { slot, name, detail, at: Date.now(), v: SAVE_VERSION }, data: copy } as SaveFile, st)); };
export const readSave = (slot: number) => q(async () => { const f = await get<SaveFile>('slot' + slot, st); return f ? upgrade(f) : null; });
export const deleteSave = (slot: number) => q(() => del('slot' + slot, st));
export const listSaves = () => q(async () => { const out: SaveMeta[] = []; for (const k of await keys(st)) if (String(k).startsWith('slot')) { const f = await get<SaveFile>(k, st); if (f?.meta) out.push(f.meta); } return out.sort((a, b) => b.at - a.at); });
export const freeSlot = async () => { const u = new Set((await listSaves()).map(m => m.slot)); for (let i = 1; i <= 10; i++) if (!u.has(i)) return i; return 0; };
/** The race in progress, kept apart so it can be written every few seconds. */
export const writeLive = (data: any) => { const c = structuredClone(data); return q(() => set('live', c, st)); }; export const readLive = () => q(async () => spoofed(await get<any>('live', st))); export const clearLive = () => q(() => del('live', st));
export async function exportSave(slot: number) { const f = await readSave(slot); if (!f) return; const b = new Blob([JSON.stringify({ game: 'motorsports-manager', ...f })], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `motorsports-manager-${f.meta.name.replace(/[^\w-]+/g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export async function importSave(file: File): Promise<SaveMeta> { let j: any; try { j = JSON.parse(await file.text()); } catch { throw new Error('That file is not a save.'); } if (j?.game !== 'motorsports-manager' || !j.meta || !j.data?.team) throw new Error('That file is not a Motorsports Manager save.'); const slot = await freeSlot(); if (!slot) throw new Error('All 10 slots are full. Delete one first.'); const f = upgrade({ meta: { ...j.meta, slot }, data: j.data }); await q(() => set('slot' + slot, f, st)); return f.meta; }
