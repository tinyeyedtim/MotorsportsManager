export interface Settings { music: number; sfx: number; engine: number; difficulty: 'easy' | 'normal' | 'hard'; bigText: boolean; reduceMotion: boolean; noFlash: boolean; leftHand: boolean; battery: boolean; units: 'mph' | 'kmh'; autoPit: boolean; autoSpot: boolean; autoStart: boolean; autoDuel: boolean; raceMode: 'full' | 'key'; vibrate: boolean; speech: boolean; raceLength: number; seen: Record<string, number> }
const D: Settings = { music: .5, sfx: .8, engine: .55, difficulty: 'normal', bigText: false, reduceMotion: false, noFlash: false, leftHand: false, battery: false, units: 'mph', autoPit: false, autoSpot: false, autoStart: false, autoDuel: false, raceMode: 'full', vibrate: true, speech: true, raceLength: 25, seen: {} };
const load = (): Settings => { try { return { ...D, ...JSON.parse(localStorage.getItem('mm-settings') ?? '{}') }; } catch { return { ...D }; } };
export const settings: Settings = load();
export function saveSettings(p: Partial<Settings> = {}) { Object.assign(settings, p); try { localStorage.setItem('mm-settings', JSON.stringify(settings)); } catch { /* private mode: settings last for this visit */ } applySettings(); }
export function applySettings() { const b = document.body.classList; b.toggle('bigtext', settings.bigText); b.toggle('reduce', settings.reduceMotion); b.toggle('left', settings.leftHand); }
export const speed = (kmh: number) => settings.units === 'mph' ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`;
export const dist = (km: number) => settings.units === 'mph' ? `${(km / 1.609).toFixed(2)} mi` : `${km.toFixed(2)} km`;
export const buzz = (p: number | number[]) => { if (settings.vibrate) try { navigator.vibrate?.(p); } catch { /* not supported */ } };
