"""Página para ESCUCHAR y revisar todas las explicaciones de un curso, sin comandos: se abre con doble clic.

Junta lo que dejó cada corte en <salida>/revision/ESTADO.json (la toma elegida de cada bloque, sus avisos, sus pistas y la
transcripción) con el texto del guion. Si un bloque se regrabó, también deja escuchar la toma anterior.
Marcas «Bien» / «Regrabar» y una nota por bloque, guardadas en el navegador, y un botón que copia el resumen para pegarlo en el chat.
Uso:  python tools/grabacion/pagina_revision.py --guion <guion.json> [--salida <carpeta>] [--destacar 7,13] [--momentos marcas.json]
      marcas.json (opcional): {"exp-13": [[8.1, "bought"], [14.4, "sang"]]} para saltar directo a un segundo."""
import argparse, html, json, os, re, sys
try: sys.stdout.reconfigure(errors='replace')
except Exception: pass

def construir(guion, salida=None, destacar=(), momentos=None):
    G = json.load(open(guion, encoding='utf-8')); items = G['items']
    sal = salida or os.path.dirname(os.path.abspath(guion)); rev = os.path.join(sal, 'revision')
    E = json.load(open(os.path.join(rev, 'ESTADO.json'), encoding='utf-8')); B = E.get('bloques', {})
    mp = os.path.join(rev, 'momentos.json')   # si existe, se reutiliza en cada corte (no se pierde al regrabar)
    if momentos is None and os.path.exists(mp): momentos = json.load(open(mp, encoding='utf-8'))
    M = momentos or {}; esc = html.escape
    if not destacar: destacar = list(M.keys())
    dest = [it for it in items if str(it.get('n')) in destacar or it['id'] in destacar]
    def tarjeta(it, foco):
        b = B.get(it['id'], {}); arch = b.get('archivo')
        h = ['<section class="c%s" data-id="%s" id="b-%s">' % (' foco' if foco else '', esc(it['id']), esc(it['id'])),
             '<h3>Bloque %d · %s</h3>' % (it.get('n', 0), esc(it.get('titulo', '')))]
        if not arch: h.append('<p class="av">Todavía no hay audio de este bloque.</p></section>'); return '\n'.join(h)
        h.append('<audio controls preload="none" src="%s"></audio>' % esc(arch))
        prev = sorted(f for f in os.listdir(rev) if re.fullmatch(re.escape(it['id']) + r'(\.v\d+)?\.mp3', f) and f != arch)
        if prev: h.append('<p class="m">Toma anterior (guardada, no se usa): ' + ' '.join('<a href="%s">%s</a>' % (esc(p), esc(p)) for p in prev) + '</p>')
        if M.get(it['id']):
            h.append('<p class="salta">Escucha con atención: ' + ' '.join('<button data-t="%s">%s (%.0f s)</button>' % (t, esc(w), t) for t, w in M[it['id']]) + '</p>')
        h.append('<p class="t">%s</p>' % esc(it['texto']))
        if b.get('avisos'): h.append('<ul class="av">' + ''.join('<li>%s</li>' % esc(a) for a in b['avisos']) + '</ul>')
        if b.get('transcripcion'):
            h.append('<details><summary>Lo que entendió la transcripción automática (%s%% parecido)</summary><p class="m">%s</p></details>' % (round((b.get('parecido') or 0) * 100), esc(b['transcripcion'])))
        h.append('<p class="bt"><button data-v="ok">Bien</button><button data-v="re">Regrabar</button> <input placeholder="nota (opcional)"> <span class="est"></span></p></section>')
        return '\n'.join(h)
    cuerpo = []
    if dest: cuerpo += ['<h2>Primero estos</h2>'] + [tarjeta(it, True) for it in dest] + ['<h2>Todos los bloques</h2>']
    cuerpo += [tarjeta(it, False) for it in items if it not in dest]
    page = '''<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tus explicaciones: %(curso)s</title>
<style>body{font:16px system-ui;max-width:860px;margin:16px auto;padding:0 14px;color:#1f2430}h1{font-size:24px}.c{border:1px solid #ddd;border-radius:14px;padding:12px 14px;margin:12px 0}
.c.foco{border:2px solid #6366f1}.c.ok{background:#f0fdf4;border-color:#16a34a}.c.re{background:#fef2f2;border-color:#dc2626}h3{margin:0 0 8px;font-size:17px}audio{width:100%%}
.t{line-height:1.5}.m{color:#6b7280;font-size:14px}.av{color:#b45309}.bt button,.salta button,.barra button{margin:4px 6px 4px 0;padding:8px 12px;border-radius:10px;border:1px solid #bbb;background:#fff;font-size:15px;cursor:pointer}
.bt input{padding:7px;border-radius:8px;border:1px solid #ccc;width:min(260px,100%%)}.barra{position:sticky;top:0;background:#fff;padding:8px 0;border-bottom:2px solid #eee;z-index:2}</style>
<h1>Tus explicaciones de %(curso)s</h1>
<p>Escucha cada audio. Si está bien, pulsa <b>Bien</b>; si quieres cambiarlo, <b>Regrabar</b> y escribe por qué. Tus marcas se guardan en este navegador. Al terminar, pulsa <b>Copiar mi revisión</b> y pégala en el chat: del resto me encargo yo. Nada se publica desde aquí.</p>
<div class="barra"><b id="cuenta"></b> <button id="copiar">Copiar mi revisión</button></div>
%(cuerpo)s
<script>
var K='escuchar:%(curso)s',S={};try{S=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
var C=[].slice.call(document.querySelectorAll('.c[data-id]'));
function guarda(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}pinta()}
function pinta(){var ok=0,re=0;C.forEach(function(c){var v=S[c.dataset.id]||{},i=c.querySelector('input');c.classList.toggle('ok',v.v=='ok');c.classList.toggle('re',v.v=='re');
 if(i&&document.activeElement!==i)i.value=v.n||'';var e=c.querySelector('.est');if(e)e.textContent=v.v=='ok'?'bien':v.v=='re'?'para regrabar':'';if(v.v=='ok')ok++;if(v.v=='re')re++;});
 document.getElementById('cuenta').textContent=ok+' bien · '+re+' para regrabar · '+(C.length-ok-re)+' sin revisar';}
C.forEach(function(c){var id=c.dataset.id,a=c.querySelector('audio');
 c.querySelectorAll('.bt button').forEach(function(b){b.onclick=function(){S[id]=S[id]||{};S[id].v=S[id].v==b.dataset.v?'':b.dataset.v;guarda()}});
 var i=c.querySelector('.bt input');if(i)i.onchange=function(){S[id]=S[id]||{};S[id].n=this.value;guarda()};
 c.querySelectorAll('.salta button').forEach(function(b){b.onclick=function(){var t=+b.dataset.t;a.currentTime=Math.max(0,t-2);a.play()}});});
document.getElementById('copiar').onclick=function(){var l=['Revisión de mis explicaciones (%(curso)s):'];C.forEach(function(c){var v=S[c.dataset.id]||{};
 l.push(c.dataset.id+': '+(v.v=='ok'?'bien':v.v=='re'?'regrabar':'sin revisar')+(v.n?' ('+v.n+')':''))});var t=l.join('\\n');
 (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){alert('Copiado. Pégalo en el chat.')},function(){prompt('Copia este texto:',t)})};
pinta();
</script>''' % {'curso': esc(G.get('curso', '')), 'cuerpo': '\n'.join(cuerpo)}
    out = os.path.join(rev, 'ESCUCHAR_TODAS.html'); open(out, 'w', encoding='utf-8').write(page); return out

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--guion', required=True); ap.add_argument('--salida'); ap.add_argument('--destacar', default=''); ap.add_argument('--momentos')
    o = ap.parse_args()
    print('Escrito:', construir(o.guion, o.salida, [x.strip() for x in o.destacar.split(',') if x.strip()], json.load(open(o.momentos, encoding='utf-8')) if o.momentos else None))
