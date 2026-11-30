"""Grabación continua del Profe Leo: corta UNA grabación larga en un archivo por explicación.

Dos maneras de marcar dónde empieza cada explicación (las dos sirven para cualquier curso):

  A. Con Audacity (recomendada): grabas de corrido y pulsas Ctrl+M justo antes de empezar cada bloque. Al terminar
     exportas el audio en WAV y las etiquetas en TXT (Archivo > Exportar > Exportar etiquetas).
     Qué puedes escribir en una etiqueta (o dejarla vacía):
        (vacía)        el siguiente bloque del guion, en orden (una etiqueta al final, sin voz después, cierra el último)
        r              otra toma del bloque anterior (te equivocaste y lo repites): se usa la nueva y la anterior se aparta
        8 o exp-08     ese bloque concreto (sirve para regrabar uno suelto otro día)
        x              no usar este tramo (una pausa, un café, una prueba de micrófono)
     python tools/grabacion/cortar_grabacion.py --guion <guion.json> --audio toma.wav --etiquetas etiquetas.txt

  B. Con silencios (la de siempre): 3 segundos de silencio entre bloques; si te equivocas, 7 segundos o más y repites.
     python tools/grabacion/cortar_grabacion.py --guion <guion.json> --audio toma.wav

Qué hace, sin borrar ni sobrescribir nada y sin publicar nada:
  1. Copia el original (y las etiquetas) a <salida>/originales/ con fecha y hora. Tu archivo no se toca.
  2. Corta cada toma y la exporta a <salida>/revision/<id>.mp3 (si ya existe, <id>.v2.mp3, .v3...). Lo único que cambia
     del sonido es el volumen general (igual para todo el bloque) y un fundido de 10 ms en los bordes: no se quita ruido
     ni se retoca la voz. Las tomas que no se usan van a revision/apartadas/ (nunca se borran).
  3. Revisa cada toma: cortes que pueden haber dejado fuera una palabra, saturación, volumen muy bajo o distinto al resto,
     volumen que cambia dentro del bloque, ruido de fondo, sonidos repentinos (golpe, clic, tos) y duración rara.
  4. Opcional, gratis y en tu computadora: con --transcribir escucha cada toma con Whisper y la compara con el guion para
     señalar POSIBLES palabras omitidas o cambiadas (pip install faster-whisper; la primera vez descarga el modelo).
  5. Escribe revision/revision.html: cada audio con su texto, sus posibles problemas y botones Aprobar / Regrabar, y al
     final el comando exacto para incorporar solo lo aprobado (aprobar_grabacion.py). ESTADO.json guarda los avisos.

Formatos: WAV (recomendado), FLAC, OGG, MP3; m4a con PyAV.
Requiere: pip install numpy soundfile lameenc av      Opcional: pip install faster-whisper"""
import argparse, csv, datetime, difflib, html, json, os, re, shutil, stat, subprocess, sys, tempfile, unicodedata
try: sys.stdout.reconfigure(errors='replace'); sys.stderr.reconfigure(errors='replace')   # CMD de Windows: nunca fallar por una tilde
except Exception: pass
try:
    import numpy as np
except ImportError:
    raise SystemExit('Falta una pieza. Escribe primero:  pip install numpy soundfile lameenc av')

FRAME = 0.02            # segundos por cuadro de análisis
PAUSA = 2.2             # silencio que separa dos bloques (Leo deja 3 s)
REPETIR = 6.0           # silencio que significa «repito el bloque anterior» (Leo deja 7 s o más)
MIN_BLOQUE = 1.0        # algo más corto que esto es un ruido, una tos o una respiración
PALABRAS_POR_SEG = 2.6  # ritmo normal de una explicación en español
DUDA = 0.7              # un silencio a menos de 0,7 s de PAUSA o de REPETIR es un corte dudoso: se avisa y se pide revisar
RMS_DB = -20.0          # volumen final de la voz (dBFS)
PICO_DB = -1.0
MIN_VOZ = 0.10          # un tramo con sonido más corto que esto en el borde (clic del teclado) no cuenta como voz

def leer(ruta):
    try:
        import soundfile as sf
        x, sr = sf.read(ruta, dtype='float32', always_2d=True)
        return x.mean(axis=1), sr
    except Exception as e:
        try:   # m4a de la Grabadora de Windows o del teléfono: PyAV trae su propio decodificador (pip install av)
            import av
            c = av.open(ruta); st = c.streams.audio[0]; partes = []
            rs = av.audio.resampler.AudioResampler(format='flt', layout='mono', rate=st.rate or 44100)
            for fr in c.decode(st):
                for g in rs.resample(fr): partes.append(g.to_ndarray().reshape(-1))
            return np.concatenate(partes).astype(np.float32), st.rate or 44100
        except ImportError: pass
        ff = shutil.which('ffmpeg')
        if not ff: raise SystemExit('No pude leer %s (%s). Escribe  pip install av  y vuelve a intentarlo.' % (ruta, e))
        tmp = tempfile.mktemp(suffix='.wav')
        subprocess.check_call([ff, '-v', 'error', '-i', ruta, '-ac', '1', '-ar', '44100', tmp])
        import soundfile as sf
        x, sr = sf.read(tmp, dtype='float32'); os.remove(tmp); return x, sr

def db(v): return 20 * np.log10(np.maximum(v, 1e-9))

def energia(x, sr, frame=FRAME):
    n = int(sr * frame); m = len(x) // n
    return db(np.sqrt(np.mean(x[:m * n].reshape(m, n) ** 2, axis=1))) if m else np.zeros(0)

def umbral_voz(e):
    piso, voz = np.percentile(e, 10), np.percentile(e, 90)
    return max(piso + 0.3 * (voz - piso), piso + 6), piso

def detectar(x, sr, pausa=PAUSA, repetir=REPETIR):
    """Modo silencios. Devuelve [(inicio, fin, silencio_antes)] en segundos, ya sin las tomas repetidas, y los descartes."""
    e = energia(x, sr); m = len(e)
    umbral, _ = umbral_voz(e)
    activo = e > umbral
    regiones, i = [], 0
    while i < m:
        if not activo[i]: i += 1; continue
        j = i; ultimo = i
        while j < m:
            if activo[j]: ultimo = j; j += 1; continue
            k = j
            while k < m and not activo[k]: k += 1
            if (k - j) * FRAME >= pausa or k >= m: break
            j = k
        regiones.append([i * FRAME, (ultimo + 1) * FRAME]); i = ultimo + 1
    dudas, i = [], 0
    while i < m:
        if activo[i]: i += 1; continue
        k = i
        while k < m and not activo[k]: k += 1
        if 0 < i and k < m:
            sil = (k - i) * FRAME
            if abs(sil - pausa) < DUDA: dudas.append((i * FRAME, sil, 'silencio de %.1f s: ¿pausa dentro del bloque o cambio de bloque?' % sil))
            elif abs(sil - repetir) < DUDA: dudas.append((i * FRAME, sil, 'silencio de %.1f s: ¿cambio de bloque o «repetir»?' % sil))
        i = k
    bloques, descartes, fin_prev = [], [], 0.0
    for a, b in regiones:
        sil = a - fin_prev; fin_prev = b
        if b - a < MIN_BLOQUE: descartes.append((a, b, 'muy corto (ruido o respiración)')); continue
        if bloques and sil >= repetir:
            pa, pb, _ = bloques.pop(); descartes.append((pa, pb, 'toma repetida: se usa la siguiente'))
        bloques.append((a, b, sil))
    return bloques, descartes, umbral, dudas

# ---------- Modo Audacity: etiquetas ----------
def leer_etiquetas(ruta):
    """Archivo de etiquetas de Audacity: «inicio<TAB>fin<TAB>texto» por línea (las líneas de frecuencia empiezan con \\)."""
    out = []
    for l in open(ruta, encoding='utf-8-sig', errors='replace'):
        if not l.strip() or l.startswith('\\'): continue
        p = l.rstrip('\r\n').split('\t')
        try: a = float(p[0].replace(',', '.')); b = float(p[1].replace(',', '.')) if len(p) > 1 and p[1].strip() else a
        except ValueError: continue
        out.append((a, b, (p[2] if len(p) > 2 else '').strip()))
    return sorted(out, key=lambda t: t[0])

REPITE = {'r', 'repetir', 'repite', 'otra', 'otra vez', 'de nuevo', 'bis'}
IGNORA = {'x', 'no', 'pausa', 'ignorar', 'nada'}

def buscar_bloque(texto, items):
    t = texto.strip().lower()
    for i, it in enumerate(items):
        if it['id'].lower() == t: return i
    if re.fullmatch(r'\d+', t):
        k = int(t)
        for i, it in enumerate(items):
            if it.get('n') == k: return i
        for i, it in enumerate(items):
            mm = re.search(r'(\d+)$', it['id'])
            if mm and int(mm.group(1)) == k: return i
    return None

def voz_en(e, activo, i0, i1):
    """Primer y último cuadro con voz entre i0 e i1, ignorando chispazos más cortos que MIN_VOZ (clic del teclado)."""
    runs, i, mn = [], i0, max(1, int(MIN_VOZ / FRAME))
    while i < i1:
        if not activo[i]: i += 1; continue
        j = i
        while j < i1 and activo[j]: j += 1
        if j - i >= mn: runs.append((i, j))
        i = j
    if not runs: return None
    # pegar tramos separados por pausas normales; la voz útil va del primero al último tramo largo
    return runs[0][0], runs[-1][1], sum(b - a for a, b in runs)

def tomas_por_etiquetas(x, sr, etiquetas, items):
    e = energia(x, sr); m = len(e); umbral, _ = umbral_voz(e); activo = e > umbral
    dur_total = len(x) / sr
    tomas, apartadas, generales = {}, [], []   # tomas: indice de bloque -> dict
    sig, ultimo = 0, None
    if etiquetas:
        pre = voz_en(e, activo, 0, min(m, int(etiquetas[0][0] / FRAME)))
        if pre and (pre[2] * FRAME) >= MIN_BLOQUE: apartadas.append((pre[0] * FRAME, pre[1] * FRAME, 'antes de la primera etiqueta'))
    for k, (a0, b0, texto) in enumerate(etiquetas):
        fin = b0 if b0 > a0 + 0.05 else (etiquetas[k + 1][0] if k + 1 < len(etiquetas) else dur_total)
        i0, i1 = int(a0 / FRAME), min(m, int(fin / FRAME))
        t = texto.strip().lower(); nota = 'etiqueta %d%s' % (k + 1, (' «%s»' % texto) if texto else '')
        v = voz_en(e, activo, i0, i1)
        if k == len(etiquetas) - 1 and k > 0 and not t and (not v or v[2] * FRAME < 0.5):
            continue   # una etiqueta al final, sin voz después: es el cierre del último bloque
        if t in IGNORA:
            if v: apartadas.append((v[0] * FRAME, v[1] * FRAME, nota + ': marcada para no usar'))
            continue
        if t in REPITE: destino = ultimo if ultimo is not None else sig
        elif t:
            destino = buscar_bloque(t, items)
            if destino is None: generales.append('%s no corresponde a ningún bloque: se tomó como el siguiente' % nota); destino = sig
        else: destino = sig
        if not v or v[2] * FRAME < 0.5:
            generales.append('%s (a los %.0f s) no tiene voz: no se usó' % (nota, a0)); continue
        a, b = v[0] * FRAME, v[1] * FRAME
        avisos = []
        # solo es un corte de palabra si en el borde todavía hay voz fuerte (no la cola suave de la última sílaba o la respiración)
        ref = float(np.percentile(e[i0:i1], 90)) if i1 > i0 else 0.0
        if a0 > 0.05 and v[0] - i0 <= 2 and float(np.max(e[i0:i0 + 3])) > ref - 25: avisos.append('empezaste a hablar antes de marcar: puede faltar el comienzo')
        if i1 < m and i1 - v[1] <= 2 and not (b0 > a0 + 0.05) and float(np.max(e[i1 - 3:i1])) > ref - 25: avisos.append('la siguiente marca llegó mientras hablabas: puede estar cortado el final')
        if destino >= len(items):
            apartadas.append((a, b, nota + ': sobra, el guion tiene %d bloques' % len(items)))
            generales.append('%s sobra: el guion tiene %d bloques. ¿Faltó marcar una repetición con r?' % (nota, len(items))); continue
        if destino in tomas:
            prev = tomas[destino]; apartadas.append((prev['a'], prev['b'], 'toma anterior de %s: se usa la de la %s' % (items[destino]['id'], nota)))
            reemplaza = prev['nota']
        else: reemplaza = None
        tomas[destino] = {'a': a, 'b': b, 'nota': nota, 'avisos': avisos, 'reemplaza': reemplaza}
        ultimo, sig = destino, destino + 1
    return tomas, apartadas, generales, umbral

# ---------- Calidad de cada toma ----------
def calidad(x, sr, a, b, umbral):
    s = x[int(a * sr):int(b * sr)]
    if len(s) < sr * 0.2: return {'voz_db': -99, 'piso_db': -99}, []
    p = []
    # saturación: tramos de 3 o más muestras pegadas al máximo
    al = np.abs(s) >= 0.995; cortes = 0
    if al.any():
        d = np.diff(np.concatenate([[0], al.astype(np.int8), [0]])); ini, fin = np.where(d == 1)[0], np.where(d == -1)[0]
        cortes = int(np.sum((fin - ini) >= 3))
    if cortes >= 2: p.append('saturación: la voz llegó al máximo %d veces y se oye rota. Baja un poco la ganancia del micrófono.' % cortes)
    e = energia(s, sr); act = e > umbral
    voz = s[:len(act) * int(sr * FRAME)].reshape(len(act), -1)[act] if act.any() else s.reshape(1, -1)
    voz_db = float(db(np.sqrt(np.mean(voz ** 2))))
    pausas = e[~act]; piso_db = float(np.median(pausas)) if len(pausas) >= 10 else float(np.percentile(e, 5))
    if voz_db < -32: p.append('volumen muy bajo (%.0f dB): acércate un poco al micrófono o sube la ganancia.' % voz_db)
    if piso_db > -55 or voz_db - piso_db < 25:
        p.append('ruido de fondo notable (el silencio suena a %.0f dB; tu voz está %.0f dB por encima). Revisa ventilador, aire o calle.' % (piso_db, voz_db - piso_db))
    ea = e[act]
    if len(ea) >= 30:
        tercios = [float(np.mean(t)) for t in np.array_split(ea, 3)]
        if max(tercios) - min(tercios) > 8: p.append('el volumen cambia dentro del bloque (%.0f dB entre partes): ¿te alejaste o giraste del micrófono?' % (max(tercios) - min(tercios)))
    # sonidos repentinos: subidas bruscas muy por encima de tu voz y que duran poco (golpe, clic, tos)
    e10 = energia(s, sr, 0.01)
    if len(e10) > 20 and act.any():
        ref = float(np.percentile(e[act], 95)); vistos = []
        for i in range(5, len(e10)):
            if e10[i] > ref + 8 and e10[i] - np.mean(e10[i - 5:i]) > 15:
                j = i
                while j < len(e10) and e10[j] > ref + 2: j += 1
                if (j - i) * 0.01 <= 0.25 and (not vistos or i * 0.01 - vistos[-1] > 0.5): vistos.append(i * 0.01)
        for t in vistos[:3]: p.append('sonido repentino a los %.1f s del bloque (golpe, clic o tos).' % t)
    return {'voz_db': round(voz_db, 1), 'piso_db': round(piso_db, 1)}, p

# ---------- Transcripción opcional (Whisper, local y gratis) ----------
NUM = {'0': 'cero', '1': 'uno', '2': 'dos', '3': 'tres', '4': 'cuatro', '5': 'cinco', '6': 'seis', '7': 'siete', '8': 'ocho', '9': 'nueve', '10': 'diez'}
def palabras(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return [NUM.get(w, w) for w in re.findall(r"[a-z0-9]+(?:'[a-z]+)?", t)]

def comparar(guion, oido):
    g, o = palabras(guion), palabras(oido)
    sm = difflib.SequenceMatcher(None, g, o, autojunk=False); pistas = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'delete': pistas.append('posible omisión: «%s»' % ' '.join(g[i1:i2]))
        elif op == 'replace':
            a_, b_ = ''.join(g[i1:i2]), ''.join(o[j1:j2])
            # «were/where», «e d/ede», «didn't/didnt»: la transcripción escribe distinto lo mismo; no es una pista útil
            if difflib.SequenceMatcher(None, a_, b_).ratio() >= 0.8: continue
            pistas.append('posible cambio: guion «%s», se oyó «%s»' % (' '.join(g[i1:i2]), ' '.join(o[j1:j2])))
        elif op == 'insert' and j2 - j1 >= 2: pistas.append('posibles palabras de más: «%s»' % ' '.join(o[j1:j2]))
    return round(sm.ratio(), 2), pistas

def transcriptor(modelo):
    if modelo.lower().endswith('.bin'):   # modelo de whisper.cpp ya descargado (ggml-small.bin): pip install pywhispercpp
        try: from pywhispercpp.model import Model
        except ImportError: raise SystemExit('Para usar %s escribe primero:  pip install pywhispercpp' % modelo)
        w = Model(modelo, n_threads=max(1, (os.cpu_count() or 2)), print_progress=False, print_realtime=False, language='es')
        def oir(s, sr):
            n = int(len(s) * 16000 / sr); s16 = np.interp(np.linspace(0, len(s) - 1, n), np.arange(len(s)), s).astype(np.float32)
            return ' '.join(sg.text.strip() for sg in w.transcribe(s16))
        return oir
    try: from faster_whisper import WhisperModel
    except ImportError: raise SystemExit('Para --transcribir escribe primero:  pip install faster-whisper')
    print('Cargando Whisper (%s). La primera vez se descarga el modelo, puede tardar unos minutos...' % modelo)
    w = WhisperModel(modelo, device='cpu', compute_type='int8')
    def oir(s, sr):
        n = int(len(s) * 16000 / sr); s16 = np.interp(np.linspace(0, len(s) - 1, n), np.arange(len(s)), s).astype(np.float32)
        segs, _ = w.transcribe(s16, language='es', beam_size=5, vad_filter=False, condition_on_previous_text=False)
        return ' '.join(sg.text.strip() for sg in segs)
    return oir

# ---------- Exportar ----------
def a_mp3(s, sr):
    import lameenc
    enc = lameenc.Encoder(); enc.set_bit_rate(128); enc.set_in_sample_rate(sr); enc.set_channels(1); enc.set_quality(2)
    return enc.encode((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes()) + enc.flush()

def preparar(x, sr, a, b):
    """Solo volumen general (una ganancia para todo el bloque) y fundidos de 10 ms: sin quitar ruido ni retocar la voz."""
    s = x[max(0, int((a - 0.12) * sr)):min(len(x), int((b + 0.25) * sr))].astype(np.float32).copy()
    f = int(0.01 * sr)
    if len(s) > 2 * f: s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
    n = int(sr * FRAME); m = max(1, len(s) // n)
    fr = np.sqrt(np.mean(s[:m * n].reshape(m, n) ** 2, axis=1)); vo = fr[fr > np.percentile(fr, 40)]
    rms = float(np.sqrt(np.mean(vo ** 2))) if len(vo) else 1e-3
    s *= 10 ** (RMS_DB / 20) / max(rms, 1e-6)
    pk = float(np.max(np.abs(s))) or 1.0; lim = 10 ** (PICO_DB / 20)
    if pk > lim: s *= lim / pk
    return np.concatenate([np.zeros(int(0.25 * sr), np.float32), s, np.zeros(int(0.4 * sr), np.float32)])

def libre(ruta):
    if not os.path.exists(ruta): return ruta
    base, ext = os.path.splitext(ruta); k = 2
    while os.path.exists('%s.v%d%s' % (base, k, ext)): k += 1
    return '%s.v%d%s' % (base, k, ext)

def main(argv=None):
    ap = argparse.ArgumentParser(description='Corta una grabación larga en un audio por bloque del guion.')
    ap.add_argument('--guion', required=True); ap.add_argument('--audio', required=True)
    ap.add_argument('--etiquetas', help='TXT de etiquetas exportado de Audacity (modo A)')
    ap.add_argument('--salida'); ap.add_argument('--cortes'); ap.add_argument('--pausa', type=float, default=PAUSA); ap.add_argument('--repetir', type=float, default=REPETIR)
    ap.add_argument('--transcribir', action='store_true', help='comparar con el guion usando Whisper local (pip install faster-whisper)')
    ap.add_argument('--modelo', default='small', help='modelo de Whisper: base (rápido), small (mejor, por defecto) o la ruta a un ggml-*.bin de whisper.cpp')
    o = ap.parse_args(argv)
    G = json.load(open(o.guion, encoding='utf-8')); items = G['items']
    for k, it in enumerate(items, 1): it.setdefault('n', k)
    sal = o.salida or os.path.dirname(os.path.abspath(o.guion)); rev = os.path.join(sal, 'revision'); org = os.path.join(sal, 'originales')
    os.makedirs(rev, exist_ok=True); os.makedirs(org, exist_ok=True)
    # 1. copia de seguridad del original y de las etiquetas (nunca se sobrescribe)
    sello = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    copia = libre(os.path.join(org, sello + '_' + os.path.basename(o.audio)))
    shutil.copy2(o.audio, copia); os.chmod(copia, stat.S_IREAD)
    if o.etiquetas:
        ce = libre(os.path.join(org, sello + '_' + os.path.basename(o.etiquetas))); shutil.copy2(o.etiquetas, ce); os.chmod(ce, stat.S_IREAD)
    x, sr = leer(o.audio)
    # 2. tomas: por etiquetas de Audacity, por cortes.csv corregido a mano o por silencios
    generales, dudas = [], []
    if o.etiquetas:
        modo = 'etiquetas de Audacity'
        et = leer_etiquetas(o.etiquetas)
        if not et: raise SystemExit('El archivo de etiquetas está vacío. En Audacity: Archivo > Exportar > Exportar etiquetas.')
        tomas, descartes, generales, umbral = tomas_por_etiquetas(x, sr, et, items)
        faltan = [items[i]['id'] for i in range(len(items)) if i not in tomas]
        # al regrabar bloques sueltos (etiquetas con número) no es un error que falten los demás
        sueltos = any(buscar_bloque(t, items) is not None for _, _, t in et if t.strip() and t.strip().lower() not in REPITE | IGNORA)
        if faltan and not sueltos: generales.append('faltan bloques del guion: ' + ', '.join(faltan))
        filas_in = [(i, tomas[i]) for i in sorted(tomas)]
        cuadra = not faltan or sueltos
    else:
        if o.cortes:
            modo = 'cortes.csv'
            bloques = [(float(r['inicio']), float(r['fin']), 0.0) for r in csv.DictReader(open(o.cortes, encoding='utf-8'))]; descartes = []
            umbral, _ = umbral_voz(energia(x, sr))
        else:
            modo = 'silencios'
            bloques, descartes, umbral, dudas = detectar(x, sr, o.pausa, o.repetir)
        cuadra = len(bloques) == len(items)
        if not cuadra: generales.append('%d bloques encontrados y el guion tiene %d: los archivos se llaman toma-NN y no se asigna nada' % (len(bloques), len(items)))
        filas_in = [((i if cuadra else None), {'a': a, 'b': b, 'nota': 'toma %d' % (i + 1), 'avisos': [], 'reemplaza': None, 'n': i}) for i, (a, b, _) in enumerate(bloques)]
        generales += [d[2] + ' (a los %.0f s)' % d[0] for d in dudas]
    # 3. lo apartado también se exporta para escucharlo
    apar = os.path.join(rev, 'apartadas'); apartadas = []
    for k, (a, b, motivo) in enumerate(descartes, 1):
        os.makedirs(apar, exist_ok=True)
        r = libre(os.path.join(apar, 'apartada-%02d.mp3' % k)); open(r, 'wb').write(a_mp3(preparar(x, sr, a, b), sr)); apartadas.append((os.path.basename(r), a, b, motivo))
    oir = transcriptor(o.modelo) if o.transcribir else None
    filas = []
    for idx, t in filas_in:
        it = items[idx] if idx is not None else None
        a, b = t['a'], t['b']; nombre = (it['id'] if it else 'toma-%02d' % (t['n'] + 1)) + '.mp3'
        dur = b - a; esperado = it['palabras'] / PALABRAS_POR_SEG if it else None
        avisos = list(t['avisos'])
        if esperado and not (0.5 * esperado <= dur <= 1.8 * esperado): avisos.append('dura %.0f s y se esperaban unos %.0f s: ¿corte equivocado o bloque cambiado?' % (dur, esperado))
        med, probs = calidad(x, sr, a, b, umbral); avisos += probs
        sim, pistas, oido = None, [], None
        if oir and it:
            oido = oir(x[int(a * sr):int(b * sr)], sr); sim, pistas = comparar(it['texto'], oido)
            mejor = max(range(len(items)), key=lambda j: comparar(items[j]['texto'], oido)[0])
            if mejor != idx and comparar(items[mejor]['texto'], oido)[0] > sim + 0.25:
                avisos.append('este audio se parece más al bloque %s que a %s: ¿se corrieron los nombres?' % (items[mejor]['id'], it['id']))
        ruta = libre(os.path.join(rev, nombre)); open(ruta, 'wb').write(a_mp3(preparar(x, sr, a, b), sr))
        filas.append({'it': it, 'archivo': os.path.basename(ruta), 'inicio': round(a, 2), 'fin': round(b, 2), 'dur': round(dur, 1),
                      'esperado': round(esperado, 1) if esperado else None, 'avisos': avisos, 'pistas': pistas, 'parecido': sim,
                      'nota': t['nota'], 'reemplaza': t['reemplaza'], 'med': med, 'oido': oido})
    # volumen distinto al resto de las tomas
    niveles = [f['med']['voz_db'] for f in filas if f['med']['voz_db'] > -90]
    if len(niveles) >= 3:
        med = float(np.median(niveles))
        for f in filas:
            d = f['med']['voz_db'] - med
            if abs(d) > 5: f['avisos'].append('volumen distinto al resto (%+.0f dB): se iguala al exportar, pero conviene escucharlo.' % d)
    with open(libre(os.path.join(rev, 'cortes.csv')), 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(['n', 'id', 'inicio', 'fin'])
        for k, f in enumerate(filas, 1): w.writerow([k, f['it']['id'] if f['it'] else '', f['inicio'], f['fin']])
    # 4. ESTADO.json: se suma al anterior (al regrabar un bloque suelto no se pierde lo de los demás)
    ep = os.path.join(rev, 'ESTADO.json')
    try: E = json.load(open(ep, encoding='utf-8')); B = E.get('bloques', {})
    except Exception: B = {}
    for f in filas:
        if f['it']: B[f['it']['id']] = {'archivo': f['archivo'], 'avisos': f['avisos'], 'pistas': f['pistas'], 'transcripcion': f['oido'], 'parecido': f['parecido'], 'fecha': sello}
    ok = bool(cuadra and not generales and not any(f['avisos'] for f in filas))
    json.dump({'ok': ok, 'modo': modo, 'fecha': sello, 'generales': generales, 'bloques': B,
               'avisos': [a for f in filas for a in f['avisos']], 'dudas': [d[2] for d in dudas]},
              open(ep, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    pagina(rev, G, o, sal, copia, modo, filas, apartadas, generales, sello)
    try:   # además, la página con TODOS los bloques del curso (la toma elegida de cada uno), para escuchar sin comandos
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pagina_revision; pagina_revision.construir(o.guion, sal)
    except Exception as e: print('  (no se pudo escribir ESCUCHAR_TODAS.html: %s)' % e)
    print('Original guardado: %s' % copia); print('Modo: %s · tomas: %d · bloques del guion: %d' % (modo, len(filas), len(items)))
    for g in generales: print('  AVISO: ' + g)
    for f in filas:
        for a in f['avisos']: print('  %s: %s' % (f['archivo'], a))
        for p in f['pistas'][:4]: print('  %s (transcripción) %s' % (f['archivo'], p))
    for n, a, b, mo in apartadas: print('  apartada (guardada): %s %.1f-%.1f s, %s' % (n, a, b, mo))
    print('Revisa: %s  (todos los bloques: ESCUCHAR_TODAS.html)' % os.path.join(rev, 'revision.html'))
    if not ok: print('REVISIÓN NECESARIA: escucha los avisos en la página antes de aprobar.')
    return 0 if ok else 2

def pagina(rev, G, o, sal, copia, modo, filas, apartadas, generales, sello):
    E = html.escape; guion = os.path.relpath(os.path.abspath(o.guion)).replace('/', '\\'); salida = os.path.relpath(os.path.abspath(sal)).replace('/', '\\')
    h = ['<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Revisión de grabación</title><style>',
         'body{font:16px system-ui;max-width:980px;margin:18px auto;padding:0 14px}.c{border:1px solid #ddd;border-radius:12px;padding:12px 14px;margin:12px 0}',
         '.c.ok{border-color:#16a34a;background:#f0fdf4}.c.re{border-color:#dc2626;background:#fef2f2}.t{color:#333;line-height:1.45}.av{color:#b45309}.pi{color:#6b7280}',
         '.g{background:#fff7ed;padding:10px;border-radius:10px}.bt button{margin-right:6px;padding:7px 12px;border-radius:10px;border:1px solid #bbb;background:#fff;cursor:pointer;font-size:15px}',
         '.bt button:disabled{opacity:.45;cursor:not-allowed}code,textarea{font:13px monospace}textarea{width:100%;height:58px}.m{font-size:13px;color:#666}</style>',
         '<h1>Revisión de grabación: %s</h1>' % E(G.get('curso', '')),
         '<p class="m">Modo: %s · %s · original guardado (sin tocar) en %s</p>' % (E(modo), E(sello), E(copia)),
         '<p>Escucha cada audio <b>completo</b>: el botón Aprobar se activa al terminar. Si algo no te gusta, pulsa Regrabar. Nada se publica desde aquí: al final tienes el comando para incorporar solo lo aprobado.</p>']
    if generales: h.append('<div class="g"><b>Avisos generales:</b><ul>' + ''.join('<li>%s</li>' % E(g) for g in generales) + '</ul></div>')
    for k, f in enumerate(filas):
        it = f['it']; bid = it['id'] if it else 'toma-%02d' % (k + 1)
        h.append('<div class="c" data-id="%s" data-av="%d">' % (E(bid), 1 if f['avisos'] else 0))
        h.append('<b>%s</b> %s <span class="m">(%s%s)</span>' % (E(bid), E(it['titulo']) if it else '', E(f['nota']), (' · reemplaza a la ' + E(f['reemplaza'])) if f['reemplaza'] else ''))
        h.append('<p><audio controls preload="none" src="%s"></audio> <span class="m">%s s%s · voz %s dB · silencio %s dB</span></p>' % (E(f['archivo']), f['dur'], (' (esperado ~%s s)' % f['esperado']) if f['esperado'] else '', f['med']['voz_db'], f['med']['piso_db']))
        if it: h.append('<p class="t">%s</p>' % E(it['texto']))
        if f['avisos']: h.append('<ul class="av">' + ''.join('<li>%s</li>' % E(a) for a in f['avisos']) + '</ul>')
        if f['parecido'] is not None:
            h.append('<p class="pi">Transcripción automática: %d %% parecido al guion. %s</p>' % (round(f['parecido'] * 100), 'Pistas (la transcripción también se equivoca, sobre todo con palabras en inglés): ' + E('; '.join(f['pistas'][:8])) if f['pistas'] else 'Sin diferencias.'))
            h.append('<details class="pi"><summary>Lo que entendió la transcripción</summary><p>%s</p></details>' % E(f['oido'] or ''))
        h.append('<p class="bt"><button data-v="ok" disabled>Aprobar</button><button data-v="re">Regrabar</button> <span class="m est"></span></p></div>')
    if apartadas:
        h.append('<h2>Apartado (no se usa, pero se guarda)</h2>' + ''.join('<p><audio controls preload="none" src="apartadas/%s"></audio> %s, %.1f-%.1f s: %s</p>' % (E(n), E(n), a, b, E(mo)) for n, a, b, mo in apartadas))
    h.append('<h2>Siguiente paso</h2><p>Incorporar lo aprobado (copia los audios a la carpeta del curso en tu computadora; no publica nada):</p><textarea id="cmdA" readonly></textarea>')
    h.append('<p>Regrabar: en Audacity graba solo estos bloques y antes de cada uno pulsa Ctrl+M y escribe su número en la etiqueta. Luego corta igual que siempre: los nuevos se guardan como versión 2 sin pisar nada.</p><textarea id="cmdR" readonly></textarea>')
    h.append('''<script>
var K='rev:'+location.pathname+':%s',M={};try{M=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
var C=[].slice.call(document.querySelectorAll('.c[data-id]'));
function pinta(){var ok=[],re=[],av=false;C.forEach(function(c){var v=M[c.dataset.id];c.className='c'+(v=='ok'?' ok':v=='re'?' re':'');c.querySelector('.est').textContent=v=='ok'?'aprobado':v=='re'?'para regrabar':'';
 if(v=='ok'){ok.push(c.dataset.id);if(c.dataset.av=='1')av=true}if(v=='re')re.push(c.dataset.id)});
 document.getElementById('cmdA').value=ok.length?'python tools\\\\grabacion\\\\aprobar_grabacion.py --guion %s --salida %s --solo '+ok.join(',')+(av?' --aceptar-avisos':''):'(todavía no aprobaste ningún audio)';
 document.getElementById('cmdR').value=re.length?'Regrabar: '+re.join(', '):'(nada para regrabar)';}
C.forEach(function(c){var a=c.querySelector('audio'),bA=c.querySelector('[data-v=ok]');if(M[c.dataset.id]=='ok')bA.disabled=false;
 a.addEventListener('ended',function(){bA.disabled=false});
 c.querySelectorAll('button').forEach(function(b){b.onclick=function(){M[c.dataset.id]=M[c.dataset.id]==b.dataset.v?'':b.dataset.v;try{localStorage.setItem(K,JSON.stringify(M))}catch(e){}pinta()}})});
pinta();
</script>''' % (E(sello), E(guion).replace('\\', '\\\\'), E(salida).replace('\\', '\\\\')))
    open(os.path.join(rev, 'revision.html'), 'w', encoding='utf-8').write('\n'.join(h))

if __name__ == '__main__': sys.exit(main())
