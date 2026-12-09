# Genera los audios del «Escuchar» de Riso con su voz oficial (Kokoro «Alex + Liam», inglés de EE. UU.).
# Entrada: tools/riso-voz/inventario.json (node tools/riso-voz/inventario.js [--piloto]).
# Aplica tools/riso-voz/pronunciaciones.py, nombra cada archivo por su pronunciación final (sin duplicados: dos textos
# que suenan igual comparten audio) y escribe indice.json (texto|significado → archivo) y revision.json (para revisar).
# La velocidad lenta NO necesita archivo propio: el navegador la toca a 0,75 sin cambiar el tono.
# Uso (lo corre Claude): python tools/riso-voz/generar_voz_riso.py <carpeta_modelos> <carpeta_salida> [--prueba]
# --prueba: no genera audio; solo cuenta textos, audios distintos y correcciones de pronunciación (para revisar antes del lote grande).
# Si se corta a la mitad, volver a correrlo continúa: los mp3 que ya existen no se regeneran.
import os, sys, json, hashlib, unicodedata, re
import numpy as np, lameenc
from kokoro_onnx import Kokoro
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from pronunciaciones import corregir

M, OUT = sys.argv[1], sys.argv[2]
PRUEBA = '--prueba' in sys.argv[3:]
os.makedirs(OUT, exist_ok=True)
k = Kokoro(os.path.join(M, 'kokoro-v1.0.onnx'), os.path.join(M, 'voices-v1.0.bin'))
VOZ = 'riso-alex-liam-v1'   # identidad de la voz: si algún día cambia, se regenera todo con otro nombre
a = k.get_voice_style('em_alex'); b = k.get_voice_style('am_liam'); ESTILO = b.copy(); ESTILO[..., :128] = a[..., :128]

def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', str(s).lower()) if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', re.sub(r"[^a-z0-9' ]+", ' ', s)).strip()
def mp3(path, s, sr):
    e = lameenc.Encoder(); e.set_bit_rate(48); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2)
    open(path, 'wb').write(e.encode((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes()) + e.flush())

items = json.load(open(os.path.join(AQUI, 'inventario.json'), encoding='utf-8'))
indice, revision, hechos = {}, [], {}
for it in items:
    texto = it['texto']
    fon = k.tokenizer.phonemize(texto, lang='en-us')
    fon2, corregido = corregir(texto, fon, it.get('significado'))
    clave_archivo = hashlib.sha1((VOZ + '|' + fon2).encode()).hexdigest()[:12]
    archivo = clave_archivo + '.mp3'
    destino = os.path.join(OUT, archivo)
    if archivo not in hechos:
        if PRUEBA: hechos[archivo] = None
        elif os.path.exists(destino) and os.path.getsize(destino) > 1000: hechos[archivo] = round(os.path.getsize(destino) / 6000, 2)   # ya generado (48 kbps = 6.000 bytes/s)
        else:
            s, sr = k.create(fon2, voice=ESTILO, is_phonemes=True, speed=1.0)
            mp3(destino, s, sr); hechos[archivo] = round(len(s) / sr, 2)
        if len(hechos) % 200 == 0: print(len(hechos), 'audios...', flush=True)
    indice[norm(texto) + ('|' + it['significado'] if it.get('significado') else '')] = archivo
    revision.append({'texto': texto, 'tipo': it['tipo'], 'significado': it.get('significado'), 'fonemas': fon2,
                     'eSpeak': fon if corregido else None, 'archivo': archivo, 'segundos': hechos[archivo]})
json.dump({'voz': VOZ, 'audios': indice}, open(os.path.join(OUT, 'indice.json'), 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(revision, open(os.path.join(OUT, 'revision.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('textos:', len(items), '| audios distintos:', len(hechos), '| corregidos:', sum(1 for r in revision if r['eSpeak']))
