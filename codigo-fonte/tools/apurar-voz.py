#!/usr/bin/env python3
"""Controle de qualidade da voz: gera variações de cada fala e guarda a que um reconhecedor de fala entende melhor.

Uso (depois de gerar-voz.py):  pip install sherpa-onnx numpy
  baixe sherpa-onnx-whisper-small de https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models
  python3 tools/apurar-voz.py PASTA_DA_VOZ PASTA_WHISPER   e rode gerar-voz.py de novo para empacotar.
O resultado de cada fala fica em tools/voz-conferida.json (1 = entendida exatamente)."""
import sys, os, re, json, difflib, unicodedata, subprocess, importlib.util
from concurrent.futures import ProcessPoolExecutor
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); KOK, WHI = sys.argv[1], sys.argv[2]
_s = importlib.util.spec_from_file_location('gv', os.path.join(AQUI, 'gerar-voz.py')); g = importlib.util.module_from_spec(_s); _s.loader.exec_module(g); g.MODEL = KOK
R = None; GUIA = None
def som(s):
    """Compara pelo som, não pela grafia: 'sou'='sol', 'servo'='cervo'."""
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower().replace('ç', 's')) if not unicodedata.combining(c)); s = re.sub(r'[^a-z ]', '', s)
    for a, b in [('ch', 'x'), ('sh', 'x'), ('qu(?=[ei])', 'k'), ('gu(?=[ei])', 'g~'), ('g(?=[ei])', 'j'), ('g~', 'g'), ('c(?=[ei])', 's'), ('c', 'k'), ('ss', 's'), ('w', 'u'), ('y', 'i'), ('h', ''), (r'l\b', 'u'), (r'z\b', 's'), (r'o\b', 'u'), (r'e\b', 'i'), ('n(?=[pb])', 'm'), ('ou', 'o')]: s = re.sub(a, b, s)
    return s.replace(' ', '')
def ouvir(a):
    global R
    if R is None:
        import sherpa_onnx; R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=WHI + '/small-encoder.int8.onnx', decoder=WHI + '/small-decoder.int8.onnx', tokens=WHI + '/small-tokens.txt', language='pt', task='transcribe', num_threads=1)
    s = R.create_stream(); s.accept_waveform(g.SR, a.astype('float32')); R.decode_stream(s); return s.result.text
def nota(t, a):
    global GUIA; z = np.zeros(4000)
    if len(t.split()) <= 2:
        if GUIA is None: GUIA = g.nivel(g.fala(g.limpa(g.K().tokenizer.phonemize('A palavra que eu vou falar agora é', 'pt-br')), .9))
        o = ouvir(np.concatenate([z, GUIA, z, a, z, z])); o = re.sub(r'^.*?\b(agora|hora)\b[ ,.:]*(é|e|à|a|há)?\b[ ,.:]*', '', o, flags=re.I)
    else: o = ouvir(np.concatenate([z, a, z]))
    x, y = som(t), som(o); return (1.0 if x == y else difflib.SequenceMatcher(None, x, y).ratio() * .99), o.strip()
def um(arg):
    grupo, t = arg; f = os.path.join(g.CACHE, g.ident(t) + '.mp3'); curto = len(t.split()) <= 2
    base = g.FIX.get(t) or g.limpa(g.K().tokenizer.phonemize(re.sub(r'\s*—\s*', ' ', t).strip(), 'pt-br')); melhor = (-1, None, '')
    A = base.replace('æ', 'a')
    if curto: ops = [lambda: g.solta(base), lambda: g.fala(A + '.', .84), lambda: g.solta(base, 1.3), lambda: g.fala(base + '.', .87), lambda: g.solta(A), lambda: g.fala(base.replace('æ', 'ɐ') + '.', .8), lambda: g.solta(base, 1.05), lambda: g.solta(A, 1.3)]
    else: ops = [lambda: g.fala(base, .9), lambda: g.fala(base, .85), lambda: g.fala(base, .95), lambda: g.fala(A, .88)]
    for f_op in ops:
        a = g.nivel(f_op()); n, o = nota(t, a)
        if n > melhor[0]: melhor = (n, a, o)
        if n >= (1 if curto else .97): break
    raw = (np.clip(melhor[1], -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(g.SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', f], input=raw, check=True)
    return t, round(melhor[0], 3), melhor[2]
if __name__ == '__main__':
    falas = json.load(open(os.path.join(AQUI, 'falas.json'))); saida = os.path.join(AQUI, 'voz-conferida.json')
    feito = json.load(open(saida)) if os.path.exists(saida) else {}; vistos = set(feito); jobs = []
    for gr in ['palavras', 'base', 'frases', 'historias']:
        for t in falas[gr]:
            if t[0] != '@' and t not in vistos: vistos.add(t); jobs.append((gr, t))
    with ProcessPoolExecutor(2) as ex:
        for i, (t, n, o) in enumerate(ex.map(um, jobs)):
            feito[t] = [n, o]
            if i % 20 == 0: json.dump(feito, open(saida, 'w'), ensure_ascii=False, indent=0); print(i, '/', len(jobs), flush=True)
    json.dump(feito, open(saida, 'w'), ensure_ascii=False, indent=0); v = [x[0] for x in feito.values()]; print('exatas', sum(x == 1 for x in v), 'boas', sum(x >= .8 for x in v), 'de', len(v))
