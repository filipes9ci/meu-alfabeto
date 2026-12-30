import { useSyncExternalStore } from 'react';
import type { AppState, Day } from '../engine/types.ts';
import { load, save } from './db.ts';
import { fresh } from './defaults.ts';
import { today } from '../engine/mastery.ts';
let state: AppState = fresh(), ready = false, timer = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const get = () => state;
export function update(f: (s: AppState) => AppState) { state = f(state); emit(); clearTimeout(timer); timer = window.setTimeout(() => save(state), 150); }
export const flush = () => { if (ready) { clearTimeout(timer); save(state); } };
export async function boot() { state = await load(); ready = true; emit(); void navigator.storage?.persist?.().catch(() => false); }
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
export const emptyDay = (date: string): Day => ({ date, seconds: 0, right: 0, total: 0, learned: [], phases: [], stories: [], games: 0 });
export const dayOf = (s: AppState, d = today()) => s.days.find((x) => x.date === d) ?? emptyDay(d);
export function withDay(s: AppState, f: (d: Day) => Day): AppState { const d = today(); return { ...s, days: [...s.days.filter((x) => x.date !== d), f(dayOf(s, d))].slice(-120) }; }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
