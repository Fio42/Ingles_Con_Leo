# Sistema central de audios de Inglés con Leo (2 dic 2026). Incremental: genera solo lo nuevo o lo que cambió, revisa
# cada audio con controles automáticos (tools/audio/calidad.py), deja lo dudoso para revisión humana y NUNCA publica solo.
#
#   python tools/audio/audios.py generar <lote.json>      genera lo que falte (a private/audio-staging/), con controles
#   python tools/audio/audios.py revisar <lote> <pagina.html>   página para escuchar lo dudoso (y una muestra de lo bueno)
#        (con --todos al final, la página trae TODOS los audios del lote: para lotes nuevos que Leo quiere oír completos)
#   python tools/audio/audios.py estado                    resumen del registro
#   python tools/audio/audios.py aprobar <lote>            copia a audio/ lo aprobado (SOLO con autorización de Leo)
#
# lote.json: {"lote": "nombre", "items": [{"texto": "...", "voz": "riso", "significado": "vivir", "destino": "audio/riso/x.mp3"}]}
#   Opcional por audio: "velocidad": 0.9 y "formato": "academia" (mismo acabado que los cursos de la Academia; lo usan los lotes academia-*).
# Voces: cada personaje tiene las suyas (VOCES). La voz de Riso es solo de Riso. Las grabaciones del Profe Leo no pasan por aquí.
import os, sys, json, hashlib, shutil, unicodedata, re, datetime
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
sys.path.insert(0, AQUI); sys.path.insert(0, os.path.join(AQUI, '..', 'riso-voz'))
from calidad import revisar_audio
from pronunciaciones import corregir

REGISTRO = os.path.join(AQUI, 'registro.json')
STAGING = os.path.join(RAIZ, 'private', 'audio-staging')
MODELOS = os.path.join(RAIZ, 'tools', '.kokoro-models')

# Voces por personaje. «estilo» = voz de Kokoro o mezcla (timbre de la 1.ª + entonación de la 2.ª).
VOCES = {
    'riso':        {'motor': 'kokoro', 'estilo': ('em_alex', 'am_liam'), 'personaje': 'riso'},
    'academia-f':  {'motor': 'kokoro', 'estilo': 'af_heart', 'personaje': 'academia'},
    'academia-m':  {'motor': 'kokoro', 'estilo': 'am_michael', 'personaje': 'academia'},
    'ejercicios-f1': {'motor': 'kokoro', 'estilo': 'af_bella', 'personaje': 'ejercicios'},
    'ejercicios-f2': {'motor': 'kokoro', 'estilo': 'af_nicole', 'personaje': 'ejercicios'},
    'ejercicios-m1': {'motor': 'kokoro', 'estilo': 'am_fenrir', 'personaje': 'ejercicios'},
    'ejercicios-m2': {'motor': 'kokoro', 'estilo': 'am_puck', 'personaje': 'ejercicios'},
    # Voces de Azure (las mismas de Edge, con licencia comercial): requieren una cuenta de pago S0 (decisión de Leo).
    'azure-ava':   {'motor': 'azure', 'estilo': 'en-US-AvaMultilingualNeural', 'personaje': 'ejercicios'},
    'azure-andrew': {'motor': 'azure', 'estilo': 'en-US-AndrewMultilingualNeural', 'personaje': 'ejercicios'},
    'azure-jenny': {'motor': 'azure', 'estilo': 'en-US-JennyNeural', 'personaje': 'ejercicios'},
}

def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', str(s)) if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', s).strip()
def cargar(): return json.load(open(REGISTRO, encoding='utf-8')) if os.path.exists(REGISTRO) else {}
def guardar(r): json.dump(r, open(REGISTRO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

_kokoro = {}
def kokoro(estilo):
    from kokoro_onnx import Kokoro
    if 'k' not in _kokoro: _kokoro['k'] = Kokoro(os.path.join(MODELOS, 'kokoro-v1.0.onnx'), os.path.join(MODELOS, 'voices-v1.0.bin'))
    k = _kokoro['k']
    if isinstance(estilo, tuple):
        a = k.get_voice_style(estilo[0]); b = k.get_voice_style(estilo[1]); st = b.copy(); st[..., :128] = a[..., :128]; return k, st
    return k, estilo

def sintetizar(voz, texto, significado, ruta, opc=None):
    """Escribe el mp3 y devuelve (fonemas usados, corregido).
    opc (opcional, por audio del lote): velocidad (1.0 por defecto) y formato 'academia' = el mismo acabado de los cursos de la
    Academia (tools/generar_audios_academia.py): volumen parejo, 50 ms de silencio al inicio y 200 ms al final, mp3 de 96 kbps."""
    v = VOCES[voz]; opc = opc or {}
    if v['motor'] == 'kokoro':
        import numpy as np, lameenc
        k, st = kokoro(v['estilo'])
        fon = k.tokenizer.phonemize(texto, lang='en-us'); fon2, cor = corregir(texto, fon, significado)
        s, sr = k.create(fon2, voice=st, is_phonemes=True, speed=float(opc.get('velocidad', 1.0)))
        kbps = 48
        if opc.get('formato') == 'academia':
            s = s * (0.07 / (float(np.sqrt(np.mean(np.square(s)))) or 1.0)); pico = float(np.max(np.abs(s))) or 1.0
            if pico > 0.92: s = s * (0.92 / pico)
            s = np.concatenate([np.zeros(int(sr * 0.05), dtype=np.float32), s.astype(np.float32), np.zeros(int(sr * 0.2), dtype=np.float32)]); kbps = 96
        e = lameenc.Encoder(); e.set_bit_rate(kbps); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2)
        open(ruta, 'wb').write(e.encode((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes()) + e.flush())
        return fon2, cor
    raise RuntimeError('La voz ' + voz + ' usa Azure: falta una cuenta de pago S0 (decisión de Leo). No se generó nada.')

def opciones(it):
    """Opciones de síntesis de un audio del lote (solo las que no son las de siempre)."""
    return {k: it[k] for k in ('velocidad', 'formato') if k in it and it[k] not in (None, 1, 1.0)}

def clave(voz, texto, significado, opc=None):
    partes = [voz, json.dumps(VOCES[voz]['estilo']), norm(texto), significado or '']
    if opc: partes.append(json.dumps(opc, sort_keys=True))   # sin opciones la clave es la misma de antes (no se regenera nada viejo)
    return hashlib.sha1(('|'.join(partes).encode())).hexdigest()[:14]

def generar(lote_path):
    L = json.load(open(lote_path, encoding='utf-8')); r = cargar(); os.makedirs(STAGING, exist_ok=True)
    nuevos = reus = 0
    for it in L['items']:
        voz = it.get('voz', 'riso'); sig = it.get('significado'); opc = opciones(it); i = clave(voz, it['texto'], sig, opc)
        ruta = os.path.join(STAGING, i + '.mp3')
        if i in r and os.path.exists(ruta):
            reus += 1; r[i].setdefault('lotes', []); L['lote'] in r[i]['lotes'] or r[i]['lotes'].append(L['lote']); continue
        fon, cor = sintetizar(voz, it['texto'], sig, ruta, opc)
        qc = revisar_audio(ruta, it['texto'], sig, cor)
        r[i] = {'texto': it['texto'], 'voz': voz, 'personaje': VOCES[voz]['personaje'], 'significado': sig, 'fonemas': fon,
                'corregido': cor, 'destino': it.get('destino'), 'opciones': opc or None, 'staging': os.path.relpath(ruta, RAIZ).replace(os.sep, '/'),
                'estado': qc['estado'], 'motivos': qc['motivos'], 'segundos': qc['segundos'], 'aprobado': False,
                'lotes': [L['lote']], 'fecha': datetime.date.today().isoformat()}
        nuevos += 1
    guardar(r); est = {}
    for v in r.values():
        if L['lote'] in v.get('lotes', []): est[v['estado']] = est.get(v['estado'], 0) + 1
    print(f"lote {L['lote']}: {nuevos} nuevos, {reus} reutilizados, estados {est}")

def estado():
    r = cargar(); res = {}
    for v in r.values(): k = (v['personaje'], v['estado'], 'aprobado' if v['aprobado'] else 'sin aprobar'); res[k] = res.get(k, 0) + 1
    for k, n in sorted(res.items()): print(' · '.join(k), n)

def aprobar(lote):
    """Copia a su destino público los audios del lote que pasaron o que Leo aprobó. SOLO con autorización de Leo."""
    if '--autorizado-por-leo' not in sys.argv:
        sys.exit('Bloqueado: copiar audios al sitio requiere la autorización de Leo. Repite con --autorizado-por-leo.')
    r = cargar(); n = 0
    for v in r.values():
        if lote in v.get('lotes', []) and (v['estado'] == 'ok' or v.get('aprobado_humano')):
            if not v.get('destino'): continue
            d = os.path.join(RAIZ, v['destino']); os.makedirs(os.path.dirname(d), exist_ok=True)
            shutil.copy2(os.path.join(RAIZ, v['staging']), d); v['aprobado'] = True; n += 1
    guardar(r); print('copiados a audio/:', n)

def revisar(lote, salida, muestra=0.1):
    """Página para escuchar: todos los 'falla'/'revisar' + una muestra al azar de los 'ok' (control de los controles)."""
    import random, html as H
    r = cargar(); items = [(i, v) for i, v in r.items() if lote in v.get('lotes', [])]
    ok = [x for x in items if x[1]['estado'] == 'ok']; random.seed(lote)
    sel = [x for x in items if x[1]['estado'] != 'ok'] + random.sample(ok, max(1, int(len(ok) * muestra)) if ok else 0)
    base = os.path.dirname(os.path.abspath(salida)); filas = []
    for i, v in sel:
        src = os.path.relpath(os.path.join(RAIZ, v['staging']), base).replace(os.sep, '/')
        filas.append(f"<tr class='{v['estado']}'><td>{H.escape(v['texto'])}<br><small>{H.escape(v.get('significado') or '')}</small></td>"
                     f"<td><audio controls preload=none src='{src}'></audio></td><td>{v['estado']}<br><small>{H.escape('; '.join(v['motivos']))}</small></td>"
                     f"<td><label><input type=radio name='{i}' value=si> bien</label> <label><input type=radio name='{i}' value=no> mal</label></td></tr>")
    open(salida, 'w', encoding='utf-8').write(
        "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>Revisar " + H.escape(lote) + "</title>"
        "<style>body{font:15px system-ui;margin:12px}table{border-collapse:collapse;width:100%}td{border-bottom:1px solid #ddd;padding:6px;vertical-align:top;overflow-wrap:anywhere}"
        ".falla{background:#fde8e8}.revisar{background:#fff7df}audio{max-width:220px}</style>"
        f"<h1>Revisar lote {H.escape(lote)}</h1><p>{len(sel)} audios: todos los dudosos y una muestra de los que pasaron solos.</p>"
        "<table>" + ''.join(filas) + "</table><button onclick=\"navigator.clipboard.writeText(JSON.stringify(Object.fromEntries([...document.querySelectorAll('input:checked')].map(e=>[e.name,e.value]))))\">Copiar resultado</button>")
    print('página:', salida, len(sel), 'audios')

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'generar': generar(sys.argv[2])
    elif cmd == 'revisar': revisar(sys.argv[2], sys.argv[3], 1.0 if '--todos' in sys.argv else 0.1)
    elif cmd == 'estado': estado()
    elif cmd == 'aprobar': aprobar(sys.argv[2])
    else: print(__doc__ if __doc__ else 'Usa: generar <lote.json> | estado | aprobar <lote>')
