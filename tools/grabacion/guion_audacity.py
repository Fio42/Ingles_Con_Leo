"""Convierte cualquier guion de grabación (.json) en una hoja para leer grabando en Audacity con etiquetas.

Sirve para todos los cursos: la misma hoja, el mismo atajo (Ctrl+M antes de cada bloque) y el mismo comando para cortar.
Uso:  python tools/grabacion/guion_audacity.py private/grabaciones/pasado-simple/guion-pasado-simple.json
      (escribe GUION_AUDACITY_<nombre>.md junto al guion; no toca nada más)"""
import json, os, sys
try: sys.stdout.reconfigure(errors='replace')
except Exception: pass

def hoja(ruta_guion):
    G = json.load(open(ruta_guion, encoding='utf-8')); items = G['items']
    base = os.path.splitext(os.path.basename(ruta_guion))[0].replace('guion-', '')
    carpeta = os.path.dirname(ruta_guion).replace('/', '\\')
    md = ['# Guion para Audacity: %s (%d bloques)' % (base, len(items)), '',
          '**Mientras grabas solo usas una tecla: Ctrl+M justo antes de empezar cada bloque.** No hace falta contar silencios.', '',
          '- Antes de cada bloque: **Ctrl+M**, y empiezas a hablar. No escribas nada en la etiqueta mientras grabas.',
          '- Dentro de un bloque puedes respirar y hacer pausas normales.',
          '- Si te equivocas: **Ctrl+M otra vez** y repites ese bloque desde el principio. Al terminar, en esa etiqueta escribes **r** (repetición).',
          '- Para no usar un tramo (tos, prueba de micrófono, una pausa larga): Ctrl+M antes y, al terminar, escribe **x** en esa etiqueta.',
          '- No digas los números de los bloques.', '',
          'Al terminar: exporta el audio en WAV y las etiquetas en TXT, y córtalo con:', '',
          '```', 'python tools\\grabacion\\cortar_grabacion.py --guion %s --audio <tu.wav> --etiquetas <etiquetas.txt> --salida <carpeta>' % ruta_guion.replace('/', '\\'), '```', '']
    for k, it in enumerate(items, 1):
        md += ['## [Ctrl+M] Bloque %d de %d · %s' % (k, len(items), it.get('titulo', it['id'])), '', it['texto'], '']
    md += ['---', 'Fin. Detén la grabación (botón cuadrado).']
    out = os.path.join(os.path.dirname(ruta_guion), 'GUION_AUDACITY_%s.md' % base.upper().replace('-', '_'))
    open(out, 'w', encoding='utf-8').write('\n'.join(md)); return out

if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    for r in sys.argv[1:]: print('Escrito:', hoja(r))
