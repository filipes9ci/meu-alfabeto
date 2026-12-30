#!/usr/bin/env python3
"""Gera a voz da Luma e empacota em public/voz/.

Voz: Dii, feminina, treinada em português do Brasil (OpenVoiceOS/pipertts_pt-BR_dii).
Licença CC BY-NC-SA 4.0: uso livre SEM fins comerciais, com crédito. Para vender o app, troque a voz.

Uso:  pip install onnxruntime numpy kokoro-onnx   (kokoro-onnx entra só pelo conversor de texto em fonemas; e ffmpeg no sistema)
      baixe e extraia vits-piper-pt_BR-dii-high.tar.bz2 de
      https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models
      python3 tools/gerar-voz.py PASTA_DA_VOZ
"""
import sys, os, re, json, hashlib, subprocess, unicodedata
from concurrent.futures import ProcessPoolExecutor
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(AQUI)
CACHE = os.path.join(AQUI, '.cache-voz'); SR = 22050
# Correções de pronúncia (o sintetizador erra estas palavras)
FIX = {'é': 'ˈɛ', 'olho': 'ˈoljʊ', 'pera': 'pˈeɾæ', 'waffle': 'wˈafoʊ', 'wifi': 'wˌaɪfˈaɪ', 'Wanda': 'wˈɐ̃ŋdæ', 'Yasmin': 'jazmˈiŋ', 'sol': 'sˈɔʊ', 'caracol': 'kˌaɾakˈɔʊ', 'girassol': 'ʒˌiɾasˈɔʊ',
       'A, é, i, ó, u. Essas são as vogais!': 'ˈa, ˈɛ, ˈi, ˈɔ, ˈu. ˈɛsæz sˈɐ̃ʊ̃ æz voɡˈaɪs!'}
ONSET = [('ch', 'ʃ'), ('lh', 'lj'), ('nh', 'ɲ'), ('qu', 'k'), ('rr', 'x'), ('ss', 's'), ('ç', 's'), ('b', 'b'), ('c', 'k'), ('d', 'd'), ('f', 'f'), ('g', 'ɡ'), ('j', 'ʒ'), ('k', 'k'), ('l', 'l'), ('m', 'm'), ('n', 'n'), ('p', 'p'), ('s', 's'), ('t', 't'), ('v', 'v'), ('x', 'ʃ'), ('z', 'z'), ('w', 'w'), ('y', 'j'), ('h', '')]
VOW = {'a': 'a', 'á': 'a', 'â': 'ɐ̃', 'e': 'e', 'é': 'ɛ', 'ê': 'e', 'i': 'i', 'í': 'i', 'o': 'o', 'ó': 'ɔ', 'ô': 'o', 'u': 'u', 'ú': 'u', 'ã': 'ɐ̃', 'õ': 'õ', 'y': 'i'}
CODA = {'r': 'ɾ', 's': 's', 'z': 's', 'l': 'ʊ', 'p': 'p', 'x': 's', 'c': 'k'}

def silaba(s, antes='', quality=None, final=False):
    """Converte uma sílaba escrita em fonemas do português brasileiro."""
    s = s.lower().replace('ff', 'f'); i = 0; on = ''
    m = re.match(r'(gu|qu)(?=[eiéêí])', s)
    if m: on = 'ɡ' if m[1] == 'gu' else 'k'; i = 2
    elif re.match(r'qua', s): on = 'kw'; i = 2
    elif re.match(r'c[eiéêí]', s): on = 's'; i = 1
    elif re.match(r'g[eiéêí]', s): on = 'ʒ'; i = 1
    elif s[0] == 'r': on = 'ɾ' if antes and antes[-1] in 'aeiouáéíóúâêôãõ' else 'x'; i = 1
    elif s[0] == 's' and antes and antes[-1] in 'aeiouáéíóúâêôãõ' and s[:2] != 'ss': on = 'z'; i = 1
    else:
        for o, p in ONSET:
            if s.startswith(o): on = p; i = len(o); break
    if i < len(s) and s[i] in 'rl' and i and s[i:i + 1] and on in ('b', 'k', 'd', 'f', 'ɡ', 'p', 't', 'v'): on += 'r' if s[i] == 'r' else 'l'; i += 1
    r = s[i:]
    if r.startswith('ão'): return on + 'ˈɐ̃ʊ̃'
    if not r: return on
    v = r[0]; q = VOW[v]; rest = r[1:]
    if quality and v in 'eo': q = quality
    if rest[:1] in ('m', 'n') : q = {'a': 'ɐ̃ŋ', 'â': 'ɐ̃ŋ', 'e': 'eɪŋ', 'i': 'iŋ', 'í': 'iŋ', 'o': 'oŋ', 'u': 'uŋ', 'ú': 'uŋ'}[v]; rest = ''
    if final and not rest and v == 'o' and not quality: q = 'ʊ'
    if final and not rest and v == 'e' and not quality: q = 'i'
    if on in ('t', 'd') and q[0] in 'iy': on = {'t': 'tʃ', 'd': 'dʒ'}[on]
    tail = ''.join({'i': 'ɪ', 'u': 'ʊ'}.get(c) or CODA.get(c, '') for c in rest)
    if v == 'e' and rest.startswith('l') or v == 'o' and rest.startswith('l') and not antes: q = {'e': 'ɛ', 'o': 'ɔ'}[v]
    return on + 'ˈ' + q + tail

_k = None
class Voz:
    def __init__(self):
        import onnxruntime as ort, glob
        from kokoro_onnx.tokenizer import Tokenizer
        self.tokenizer = Tokenizer(); m = glob.glob(os.path.join(MODEL, '*.onnx'))[0]; o = ort.SessionOptions(); o.intra_op_num_threads = 1
        self.s = ort.InferenceSession(m, o, providers=['CPUExecutionProvider']); self.mapa = json.load(open(m + '.json'))['phoneme_id_map']
    def create(self, ph, ritmo=1.15, ruido=.4, ruido_dur=.5):
        ids = self.mapa['^'] + self.mapa['_']
        for c in unicodedata.normalize('NFD', ph):
            if c in self.mapa: ids = ids + self.mapa[c] + self.mapa['_']
        ids = ids + self.mapa['$']
        return self.s.run(None, {'input': np.array([ids], np.int64), 'input_lengths': np.array([len(ids)], np.int64), 'scales': np.array([ruido, ritmo, ruido_dur], np.float32)})[0].squeeze().astype(np.float64)
def K():
    global _k
    if _k is None: _k = Voz()
    return _k
def limpa(p): return p
def recorta_final(a):
    """Fica só com o que vem depois da maior pausa."""
    n = 240; e = np.array([np.sqrt((a[i:i + 480] ** 2).mean()) for i in range(0, len(a) - 480, n)]); q = e < .05 * e.max(); b = (0, 0); i = 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if i > 5 and j < len(q) - 8 and j - i > b[0]: b = (j - i, j)
            i = j
        else: i += 1
    return None if b[0] < 8 else a[max(0, (b[1] - 3) * n):]
def solta(ph, ritmo=1.15):
    """Palavra ou sílaba solta: sai mais natural quando dita depois de 'Olha.' e recortada."""
    fim = '' if ph[-1] in '.!?' else '.'
    for _ in range(4):
        a = recorta_final(K().create('ˈoljæ. ' + ph + fim, ritmo))
        if a is not None:
            a = limpa_bordas(corta(a), ph)
            if .14 * SR < len(a) < (.45 + .16 * len(ph)) * SR: return a
    return limpa_bordas(corta(K().create(ph + fim, ritmo)), ph)
def fala(ph, speed):
    return limpa_bordas(corta(K().create(ph, 1 / speed)), ph)
def limpa_bordas(a, ph):
    """O sintetizador deixa um sopro parecido com 's' nas bordas ('bola' soa 'bolas'). Remove quando a palavra não começa/termina com som soprado."""
    n = 240; f = np.fft.rfftfreq(n * 2, 1 / SR); q = []
    for i in range(0, len(a) - 2 * n, n):
        w = a[i:i + 2 * n]; X = np.abs(np.fft.rfft(w * np.hanning(2 * n))) ** 2; q.append((np.sqrt((w ** 2).mean()), X[f > 2500].sum() / (X.sum() + 1e-12)))
    if not q: return a
    m = max(e for e, _ in q); voz = [k for k, (e, h) in enumerate(q) if e > .07 * m and h < .35]
    if not voz: return a
    letras = [c for c in ph if c.isalpha()]; ini, fim = 0, len(a); cons = [c for c in letras if c not in 'aɐeɛiɪoɔuʊyæ']
    if letras[-1] not in 'szʃʒfvxθt':
        c = min(len(a), voz[-1] * n + 2 * n + int(.012 * SR)); fraco = letras[-1] in 'yʊ' and cons and cons[-1] in 'szʃʒfx'
        if not (fraco and len(a) - c > .15 * SR): fim = c
    if letras[0] not in 'szʃʒfvx': ini = max(0, voz[0] * n - int((.045 if letras[0] in 'ptkbdɡ' else .012) * SR))
    b = a[ini:fim].copy(); r = min(len(b) // 4, int(.03 * SR)); b[-r:] *= np.linspace(1, 0, r); return np.concatenate([b, np.zeros(int(.03 * SR))])
def corta(a, th=0.012, pad=0.03):
    e = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); i = np.where(e > th * max(e.max(), .05) / .3)[0]
    if not len(i): return a
    return a[max(0, i[0] - int(pad * SR)): min(len(a), i[-1] + int(2 * pad * SR))]
def nivel(a, alvo=0.1):
    e = np.sqrt(np.convolve(a * a, np.ones(1200) / 1200, 'same')); g = alvo / max(1e-4, np.percentile(e, 90)); a = a * g
    pk = np.abs(a).max(); a = a * min(1, 0.95 / pk) if pk else a
    n = int(.008 * SR); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n); return a

def banda(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def quadros(a, n=480):
    f = np.fft.rfftfreq(n, 1 / SR); W = np.hanning(n); return [(i, a[i:i + n], np.abs(np.fft.rfft(a[i:i + n] * W))) for i in range(0, len(a) - n, n // 2)], f
def chiado(ipa, dur=.85):
    """Prolonga um som soprado (s, f, x, r): mede o espectro do trecho mais 'chiado' da voz e o mantém com ruído de mesmo timbre."""
    a = fala(f'ˈa{ipa}a', .7); qs, f = quadros(a); m = max(np.sqrt((x ** 2).mean()) for _, x, _ in qs)
    r = sorted(((X[f > 2500] ** 2).sum() / (X ** 2).sum(), k) for k, (i, x, X) in enumerate(qs) if len(qs) * .15 < k < len(qs) * .85 and np.sqrt((x ** 2).mean()) > .02 * m)[-4:]
    env = np.sqrt(np.mean([qs[k][2] ** 2 for _, k in r], 0)); env[f < 350] = 0; corte = {'ʃ': 4200, 'x': 2600}.get(ipa); env = env * np.minimum(1, (corte / np.maximum(f, 1)) ** 3) if corte else env; n = int(dur * SR)
    N = np.fft.rfft(np.random.default_rng(7).standard_normal(n)); N *= np.interp(np.fft.rfftfreq(n, 1 / SR), f, env); y = np.fft.irfft(N, n); return y / np.sqrt((y ** 2).mean())
def murmurio(ipa, dur=.85):
    """Prolonga um som com voz (m, n, l) a partir do trecho mais estável antes da vogal."""
    a = fala(ipa * 5 + 'ˈa', .7); v = np.convolve(np.abs(banda(a, 600, 1300)), np.ones(480) / 480, 'same'); on = np.where(v > .45 * v.max())[0][0]
    seg = a[int(on * .3):int(on * .8)]; f0 = banda(seg, 70, 500); ac = np.correlate(f0, f0, 'full')[len(f0) - 1:]; T = 70 + int(np.argmax(ac[70:240])); per = max(4, (len(seg) // T) - 2) * T; x = T
    out = seg[:per + x].copy(); w = np.linspace(0, 1, x)
    while len(out) < dur * SR: out = np.concatenate([out[:-x], out[-x:] * (1 - w) + seg[:x] * w, seg[x:per + x]])
    y = out[:int(dur * SR)]; return y / np.sqrt((y ** 2).mean())
def fonema(p):
    """Som isolado da letra. Contínuos (sss, mmm…) são prolongados; explosivos (b, p, t…) saem curtinhos, sem virar 'bê'."""
    if p in 'aeiou': return solta('ˈ' + p, 1.9)
    ipa = {'j': 'ʒ', 'x': 'ʃ', 'r': 'x', 'g': 'ɡ'}.get(p, p)
    if p in 'bdgkpt':
        a = fala(ipa + 'ə', .9); e = np.convolve(np.abs(a), np.ones(360) / 360, 'same'); on = np.where(e > .5 * e.max())[0][0]
        a = a[:on + int(.075 * SR)].copy(); n = int(.05 * SR); a[-n:] *= np.linspace(1, 0, n) ** 1.5; return a
    if p in 'sfxr': out = chiado(ipa) * .1
    elif p in 'zvj': out = banda(murmurio('m'), 80, 600) * .08 + chiado({'z': 's', 'v': 'f', 'j': 'ʃ'}[p]) * (.03 if p == 'v' else .05)
    else: out = murmurio(ipa) * .1
    n = int(.09 * SR); out[:n] *= np.linspace(0, 1, n); out[-n:] *= np.linspace(1, 0, n); return out

def pedacos(texto, silabas):
    ph = FIX.get(texto) or K().tokenizer.phonemize(texto, 'pt-br'); m = re.search(r'ˈ([^aɐeɛiɪoɔuʊyæ]*)([aɐeɛiɪoɔuʊyæ])', ph); ab = m[2] if m else ''
    depois = len(re.findall(r'[aɐeɛioɔuæyʊ]+', re.sub(r'^[ɪʊ̃]+', '', ph[m.end():]))) if m else 0
    st = max(0, len(silabas) - 1 - depois); out = []; ant = ''
    for i, s in enumerate(silabas):
        p = silaba(s, ant, ab if i == st and ab in 'ɛɔ' else (VOW.get(next((c for c in s if c in VOW and c not in 'u'), 'a')) if i == st and len(silabas) > 1 else None), i == len(silabas) - 1 and i != st)
        out += [nivel(solta(p, 1.2)), np.zeros(int(.32 * SR))]; ant += s
    return np.concatenate(out[:-1])

def ident(t): return hashlib.sha1(t.encode()).hexdigest()[:12]
def um(arg):
    grupo, t, sil = arg; f = os.path.join(CACHE, ident(t) + '.mp3')
    if os.path.exists(f): return
    if t.startswith('@ph:'): a = fonema(t[4:])
    elif t.startswith('@sy:'): a = solta(silaba(t[4:]), 1.25)
    elif t.startswith('@split:'): a = pedacos(t[7:], sil)
    else:
        ph = FIX.get(t) or limpa(K().tokenizer.phonemize(re.sub(r'\s*—\s*', ' ', t).strip(), 'pt-br'))
        a = solta(ph) if len(t.split()) <= 2 else fala(ph, .9)
    a = nivel(a); raw = (np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', f], input=raw, check=True)

def main():
    falas = json.load(open(os.path.join(AQUI, 'falas.json'))); sil = {}
    fonte = open(os.path.join(APP, 'src/content/words.ts')).read().split('const RAW = `')[1].split('`;')[0]
    for l in re.split(r'[|\n]', fonte.strip()): s = l.split(' ')[0].split('-'); sil[''.join(s)] = s
    os.makedirs(CACHE, exist_ok=True)
    jobs = [(g, t, sil.get(t[7:]) if t.startswith('@split:') else None) for g, ts in falas.items() for t in ts]
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        for i, _ in enumerate(ex.map(um, jobs, chunksize=4)):
            if i % 200 == 0: print(i, '/', len(jobs), flush=True)
    pasta = os.path.join(APP, 'public/voz'); os.makedirs(pasta, exist_ok=True); idx = {}
    for velho in os.listdir(pasta): os.remove(os.path.join(pasta, velho))
    for g, ts in falas.items():
        partes = [open(os.path.join(CACHE, ident(t) + '.mp3'), 'rb').read() for t in ts]; tudo = b''.join(partes); pos = 0
        nome = f"{g}-{hashlib.sha1(tudo).hexdigest()[:8]}"  # nome muda com o conteúdo: o iPhone nunca mistura voz velha com nova
        open(os.path.join(pasta, nome + '.mp3'), 'wb').write(tudo)
        for t, b in zip(ts, partes): idx[t] = [nome, pos, len(b)]; pos += len(b)
        print(g, round(pos / 1e6, 2), 'MB')
    json.dump(idx, open(os.path.join(APP, 'src/audio/indice.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
MODEL = sys.argv[1] if len(sys.argv) > 1 else '.'
if __name__ == '__main__': main()
