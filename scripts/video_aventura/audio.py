"""Audio del video «Modo aventura»: efectos de src/juego/sonido.js + música original a 100 BPM.
Uso (desde la raíz): python3 scripts/video_aventura/audio.py  -> salida_video/audio.wav"""
import json, pathlib, subprocess, wave
import numpy as np

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SR = 44100
JS = ("Promise.all([import('./src/juego/sonido.js'), import('./scripts/video_aventura/linea.mjs')])"
      ".then(([s, l]) => console.log(JSON.stringify({ ef: s.EFECTOS, ev: l.SONIDOS, dur: l.DURACION })))")
d = json.loads(subprocess.check_output(['node', '-e', JS], cwd=RAIZ))
N = int(d['dur'] * SR)
rng = np.random.default_rng(7)

def onda(tipo, fase):
    x = fase % 1
    if tipo == 'square': return np.where(x < 0.5, 1.0, -1.0)
    if tipo == 'sawtooth': return 2 * x - 1
    if tipo == 'triangle': return 4 * np.abs(x - 0.5) - 1
    return np.sin(2 * np.pi * x)

def nota(buf, ini, dur, f0, tipo, vol, f1=None):
    n = int(dur * SR); i = int(ini * SR)
    n = min(n, N - i)
    if n <= 0: return
    env = np.minimum(1, np.arange(n) / (0.006 * SR)) * np.exp(-3.5 * np.arange(n) / n) * np.minimum(1, (n - np.arange(n)) / (0.01 * SR))
    if tipo == 'ruido':
        s = rng.uniform(-1, 1, n)
    else:
        f = np.full(n, float(f0)) if f1 is None else f0 * (f1 / f0) ** (np.arange(n) / n)
        s = onda(tipo, np.cumsum(f) / SR)
    buf[i:i + n] += s * env * vol

fx = np.zeros(N)
for t, nombre in d['ev']:
    for ev in d['ef'][nombre]:
        ini, dur, f0, tipo, vol = ev[:5]
        nota(fx, t + ini, dur, f0, tipo, vol, ev[5] if len(ev) > 5 else None)

# Música: cuatro acordes (Do, La menor, Fa, Sol) con bajo y arpegio.
musica = np.zeros(N)
NEGRA = 0.6
acordes = [(130.81, [261.63, 329.63, 392.00, 329.63]), (110.00, [220.00, 261.63, 329.63, 261.63]),
           (87.31, [174.61, 220.00, 261.63, 220.00]), (98.00, [196.00, 246.94, 293.66, 246.94])]
for c in range(int(d['dur'] / (NEGRA * 4)) + 1):
    bajo, arp = acordes[c % 4]; t0 = c * NEGRA * 4
    for b in range(4):
        nota(musica, t0 + b * NEGRA, NEGRA * 0.9, bajo, 'triangle', 0.16)
        for k in range(2):
            nota(musica, t0 + b * NEGRA + k * NEGRA / 2, NEGRA / 2, arp[(b * 2 + k) % 4], 'sine', 0.09)
t = np.arange(N) / SR
ganancia = np.interp(t, [0, 0.5, 34.6, 35.2, 37.5, 38.5, 58.5, 60], [0, 1, 1, 0.3, 0.3, 0.8, 0.8, 0])
mezcla = np.clip(musica * ganancia + fx * 0.9, -1, 1)
(RAIZ / 'salida_video').mkdir(exist_ok=True)
with wave.open(str(RAIZ / 'salida_video' / 'audio.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.repeat(mezcla[:, None], 2, 1) * 32000).astype('<i2').tobytes())
