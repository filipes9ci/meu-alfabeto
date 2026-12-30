import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { Volume2, X } from 'lucide-react';
import { onSpeaking, say } from '../audio/player.ts';
import { get, useStore } from '../storage/store.ts';
import { worlds, type World } from '../content/worlds.ts';
const B = import.meta.env.BASE_URL;
/** Texto de leitura: em maiúsculas por padrão, como na alfabetização; a família pode trocar. */
export const useCase = (lower?: boolean) => { const s = useStore(); return (t: string) => (s.settings.letterCase === 'maiuscula' && !lower ? t.toLocaleUpperCase('pt-BR') : t); };
export function Luma({ face, mood = '', className = '', friend }: { face?: boolean; mood?: '' | 'happy' | 'think' | 'hug'; className?: string; friend?: string | null }) {
  const [talk, setTalk] = useState(false); useEffect(() => onSpeaking(setTalk), []);
  return <span className={`luma ${face ? 'face' : ''} ${mood} ${talk ? 'talk' : ''} ${className}`}>
    <img src={`${B}assets/${face ? 'luma-rosto' : 'luma'}.webp`} alt="Luma, a raposinha exploradora" draggable={false} />
    {mood === 'happy' && <i className="spark" aria-hidden>✨</i>}{mood === 'hug' && <i className="spark" aria-hidden>💛</i>}{mood === 'think' && <i className="spark" aria-hidden>💭</i>}
    {friend && <i className="friend" aria-hidden>{friend}</i>}
  </span>;
}
export const Listen = ({ parts, label = 'Ouvir de novo', big }: { parts: string[]; label?: string; big?: boolean }) =>
  <button className={`listen ${big ? 'big' : ''}`} onClick={() => void say(parts)} aria-label={label}><Volume2 aria-hidden />{big && <span>{label}</span>}</button>;
export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { ref.current?.focus(); const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [onClose]);
  return <div className="veil" onClick={onClose}><div className="dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>{onClose && <button className="round close" onClick={onClose} aria-label="Fechar"><X aria-hidden /></button>}{children}</div></div>;
}
const SPOTS = [[8, 60], [80, 57], [28, 52], [62, 50], [92, 74], [45, 58], [17, 80], [70, 72], [54, 78], [36, 74], [86, 88], [6, 92], [60, 92]];
/** Cenário que cresce: cada fase concluída acrescenta um elemento. */
export function Scene({ world, earned, children, className = '' }: { world: World; earned: number; children?: ReactNode; className?: string }) {
  return <div className={`scene ${className}`} style={{ '--sky': world.sky, '--ground': world.ground } as CSSProperties}>
    <svg className="hills" viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden><path d="M0 70 C70 20 130 40 190 70 S330 30 400 62 V160 H0Z" className="h1" /><path d="M0 104 C80 70 150 88 220 104 S340 84 400 98 V160 H0Z" className="h2" /></svg>
    <span className="cloud a" aria-hidden /><span className="cloud b" aria-hidden />
    {world.props.slice(0, earned).map((p, i) => <span key={i} className="prop" aria-hidden style={{ left: `${SPOTS[i % SPOTS.length][0]}%`, top: `${SPOTS[i % SPOTS.length][1]}%`, animationDelay: `${i * .06}s` }}>{p}</span>)}
    {children}
  </div>;
}
export const worldOf = (id: number) => worlds[id - 1];
export const Stars = ({ n }: { n: number }) => <span className="stars" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'on' : ''} aria-hidden>★</i>)}</span>;
export function Confetti() { if (get().settings.calm) return null; return <div className="confetti" aria-hidden>{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * .08}s`, background: ['#F29A52', '#83BCEB', '#80BD91', '#FFD36A', '#B9A4E8'][i % 5] }} />)}</div>; }
export const pickLine = (a: string[]) => a[Math.floor(Math.random() * a.length)];
/** Compartilha ou baixa um arquivo: no iPhone instalado, abre a folha de compartilhamento. */
export async function deliver(blob: Blob, name: string): Promise<boolean> {
  const f = new File([blob], name, { type: blob.type });
  const phone = matchMedia('(pointer: coarse)').matches;
  if (phone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: name }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
