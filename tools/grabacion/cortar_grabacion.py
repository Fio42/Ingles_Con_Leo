"""Grabación continua del Profe Leo: corta UNA grabación larga en un archivo por explicación.

Cómo graba Leo (ver el guion .md): todo de corrido, 3 segundos de silencio entre bloques; si se equivoca, 7 segundos
o más de silencio y repite el bloque completo (la herramienta se queda con la toma nueva).

Qué hace, sin borrar ni sobrescribir nada:
  1. Copia el original a <salida>/originales/ con fecha y hora (solo lectura). El archivo que diste no se toca.
  2. Detecta las pausas, aparta las tomas repetidas (se guardan en revision/apartadas/, nunca se borran) y compara
     cuántos bloques encontró con los del guion. Un silencio cerca de los límites se marca como CORTE DUDOSO.
  3. Exporta cada bloque a <salida>/revision/<id>.mp3 con volumen normalizado y un respiro de silencio al principio y al final.
     Si ya existe un archivo con ese nombre, escribe <id>.v2.mp3, .v3... (nunca pisa uno anterior).
  4. Escribe <salida>/revision/revision.html (para escuchar y comparar con el texto) y cortes.csv (inicio y fin de cada
     bloque, editable: si un corte no te gusta, cámbialo y vuelve a correr con --cortes).
  5. Avisa si un bloque dura mucho menos o mucho más de lo esperado para su texto (probable corte equivocado).

Uso:  python tools/grabacion/cortar_grabacion.py --guion private/grabaciones/pasado-simple/guion-pasado-simple.json \
          --audio "C:\\Users\\...\\toma-pasado-simple.wav" [--salida private/grabaciones/pasado-simple] [--cortes cortes.csv]
Formatos: WAV, FLAC, OGG o MP3 (con soundfile). Otro formato (m4a del teléfono): se convierte con ffmpeg si está instalado.
Requiere: pip install numpy soundfile lameenc av  (gratis; av lee el m4a de la Grabadora de Windows y del teléfono)."""
import argparse, csv, datetime, html, json, os, shutil, stat, subprocess, sys, tempfile
import sys as _sys
try: _sys.stdout.reconfigure(errors='replace'); _sys.stderr.reconfigure(errors='replace')   # CMD de Windows: nunca fallar por una tilde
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

def detectar(x, sr, pausa=PAUSA, repetir=REPETIR):
    """Devuelve [(inicio, fin, silencio_antes)] en segundos, ya sin las tomas repetidas, y la lista de descartes."""
    n = int(sr * FRAME); m = len(x) // n
    e = db(np.sqrt(np.mean(x[:m * n].reshape(m, n) ** 2, axis=1)))
    piso, voz = np.percentile(e, 10), np.percentile(e, 90)
    umbral = max(piso + 0.3 * (voz - piso), piso + 6)
    activo = e > umbral
    # regiones activas separadas por silencios >= pausa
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
    # silencios dudosos: dentro de un bloque (pausa larga para pensar) o entre bloques, cerca de los umbrales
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

def a_mp3(s, sr):
    import lameenc
    enc = lameenc.Encoder(); enc.set_bit_rate(128); enc.set_in_sample_rate(sr); enc.set_channels(1); enc.set_quality(2)
    return enc.encode((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes()) + enc.flush()

def preparar(x, sr, a, b):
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
    ap = argparse.ArgumentParser(); ap.add_argument('--guion', required=True); ap.add_argument('--audio', required=True)
    ap.add_argument('--salida'); ap.add_argument('--cortes'); ap.add_argument('--pausa', type=float, default=PAUSA); ap.add_argument('--repetir', type=float, default=REPETIR)
    o = ap.parse_args(argv)
    G = json.load(open(o.guion, encoding='utf-8')); items = G['items']
    sal = o.salida or os.path.dirname(os.path.abspath(o.guion)); rev = os.path.join(sal, 'revision'); org = os.path.join(sal, 'originales')
    os.makedirs(rev, exist_ok=True); os.makedirs(org, exist_ok=True)
    # 1. copia de seguridad del original (nunca se sobrescribe)
    sello = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    copia = libre(os.path.join(org, sello + '_' + os.path.basename(o.audio)))
    shutil.copy2(o.audio, copia); os.chmod(copia, stat.S_IREAD)
    x, sr = leer(o.audio)
    # 2. cortes: automáticos o los que Leo corrigió a mano en cortes.csv
    if o.cortes:
        bloques = [(float(r['inicio']), float(r['fin']), 0.0) for r in csv.DictReader(open(o.cortes, encoding='utf-8'))]; descartes, umbral, dudas = [], None, []
    else:
        bloques, descartes, umbral, dudas = detectar(x, sr, o.pausa, o.repetir)
    # Ninguna toma se descarta para siempre: lo apartado también se exporta a revision/apartadas/ para escucharlo.
    apar = os.path.join(rev, 'apartadas'); apartadas = []
    for k, (a, b, motivo) in enumerate(descartes, 1):
        os.makedirs(apar, exist_ok=True)
        r = libre(os.path.join(apar, 'apartada-%02d.mp3' % k)); open(r, 'wb').write(a_mp3(preparar(x, sr, a, b), sr)); apartadas.append((os.path.basename(r), a, b, motivo))
    cuadra = len(bloques) == len(items)
    filas, avisos = [], []
    for i, (a, b, _) in enumerate(bloques):
        it = items[i] if cuadra else None
        nombre = (it['id'] if it else 'toma-%02d' % (i + 1)) + '.mp3'
        dur = b - a; esperado = it['palabras'] / PALABRAS_POR_SEG if it else None
        estado = 'OK'
        if esperado and not (0.5 * esperado <= dur <= 1.8 * esperado): estado = 'REVISAR: dura %.0f s y se esperaban unos %.0f s' % (dur, esperado)
        if estado != 'OK': avisos.append('%s %s' % (nombre, estado))
        ruta = libre(os.path.join(rev, nombre)); open(ruta, 'wb').write(a_mp3(preparar(x, sr, a, b), sr))
        filas.append({'n': i + 1, 'archivo': os.path.basename(ruta), 'inicio': round(a, 2), 'fin': round(b, 2), 'dur': round(dur, 1), 'esperado': round(esperado, 1) if esperado else '', 'estado': estado, 'it': it})
    with open(libre(os.path.join(rev, 'cortes.csv')), 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(['n', 'id', 'inicio', 'fin'])
        for f in filas: w.writerow([f['n'], f['it']['id'] if f['it'] else '', f['inicio'], f['fin']])
    # 4. página de revisión
    h = ['<!DOCTYPE html><meta charset="utf-8"><title>Revisión de grabación</title><style>body{font:16px system-ui;max-width:900px;margin:20px auto;padding:0 14px}td{vertical-align:top;padding:8px;border-bottom:1px solid #ddd}.r{color:#b45309;font-weight:700}.e{color:#b91c1c;font-weight:700}</style>',
         '<h1>Revisión: %s</h1><p>Original guardado en: %s</p>' % (html.escape(G.get('curso', '')), html.escape(copia)),
         '<p class="%s">%d bloques encontrados, %d en el guion. %s</p>' % ('' if cuadra else 'e', len(bloques), len(items), 'Los nombres se asignaron en orden.' if cuadra else 'NO coinciden: los archivos se llaman toma-NN y no se asigna nada. Revisa las pausas o corrige cortes.csv y vuelve a correr con --cortes.')]
    if dudas: h.append('<p class="e">Cortes dudosos, revísalos antes de aprobar: ' + '; '.join('a los %.0f s, %s' % (d[0], d[2]) for d in dudas) + '</p>')
    if apartadas: h.append('<p>Apartado (no se usa, pero se guarda en revision/apartadas/ para que lo escuches): ' + '; '.join('<a href="apartadas/%s">%s</a> %.1f-%.1f s (%s)' % (html.escape(n), html.escape(n), a, b, html.escape(mo)) for n, a, b, mo in apartadas) + '</p>')
    h.append('<table><tr><th>#</th><th>Texto del guion</th><th>Audio</th><th>Duración</th><th>Estado</th></tr>')
    for f in filas:
        t = html.escape(f['it']['titulo'] + ': ' + f['it']['texto']) if f['it'] else ''
        h.append('<tr><td>%d</td><td>%s</td><td><audio controls preload="none" src="%s"></audio><br>%s</td><td>%s s%s</td><td class="%s">%s</td></tr>' % (
            f['n'], t, html.escape(f['archivo']), html.escape(f['archivo']), f['dur'], (' (esperado ~%s s)' % f['esperado']) if f['esperado'] else '', '' if f['estado'] == 'OK' else 'r', html.escape(f['estado'])))
    h.append('</table>'); open(os.path.join(rev, 'revision.html'), 'w', encoding='utf-8').write('\n'.join(h))
    print('Original: %s' % copia); print('Bloques: %d de %d %s' % (len(bloques), len(items), 'OK' if cuadra else 'NO COINCIDEN'))
    for a in avisos: print('  ' + a)
    for d in dudas: print('  CORTE DUDOSO a los %.0f s: %s' % (d[0], d[2]))
    for n, a, b, mo in apartadas: print('  apartada (guardada): %s %.1f-%.1f s, %s' % (n, a, b, mo))
    print('Revisa: %s' % os.path.join(rev, 'revision.html'))
    if not cuadra or avisos or dudas: print('REVISIÓN NECESARIA: no apruebes hasta escuchar los avisos de arriba.')
    json.dump({'ok': bool(cuadra and not avisos and not dudas), 'bloques': len(bloques), 'guion': len(items), 'avisos': avisos, 'dudas': [d[2] for d in dudas]}, open(os.path.join(rev, 'ESTADO.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return 0 if cuadra and not avisos and not dudas else 2

if __name__ == '__main__': sys.exit(main())
