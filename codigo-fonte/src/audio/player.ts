import idx from './indice.json';
import { get } from '../storage/store.ts';
import { recordings } from '../storage/db.ts';
import { wordMap } from '../content/words.ts';
/** Um único tocador para o app todo: nunca há duas falas ao mesmo tempo. */
const index = idx as unknown as Record<string, [string, number, number]>;
const el = new Audio(); el.preload = 'auto'; (el as HTMLAudioElement & { playsInline: boolean }).playsInline = true;
const packs = new Map<string, Promise<ArrayBuffer>>();
const own = new Map<string, Blob>();
let run = 0, stopNow: (() => void) | null = null, url = '', unlocked = false;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const listeners = new Set<(on: boolean) => void>();
export const onSpeaking = (f: (on: boolean) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const tell = (on: boolean) => listeners.forEach((f) => f(on));

const pack = (g: string) => { let p = packs.get(g); if (!p) { p = fetch(`${import.meta.env.BASE_URL}voz/${g}.mp3`).then((r) => { if (!r.ok) throw new Error('voz indisponível'); return r.arrayBuffer(); }); p.catch(() => packs.delete(g)); packs.set(g, p); } return p; };
export async function preload() { for (const k of await recordings.keys()) { const b = await recordings.get(k); if (b) own.set(k, b); } for (const g of new Set(Object.values(index).map((x) => x[0]))) await pack(g).catch(() => {}); }
/** O iPhone só libera som depois do primeiro toque: destrava o tocador nesse momento. */
export function unlock() { if (unlocked) return; unlocked = true; if (!stopNow) { el.src = SILENT; el.play().catch(() => { unlocked = false; }); } }
export const setOwn = (k: string, b: Blob | null) => { if (b) own.set(k, b); else own.delete(k); };
export const hasClip = (t: string) => t in index;
export const hush = () => { run++; stopNow?.(); stopNow = null; el.pause(); try { speechSynthesis?.cancel(); } catch { /* */ } tell(false); };

const wait = (ms: number) => new Promise<void>((r) => { const t = setTimeout(done, ms); function done() { clearTimeout(t); stopNow = null; r(); } stopNow = done; });
function playBlob(b: Blob): Promise<void> {
  return new Promise((res) => {
    URL.revokeObjectURL(url); url = URL.createObjectURL(b); let guard = 0;
    const done = () => { clearTimeout(guard); el.onended = el.onerror = null; stopNow = null; res(); };
    stopNow = done; el.onended = done; el.onerror = done; el.src = url; el.volume = get().settings.volume;
    guard = window.setTimeout(done, 20000); el.play().catch(done);
  });
}
/** Vozes brasileiras instaladas no aparelho (no iPhone, a Luciana). O Safari entrega a lista com atraso. */
export const deviceVoices = (): SpeechSynthesisVoice[] => ('speechSynthesis' in window ? speechSynthesis.getVoices().filter((x) => /^pt[-_]br/i.test(x.lang)) : []);
export const onVoices = (f: () => void) => { if (!('speechSynthesis' in window)) return () => {}; speechSynthesis.addEventListener?.('voiceschanged', f); const t = setTimeout(f, 600); return () => { clearTimeout(t); speechSynthesis.removeEventListener?.('voiceschanged', f); }; };
const useDevice = () => get().settings.voice === 'aparelho' && deviceVoices().length > 0;
function synth(t: string): Promise<void> {
  return new Promise((res) => {
    const text = t.startsWith('@split:') ? (wordMap.get(t.slice(7))?.syllables.join(', ') ?? t.slice(7)) : t.replace(/^@sy:/, '').replace(/^@ph:.*/, ''); if (!text || !('speechSynthesis' in window)) return res();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'; u.rate = 0.85; u.volume = get().settings.volume;
    const vs = deviceVoices(), v = vs.find((x) => x.name === get().settings.voiceName) ?? vs.find((x) => /luciana/i.test(x.name)) ?? vs[0]; if (v) u.voice = v;
    const g = window.setTimeout(done, 2500 + text.length * 160); function done() { clearTimeout(g); stopNow = null; res(); }
    u.onend = done; u.onerror = done; stopNow = done; speechSynthesis.speak(u);
  });
}
/** Fala uma sequência. Aceita textos do índice, "@ph:m" (som), "@sy:ma" (sílaba), "@split:bola" (pedacinhos) e "@pausa:600". */
export async function say(parts: string[], o: { auto?: boolean; onPart?: (i: number, ms: number) => void } = {}): Promise<boolean> {
  hush(); if (o.auto && !get().settings.narration) return false;
  const me = run; tell(true);
  for (let i = 0; i < parts.length; i++) {
    const t = parts[i]; if (me !== run) return false;
    if (t.startsWith('@pausa:')) { o.onPart?.(i, +t.slice(7)); await wait(+t.slice(7)); continue; }
    const mine = own.get(t); let blob: Blob | null = mine ?? null, ms = 0;
    if (!blob && index[t] && (t.startsWith('@ph:') || !useDevice())) { try { const [g, pos, len] = index[t]; const buf = await pack(g); blob = new Blob([buf.slice(pos, pos + len)], { type: 'audio/mpeg' }); ms = len / 5; } catch { /* usa a voz do aparelho */ } }
    if (me !== run) return false;
    o.onPart?.(i, ms || t.length * 75);
    if (blob) await playBlob(blob); else await synth(t);
  }
  if (me === run) tell(false);
  return me === run;
}
