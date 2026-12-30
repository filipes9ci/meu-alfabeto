import type { Kind } from '../content/worlds.ts';
/** Chave de habilidade: L:letra, S:sílaba, W:palavra, P:consciência fonológica, T:traçado, F:frase, Q:pontuação, H:história */
export type Key = string;
export type Opt = { id: string; label?: string; emoji?: string; say?: string[]; dots?: number };
type Base = { id: string; kind: Kind; say: string[]; title: string; keys: Key[]; lower?: boolean };
export type Question =
  | (Base & { type: 'choice'; show?: { emoji?: string; text?: string; big?: boolean }; options: Opt[]; answer: string; sound?: string[] })
  | (Base & { type: 'build'; emoji?: string; slots: string[]; given?: (string | null)[]; tiles: string[]; joiner: 'letra' | 'silaba' | 'palavra'; full: string; sayFull: string[] })
  | (Base & { type: 'hunt'; target: string; grid: string[] })
  | (Base & { type: 'memory'; cards: { id: string; pair: string; label?: string; emoji?: string; say: string[] }[] })
  | (Base & { type: 'bingo'; grid: string[]; calls: string[] })
  | (Base & { type: 'trace'; glyphs: string; copy: boolean; sayAfter: string[] });
export type Stat = { n: number; ok: number; recent: { ok: boolean; kind: string; d: string }[]; last: string };
export type Settings = {
  name: string; gender: 'a' | 'o'; letterCase: 'maiuscula' | 'normal'; narration: boolean; effects: boolean; volume: number;
  calm: boolean; level: 'auto' | 'facil' | 'desafio'; unlockAll: boolean; voice: 'luma' | 'aparelho'; voiceName: string;
};
export type Day = { date: string; seconds: number; right: number; total: number; learned: string[]; phases: string[]; stories: string[]; games: number; gift?: boolean };
export type AppState = {
  v: 2; onboarded: boolean; settings: Settings; stars: number; stats: Record<Key, Stat>;
  phases: Record<string, { plays: number; best: number; passed: boolean; date: string }>;
  placement: string[]; days: Day[]; storiesRead: string[]; items: string[]; equipped: string | null; trophies: string[];
  learnedWith: string[]; offscreen: Record<string, string>; myStories: { id: string; picks: [string, string][]; date: string }[]; createdAt: string;
};
