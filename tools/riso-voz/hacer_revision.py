# Crea la página privada para que Leo revise una tanda de audios de Riso (con los datos dentro: funciona con doble clic).
# Uso: python tools/riso-voz/hacer_revision.py <carpeta_tanda>
import os, sys, json, html
D = sys.argv[1]
r = json.load(open(os.path.join(D, 'revision.json'), encoding='utf-8'))
orden = {'palabra': 1, 'verbo': 2, 'ejemplo': 3, 'libro': 4}
r.sort(key=lambda x: (0 if x['eSpeak'] else 1, orden.get(x['tipo'], 9), x['texto'].lower()))
datos = json.dumps([[x['texto'], x['tipo'], x.get('significado') or '', x['archivo'], 1 if x['eSpeak'] else 0] for x in r], ensure_ascii=False)
pagina = """<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Revisar la voz de Riso · tanda piloto</title><style>
:root{--bg:#0b0f1a;--card:#141a28;--card2:#1c2335;--ink:#eef1f8;--soft:#a9b1c6;--blue:#4a68ff;--ok:#2fbf71;--bad:#ef5a45;--line:rgba(255,255,255,.1)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:860px;margin:0 auto;padding:18px 12px 70px}h1{font-size:1.4rem;margin:.2em 0}.soft{color:var(--soft)}
.box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:12px 0}
h2{font-size:1rem;color:var(--soft);margin:22px 0 8px}
.it{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;margin:6px 0}
.it.ok{border-color:var(--ok)}.it.bad{border-color:var(--bad)}
.tx{flex:1 1 220px;min-width:0;overflow-wrap:anywhere}.tx small{display:block;color:var(--soft)}
.it button{min-height:40px;min-width:44px;border-radius:10px;border:1px solid var(--line);background:var(--card2);color:var(--ink);font:inherit;cursor:pointer;padding:6px 10px}
.it button.on{background:var(--blue)}.it button.vok.sel{background:var(--ok)}.it button.vbad.sel{background:var(--bad)}
input.nota{flex:1 1 100%;background:var(--card2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit;font-size:.9rem;display:none}
.it.bad input.nota{display:block}.tag{font-size:.72rem;background:rgba(74,104,255,.2);color:#9aabff;border-radius:999px;padding:1px 8px;margin-left:6px}
#res{white-space:pre-wrap;background:var(--card2);border-radius:10px;padding:10px;color:var(--soft);font-size:.9rem}
.btn{background:var(--blue);color:#fff;border:0;border-radius:999px;padding:10px 16px;font:inherit;font-weight:700;cursor:pointer;min-height:42px}
</style></head><body><div class="wrap">
<h1>Revisar la voz de Riso · tanda piloto</h1>
<div class="box soft">Son los audios del botón «Escuchar» del chat de Riso. Escucha cada uno (▶ normal, 🐢 lento) y marca ✓ si suena bien o ✗ si algo está mal (y escribe qué). Primero van los <b>corregidos</b>: palabras que se pronuncian distinto según el significado. Se guarda en este navegador. Al final copia el resumen y pégaselo a Claude. Nada de esto está publicado.</div>
<div id="lista"></div>
<div class="box"><b>Resumen</b><div id="res"></div><p><button class="btn" id="copiar">Copiar resumen</button></p></div>
</div><script>
var R = __DATOS__;
var NOM = { palabra:'Palabras del diccionario', verbo:'Verbos irregulares', ejemplo:'Ejemplos', libro:'Frases del libro' };
var K = 'riso_voz_piloto_v1', d = {}; try { d = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) {}
var au = new Audio(), act = null;
function tocar(f, b, lento){ au.pause(); if (act) act.classList.remove('on'); act = b; b.classList.add('on'); au.src = f; au.playbackRate = lento ? 0.75 : 1; au.preservesPitch = true; au.onended = function(){ b.classList.remove('on'); }; au.play().catch(function(){}); }
function guardar(){ try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} res(); }
var c = document.getElementById('lista'), grupo = null;
R.forEach(function(x, i){
  var g = x[4] ? 'Corregidos con la tabla (revisar primero)' : NOM[x[1]];
  if (g !== grupo) { grupo = g; var h = document.createElement('h2'); h.textContent = g; c.appendChild(h); }
  var id = x[0] + '|' + x[2], st = d[id] || {};
  var el = document.createElement('div'); el.className = 'it' + (st.v === 'ok' ? ' ok' : st.v === 'bad' ? ' bad' : '');
  el.innerHTML = '<div class="tx"></div><button>▶</button><button>🐢</button><button class="vok">✓</button><button class="vbad">✗</button><input class="nota" placeholder="¿Qué suena mal?">';
  var tx = el.querySelector('.tx'); tx.textContent = x[0];
  if (x[2]) { var s = document.createElement('small'); s.textContent = 'significado: ' + x[2]; tx.appendChild(s); }
  var bs = el.querySelectorAll('button');
  bs[0].onclick = function(){ tocar(x[3], bs[0], false); }; bs[1].onclick = function(){ tocar(x[3], bs[1], true); };
  function marcar(v){ d[id] = d[id] || {}; d[id].v = v; el.className = 'it ' + (v === 'ok' ? 'ok' : 'bad'); bs[2].classList.toggle('sel', v === 'ok'); bs[3].classList.toggle('sel', v === 'bad'); guardar(); }
  bs[2].onclick = function(){ marcar('ok'); }; bs[3].onclick = function(){ marcar('bad'); };
  if (st.v) { bs[2].classList.toggle('sel', st.v === 'ok'); bs[3].classList.toggle('sel', st.v === 'bad'); }
  var n = el.querySelector('.nota'); n.value = st.n || ''; n.oninput = function(){ d[id] = d[id] || {}; d[id].n = n.value; guardar(); };
  c.appendChild(el);
});
function res(){
  var ok = 0, mal = [], total = R.length;
  R.forEach(function(x){ var st = d[x[0] + '|' + x[2]]; if (!st) return; if (st.v === 'ok') ok++; if (st.v === 'bad') mal.push('- ' + x[0] + (x[2] ? ' (' + x[2] + ')' : '') + (st.n ? ': ' + st.n : '')); });
  document.getElementById('res').textContent = 'Voz de Riso, tanda piloto: ' + ok + ' bien, ' + mal.length + ' mal, ' + (total - ok - mal.length) + ' sin revisar de ' + total + '.' + (mal.length ? '\\nMal:\\n' + mal.join('\\n') : '');
}
document.getElementById('copiar').onclick = function(){ try { navigator.clipboard.writeText(document.getElementById('res').textContent); this.textContent = '¡Copiado!'; } catch (e) {} };
res();
</script></body></html>"""
open(os.path.join(D, 'revisar.html'), 'w', encoding='utf-8').write(pagina.replace('__DATOS__', datos.replace('</', '<\\/')))
print('revisar.html:', len(r), 'audios')
