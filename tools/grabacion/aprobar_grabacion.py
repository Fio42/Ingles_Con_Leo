"""Incorpora al curso las explicaciones del Profe Leo que ya revisaste (paso 2 de la grabación continua).

Para cada bloque del guion con su archivo en <salida>/revision/<id>.mp3:
  - lo copia a private/audio/<archivo del guion> (p. ej. private/audio/pasado-simple/leo/exp-01.mp3), el almacenamiento privado del curso;
  - agrega su clave (leo:<curso>:exp-01) a private/contenido/<curso>.audio.json;
  - pone screen.audio = clave en la pantalla correspondiente de private/contenido/<curso>.json (así sale «Escuchar al Profe Leo»).
Nunca sobrescribe: si el destino ya existe, lo deja y avisa. Con --reemplazar, el archivo anterior se MUEVE antes a
<salida>/reemplazados/<fecha>/ (no se borra). Los cambios de los .json se guardan con una copia previa (.antes-<fecha>.json).
Usa la toma elegida en revision/ESTADO.json (o la versión más nueva). Un bloque con avisos no se incorpora sin --aceptar-avisos.
No publica nada: solo copia en tu computadora; publicar es otro paso (git push) que decides tú.
Solo incorpora los bloques que pases con --solo (por ejemplo --solo exp-01,exp-02) o todos con --todos.

Uso:  python tools/grabacion/aprobar_grabacion.py --guion private/grabaciones/pasado-simple/guion-pasado-simple.json --todos"""
import argparse, datetime, json, os, re, shutil, sys
import sys as _sys
try: _sys.stdout.reconfigure(errors='replace'); _sys.stderr.reconfigure(errors='replace')   # CMD de Windows: nunca fallar por una tilde
except Exception: pass
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def ultima(rev, bid):
    """La versión más nueva de revision/<id>.mp3 (<id>.v2.mp3, .v3...)."""
    vs = [(1, os.path.join(rev, bid + '.mp3'))] + [(int(m.group(1)), os.path.join(rev, f)) for f in os.listdir(rev) for m in [re.fullmatch(re.escape(bid) + r'\.v(\d+)\.mp3', f)] if m]
    vs = [v for v in vs if os.path.exists(v[1])]
    return max(vs)[1] if vs else None

def main(argv=None):
    ap = argparse.ArgumentParser(); ap.add_argument('--guion', required=True); ap.add_argument('--salida'); ap.add_argument('--private', default=os.path.join(RAIZ, 'private'))
    ap.add_argument('--solo'); ap.add_argument('--todos', action='store_true'); ap.add_argument('--reemplazar', action='store_true'); ap.add_argument('--aceptar-avisos', action='store_true')
    o = ap.parse_args(argv)
    if not o.solo and not o.todos: raise SystemExit('Indica --solo exp-01,exp-02 o --todos.')
    G = json.load(open(o.guion, encoding='utf-8')); curso = G['curso']
    sal = o.salida or os.path.dirname(os.path.abspath(o.guion)); rev = os.path.join(sal, 'revision')
    quiero = None if o.todos else set(o.solo.split(','))
    est = os.path.join(rev, 'ESTADO.json')
    E = json.load(open(est, encoding='utf-8')) if os.path.exists(est) else {}
    B = E.get('bloques', {})   # formato nuevo: avisos y archivo elegido por bloque
    if E and not o.aceptar_avisos and (not B or quiero is None):
        if not E.get('ok'):
            raise SystemExit('El corte tiene avisos sin revisar (%s). Escucha revision.html; si todo está bien, repite con --aceptar-avisos.' % ('; '.join(E.get('generales', []) + E.get('avisos', []) + E.get('dudas', [])) or 'los bloques no coinciden'))
    sello = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    publico = bool(G.get('publico'))   # Sonidos: audio público en audio/sonidos/leo/ y una lista (manifest.json) que lee la página
    if publico:
        C = A = lec = None; mf = os.path.join(RAIZ, 'audio', curso, 'leo', 'manifest.json')
        MAN = json.load(open(mf, encoding='utf-8')) if os.path.exists(mf) else {}
    else:
        cf = os.path.join(o.private, 'contenido', curso + '.json'); af = os.path.join(o.private, 'contenido', curso + '.audio.json')
        C = json.load(open(cf, encoding='utf-8')); A = json.load(open(af, encoding='utf-8')) if os.path.exists(af) else {}
        lec = {l['id']: l for l in C['lessons']}
    hechos, avisos = 0, []
    for it in G['items']:
        if quiero is not None and it['id'] not in quiero: continue
        b = B.get(it['id'], {})
        if b.get('avisos') and not o.aceptar_avisos:
            avisos.append(it['id'] + ': tiene avisos sin revisar (' + '; '.join(b['avisos']) + '). Escúchalo en revision.html; si está bien, usa --aceptar-avisos'); continue
        src = os.path.join(rev, b['archivo']) if b.get('archivo') else ultima(rev, it['id'])
        if not src or not os.path.exists(src): avisos.append(it['id'] + ': no está en revision/'); continue
        dst = os.path.join(RAIZ, it['archivo']) if publico else os.path.join(o.private, 'audio', it['archivo']); os.makedirs(os.path.dirname(dst), exist_ok=True)
        if os.path.exists(dst):
            if not o.reemplazar: avisos.append(it['id'] + ': ya existe ' + it['archivo'] + ' (usa --reemplazar para cambiarlo)'); continue
            bk = os.path.join(sal, 'reemplazados', sello); os.makedirs(bk, exist_ok=True); shutil.move(dst, os.path.join(bk, os.path.basename(dst)))
        shutil.copy2(src, dst)
        if publico: MAN[it['id']] = os.path.basename(it['archivo'])
        else:
            A[it['clave']] = it['archivo']
            sc = lec[it['leccion']]['screens'][it['pantalla'] - 1]; sc['audio'] = it['clave']
        hechos += 1
    if hechos and publico:
        json.dump(MAN, open(mf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    elif hechos:
        for f, d in ((cf, C), (af, A)):
            if os.path.exists(f): shutil.copy2(f, f[:-5] + '.antes-' + sello + '.json')
            json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('Incorporados: %d' % hechos)
    for a in avisos: print('  ' + a)
    return 0

if __name__ == '__main__': sys.exit(main())
