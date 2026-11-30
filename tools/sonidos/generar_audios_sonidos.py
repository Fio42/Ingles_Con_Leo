"""Audios de «Sonidos del inglés» con las voces naturales del sitio (Kokoro: local, gratis, sin internet).

Regla de voces (permanente): las palabras, pares mínimos y frases en inglés usan voces naturales (f = af_heart, m = am_michael).
NO son la voz del Profe Leo y nunca se presentan como suya. Sus explicaciones se graban aparte (tools/grabacion).

Crea, sin borrar nada que ya exista:
  audio/sonidos/<palabra>-f.mp3 y -m.mp3      (las 20 palabras, en las dos voces)
  audio/sonidos/frase-<palabra>-1.mp3 (f)      «I said <palabra>.»
  audio/sonidos/frase-<palabra>-2.mp3 (m)      «The next word is <palabra>.»
y escribe audio/sonidos/VERIFICACION.txt: la transcripción fonética que usó la voz para cada audio y si contiene el sonido
esperado (la diferencia del par). Un audio cuyo sonido no coincide se marca REVISAR y no se da por bueno.

Uso (desde la raíz del repo):  python tools/sonidos/generar_audios_sonidos.py [--force]
Requiere: pip install kokoro-onnx lameenc, Node.js y los modelos en tools/.kokoro-models (los mismos de la academia)."""
import json, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, os.path.dirname(AQUI))
import generar_audios_academia as G   # mismas voces, velocidad, volumen y codificación que la academia
import numpy as np
from kokoro_onnx import Kokoro

# Sonido que DEBE aparecer en la transcripción de cada palabra (espeak, inglés de EE. UU.): es lo que distingue al par.
ESPERADO = {'ship': 'ɪ', 'sheep': 'iː', 'sit': 'ɪ', 'seat': 'iː', 'cat': 'æ', 'cut': 'ʌ', 'bed': 'ɛ', 'bad': 'æ', 'pull': 'ʊ', 'pool': 'uː',
            'walk': 'ɔ', 'work': 'ɜː', 'very': 'v', 'berry': 'b', 'think': 'θ', 'sink': 's', 'shoes': 'ʃ', 'choose': 'tʃ', 'yet': 'j', 'jet': 'dʒ'}

def datos():
    js = "const vm=require('vm'),fs=require('fs');const c={};vm.runInNewContext(fs.readFileSync(%s,'utf8'),c);console.log(JSON.stringify(c.SONIDOS))" % json.dumps(os.path.join(RAIZ, 'sonidos-data.js'))
    return json.loads(subprocess.check_output(['node', '-e', js], text=True, encoding='utf-8'))

def main():
    force = '--force' in sys.argv[1:]
    S = datos(); out = os.path.join(RAIZ, 'audio', 'sonidos'); os.makedirs(out, exist_ok=True)
    k = Kokoro(os.path.join(G.MODELOS, 'kokoro-v1.0.onnx'), os.path.join(G.MODELOS, 'voices-v1.0.bin'))
    trabajos = []
    for p in S['pairs']:
        for x in (p['a'], p['b']):
            w = x['w']
            trabajos += [(w + '-f.mp3', w, 'f', w), (w + '-m.mp3', w, 'm', w)]
            for i, c in enumerate(S['carriers']):
                trabajos.append(('frase-%s-%d.mp3' % (w, i + 1), c.replace('{w}', w), 'f' if i == 0 else 'm', w))
    informe, revisar = [], 0
    for f, texto, v, w in trabajos:
        ruta = os.path.join(out, f)
        fon = k.tokenizer.phonemize(texto, 'en-us')
        ok = ESPERADO[w] in fon.replace('.', ' ').split()[-1]   # el sonido tiene que estar en la palabra del par (la última), no en el resto de la frase
        if not ok: revisar += 1
        informe.append('%-26s %-28s %-4s %s %s' % (f, texto, v, fon, 'OK' if ok else 'REVISAR: falta ' + ESPERADO[w]))
        if os.path.exists(ruta) and not force: continue
        s, sr = G.crear(k, texto, G.VOCES[v])
        rms = float(np.sqrt(np.mean(np.square(s)))) or 1.0; s = s * (G.RMS_OBJETIVO / rms)
        pico = float(np.max(np.abs(s))) or 1.0
        if pico > 0.92: s = s * (0.92 / pico)
        audio = np.concatenate([np.zeros(int(sr * 0.05), dtype=np.float32), s, np.zeros(int(sr * 0.25), dtype=np.float32)])
        with open(ruta, 'wb') as fh: fh.write(G.a_mp3(audio, sr))
        print('[OK] %-26s %.1fs' % (f, len(audio) / sr))
    with open(os.path.join(out, 'VERIFICACION.txt'), 'w', encoding='utf-8') as fh:
        fh.write('Transcripción usada por la voz (espeak, en-us) y sonido esperado. REVISAR = escuchar antes de publicar.\n\n' + '\n'.join(informe) + '\n')
    print('Listo: %d audios, %d para revisar.' % (len(trabajos), revisar))
    if revisar: sys.exit(2)

if __name__ == '__main__': main()
