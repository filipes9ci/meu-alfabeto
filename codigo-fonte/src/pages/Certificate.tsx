import { useEffect, useRef, useState } from 'react';
import { Share } from 'lucide-react';
import { useStore } from '../storage/store.ts';
import { deliver } from '../components/ui.tsx';
/** Certificado desenhado no próprio aparelho, pronto para guardar em Fotos. */
export function Certificate({ title, cover, date, final }: { title: string; cover: string; date: Date; final?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), st = useStore(), [msg, setMsg] = useState(''); const name = st.settings.name || (st.settings.gender === 'a' ? 'Pequena leitora' : 'Pequeno leitor');
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d')!, img = new Image(); let live = true;
    const draw = (luma?: HTMLImageElement) => {
      if (!live) return; const w = 1080, h = 1350; c.width = w; c.height = h; x.fillStyle = '#FFF8ED'; x.fillRect(0, 0, w, h); x.fillStyle = final ? '#FFD36A' : '#83BCEB'; x.fillRect(0, 0, w, 470); x.fillStyle = '#80BD91'; x.beginPath(); x.moveTo(0, 430); x.bezierCurveTo(300, 330, 600, 520, w, 390); x.lineTo(w, 560); x.lineTo(0, 560); x.fill(); x.fillStyle = '#FFF8ED'; x.beginPath(); x.moveTo(0, 520); x.bezierCurveTo(350, 450, 700, 590, w, 490); x.lineTo(w, h); x.lineTo(0, h); x.fill();
      if (luma) { const lh = 400, lw = (luma.width / luma.height) * lh; x.drawImage(luma, 130, 110, lw, lh); }
      x.textAlign = 'center'; x.font = '150px serif'; x.fillText(cover, 730, 330, 520); x.fillStyle = '#493B35'; const f = (s: number, b = 800, fam = 'Baloo 2 Variable') => { x.font = `${b} ${s}px "${fam}", "Baloo 2", system-ui, sans-serif`; };
      f(72); x.fillText('Certificado de leitura', w / 2, 660); f(40, 600, 'Nunito Variable'); x.fillText('Este certificado é de', w / 2, 750); x.fillStyle = '#A8480F'; f(100); x.fillText(name, w / 2, 870, 940); x.fillStyle = '#493B35'; f(40, 600, 'Nunito Variable'); x.fillText(final ? 'que completou a' : 'que leu a história', w / 2, 955); f(62); x.fillText(final ? 'Jornada do Pequeno Leitor' : title, w / 2, 1040, 940);
      f(34, 600, 'Nunito Variable'); x.fillText(date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }), w / 2, 1140); f(38, 700); x.fillText('Mundo Mágico da Leitura', w / 2, 1255); x.font = '46px serif'; x.fillText('⭐  ⭐  ⭐', w / 2, 1200);
    };
    img.onload = () => draw(img); img.onerror = () => draw(); void document.fonts.ready.then(() => { img.src = `${import.meta.env.BASE_URL}assets/luma.webp`; }); draw(); return () => { live = false; };
  }, [title, cover, name, final]); // eslint-disable-line
  return <div className="certificate"><canvas ref={ref} role="img" aria-label={`Certificado de leitura de ${name}: ${title}`} /><button className="soft" onClick={() => ref.current?.toBlob(async (b) => { if (b) setMsg((await deliver(b, `certificado ${title}.png`.replace(/[^\p{L}\d .]/gu, ''))) ? 'Pronto!' : ''); })}><Share aria-hidden /> Guardar certificado {msg}</button></div>;
}
