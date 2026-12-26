export type SeriesKey = 'karting' | 'formula_3' | 'formula_2' | 'formula_1' | 'dirt' | 'stock_regional' | 'stock_second' | 'stock_truck' | 'stock_cup' | 'rally_national' | 'rally' | 'endurance';
export type Mode = 'push' | 'normal' | 'fuel' | 'tires';
export interface Skills { pace: number; racecraft: number; consistency: number; tireCare: number; fuelSave: number; wet: number; starts: number; ovals: number; road: number; dirt: number; feedback: number; stamina: number; aggression: number; market: number }
/** Car stats, 0-100. 50 is an average car for that year. */
export interface CarStats { power: number; reliability: number; downforce: number; drag: number; grip: number; braking: number; weight: number; tireCare: number; fuelUse: number; pitAccess: number }
export interface Entry { id: string; name: string; num: string; team: string; colors: [string, string]; player: boolean; skills: Skills; car: CarStats; setup: number; crew: number; spotter: number; strategist: number; cls?: number; /** Everyone who shares this car in a 24-hour race. */ mates?: { id: string; name: string; skills: Skills }[] }
export interface Layout { km: number; turns: number; pts: number[]; bridge?: [number, number] }
export interface Track { name: string; place: string; kind: 'road' | 'street' | 'oval' | 'kart'; shape?: string; bank?: number; dirt?: boolean; layouts: Record<string, Layout> }
export interface Compound { key: string; name: string; short: string; color: string; pace: number; wear: number; wet: number }
export interface Stint { tire: string; toLap: number }
export interface Plan { name: string; stints: Stint[]; estimate: number; risk: string }
export interface RaceConfig {
  seed: number; series: SeriesKey; year: number; trackId: string; trackName: string; kind: Track['kind']; dirt: boolean; bank: number; km: number;
  laps: number; fullLaps: number; entries: Entry[]; weather: 'auto' | 'dry' | 'wet' | 'mixed'; fuelScale: number; wearScale: number; playerPlans: Record<string, Plan>; autoPits: boolean; qualifyingDone?: string[]; night?: boolean; dayNight?: boolean; drivers?: number; anchor?: number; /** Different look for one-off events. */ skin?: { kind?: string; theme?: string };
}
