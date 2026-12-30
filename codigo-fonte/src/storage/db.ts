import type { AppState } from '../engine/types.ts';
import { fresh } from './defaults.ts';
/** IndexedDB guarda tudo; o localStorage recebe uma cópia de segurança do progresso. */
const MIRROR = 'mundo-magico-v2', OLD = 'mundo-magico-progress-v1';
let dbp: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  return (dbp ??= new Promise((res) => {
    try {
      const r = indexedDB.open('mundo-magico', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('gravacoes'); };
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
      setTimeout(() => res(null), 2500);
    } catch { res(null); }
  }));
}
async function tx<T>(store: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await open(); if (!db) return undefined;
  return new Promise((res) => { try { const r = f(db.transaction(store, mode).objectStore(store)); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); } catch { res(undefined); } });
}
type Saved = { savedAt: number; state: AppState };

/** Aceita apenas o formato conhecido e completa o que faltar: um backup antigo ou incompleto nunca quebra o app. */
export function sanitize(x: unknown): AppState | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>, f = fresh();
  if (o.v !== 2) return typeof o.stars === 'number' && Array.isArray(o.completed) ? migrate(o) : null;
  const rec = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, never>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []) as never[];
  const stats: AppState['stats'] = {};
  for (const [k, s] of Object.entries(rec(o.stats)) as [string, AppState['stats'][string]][]) if (s && typeof s.n === 'number' && typeof s.ok === 'number' && Array.isArray(s.recent)) stats[k] = { n: s.n, ok: s.ok, recent: s.recent.slice(-12), last: String(s.last) };
  const phases: AppState['phases'] = {};
  for (const [k, p] of Object.entries(rec(o.phases)) as [string, AppState['phases'][string]][]) if (p && typeof p === 'object') phases[k] = { plays: Number(p.plays) || 0, best: Number(p.best) || 0, passed: !!p.passed, date: String(p.date ?? '') };
  const day = (d: Record<string, unknown>) => ({ date: String(d.date), seconds: Number(d.seconds) || 0, right: Number(d.right) || 0, total: Number(d.total) || 0, games: Number(d.games) || 0, learned: arr(d.learned), phases: arr(d.phases), stories: arr(d.stories), gift: !!d.gift });
  return {
    ...f, onboarded: !!o.onboarded, stars: Math.max(0, Number(o.stars) || 0), stats, phases, placement: arr(o.placement), days: (arr(o.days) as unknown as Record<string, unknown>[]).filter((d) => d && d.date).map(day), storiesRead: arr(o.storiesRead), items: arr(o.items),
    equipped: typeof o.equipped === 'string' ? o.equipped : null, trophies: arr(o.trophies), learnedWith: arr(o.learnedWith), offscreen: rec(o.offscreen), myStories: arr(o.myStories), createdAt: String(o.createdAt ?? f.createdAt),
    settings: { ...f.settings, ...rec(o.settings) },
  };
}
/** Traz estrelas e apelido da primeira versão do app. */
function migrate(o: Record<string, unknown>): AppState {
  const f = fresh(), nm = String(o.childNickname ?? '');
  return { ...f, stars: Number(o.stars) || 0, settings: { ...f.settings, name: nm === 'Exploradora' ? '' : nm.slice(0, 18) } };
}
export async function load(): Promise<AppState> {
  const a = (await tx<Saved>('kv', 'readonly', (s) => s.get('state'))) ?? null;
  let b: Saved | null = null, old: unknown = null;
  try { b = JSON.parse(localStorage.getItem(MIRROR) ?? 'null'); old = JSON.parse(localStorage.getItem(OLD) ?? 'null'); } catch { /* sem acesso */ }
  const best = [a, b].filter((x): x is Saved => !!x?.state).sort((x, y) => y.savedAt - x.savedAt)[0];
  return (best && sanitize(best.state)) ?? (old ? sanitize(old) : null) ?? fresh();
}
export function save(state: AppState) {
  const s: Saved = { savedAt: Date.now(), state };
  try { localStorage.setItem(MIRROR, JSON.stringify(s)); } catch { /* cheio ou bloqueado: o IndexedDB cobre */ }
  void tx('kv', 'readwrite', (o) => o.put(s, 'state'));
}
export const recordings = {
  get: (k: string) => tx<Blob>('gravacoes', 'readonly', (s) => s.get(k)),
  put: (k: string, b: Blob) => tx('gravacoes', 'readwrite', (s) => s.put(b, k)),
  del: (k: string) => tx('gravacoes', 'readwrite', (s) => s.delete(k)),
  keys: async () => ((await tx<IDBValidKey[]>('gravacoes', 'readonly', (s) => s.getAllKeys())) ?? []).map(String),
  clear: () => tx('gravacoes', 'readwrite', (s) => s.clear()),
};
