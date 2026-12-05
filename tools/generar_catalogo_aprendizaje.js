#!/usr/bin/env node
/* CATALOGO DE APRENDIZAJE (3 dic 2026): una sola fuente para que el servidor (correos, perfil del alumno, Riso)
   entienda las respuestas igual que el sitio. Usa las MISMAS funciones del sitio (app.js + temas.js + data.js),
   sin reglas nuevas escritas a mano:
     - cada ejercicio -> su tema (getMistakesItemIndex + diagTemaIdForFound, como "Mis errores")
     - cada tema -> nombre, clase, ficha del glosario, curso de la Academia (y si es gratis)
     - en que niveles hay practica GRATIS de ese tema (freeGrammarItemsOfTema), para no prometer practicas que no existen
   Escribe private/seed-catalogo-aprendizaje.sql (se carga en Supabase) y un resumen en consola.
   Uso: node tools/generar_catalogo_aprendizaje.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const noop = () => {};
const store = {};
const node = () => ({ addEventListener:noop, style:{}, classList:{ add:noop, remove:noop, toggle:noop, contains:()=>false }, setAttribute:noop, getAttribute:()=>null, querySelector:()=>null, querySelectorAll:()=>[], appendChild:noop, insertAdjacentHTML:noop, remove:noop, dataset:{} });
const ctx = {
  console:{ log:noop, warn:noop, error:noop, info:noop }, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout:()=>0, clearTimeout:noop, setInterval:()=>0, URLSearchParams,
  localStorage:{ getItem:k=> k in store ? store[k] : null, setItem:(k,v)=>{ store[k] = String(v); }, removeItem:k=>{ delete store[k]; }, key:i=>Object.keys(store)[i], get length(){ return Object.keys(store).length; } },
  sessionStorage:{ getItem:()=>null, setItem:noop, removeItem:noop },
  document:{ addEventListener:noop, querySelector:()=>null, querySelectorAll:()=>[], getElementById:()=>null, readyState:'complete', documentElement: node(), body: node(), createElement: () => node(), head: node(), cookie:'' },
  location:{ hash:'', search:'', pathname:'/practica.html', href:'' }, navigator:{ userAgent:'node' }, addEventListener:noop, dispatchEvent:noop, Event:function(){},
  MutationObserver:function(){ return { observe:noop }; }, IntersectionObserver:function(){ return { observe:noop }; }, matchMedia:()=>({ matches:false, addEventListener:noop })
};
ctx.window = ctx; ctx.supabase = { createClient: () => ({ auth:{ getSession: async () => ({ data:{ session:null } }), onAuthStateChange: () => ({ data:{ subscription:{ unsubscribe:noop } } }) }, from:()=>({}), rpc: async () => ({}) }) };
vm.createContext(ctx);
['data.js', 'temas.js', 'app.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
const R = vm.runInContext(`(function(){
  const out = { items: [], temas: [], free: [] };
  const index = getMistakesItemIndex();
  index.forEach((found, id) => { const t = diagTemaIdForFound(found); out.items.push([id, t || null, found.kind || null, found.level || null]); });
  const byCourse = {};
  Object.keys(ACADEMIA_COURSE_BY_TEMA).forEach(t => { byCourse[ACADEMIA_COURSE_BY_TEMA[t].course] = t; });
  TEMAS.forEach(t => {
    const c = ACADEMIA_COURSE_BY_TEMA[t.id] || null;
    out.temas.push({ id: t.id, label: t.label, article: t.article || null, glossary: t.glossary || null, family: t.family || null,
      course: c ? c.course : null, course_title: c ? c.title : null, course_free: !!(c && c.gratis) });
    LEVELS.forEach(lv => { const n = freeGrammarItemsOfTema(lv, t.id).length; if(n) out.free.push([t.id, lv, n]); });
  });
  out.courseTema = byCourse;
  return out;
})()`, ctx);
const q = s => s === null || s === undefined ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";
let sql = '-- Semilla del catalogo de aprendizaje. Generada por tools/generar_catalogo_aprendizaje.js. Se puede volver a correr: reemplaza todo.\n';
sql += 'begin;\ndelete from public.learning_items; delete from public.learning_temas; delete from public.learning_free_practice;\n';
for(const t of R.temas) sql += `insert into public.learning_temas (tema_id, label, article, glossary, family, course_id, course_title, course_free) values (${q(t.id)}, ${q(t.label)}, ${q(t.article)}, ${q(t.glossary)}, ${q(t.family)}, ${q(t.course)}, ${q(t.course_title)}, ${t.course_free});\n`;
const items = R.items.filter(r => r[1]);
for(let i = 0; i < items.length; i += 500){
  sql += 'insert into public.learning_items (item_id, tema_id, kind, level) values\n' + items.slice(i, i + 500).map(r => `(${q(r[0])}, ${q(r[1])}, ${q(r[2])}, ${q(r[3])})`).join(',\n') + '\non conflict (item_id) do nothing;\n';
}
for(const f of R.free) sql += `insert into public.learning_free_practice (tema_id, level, n_items) values (${q(f[0])}, ${q(f[1])}, ${f[2]});\n`;
for(const c of Object.keys(R.courseTema)) sql += `update public.learning_temas set course_id = ${q(c)} where tema_id = ${q(R.courseTema[c])} and course_id is null;\n`;
sql += 'commit;\n';
fs.writeFileSync(path.join(root, 'private', 'seed-catalogo-aprendizaje.sql'), sql);
/* 5 dic 2026: version SIN borrados (insert ... on conflict do update) para sincronizar tras agregar ejercicios. Supabase la acepta
   sin pedir confirmacion; no quita filas viejas (si un tema o ejercicio desaparece del sitio, usar la semilla completa de arriba). */
let up = '-- Sincronizacion sin borrados del catalogo. Generada por tools/generar_catalogo_aprendizaje.js.\nbegin;\n';
for(const t of R.temas) up += `insert into public.learning_temas (tema_id, label, article, glossary, family, course_id, course_title, course_free) values (${q(t.id)}, ${q(t.label)}, ${q(t.article)}, ${q(t.glossary)}, ${q(t.family)}, ${q(t.course)}, ${q(t.course_title)}, ${t.course_free}) on conflict (tema_id) do update set label = excluded.label, article = excluded.article, glossary = excluded.glossary, family = excluded.family, course_id = coalesce(excluded.course_id, public.learning_temas.course_id), course_title = coalesce(excluded.course_title, public.learning_temas.course_title), course_free = excluded.course_free;\n`;
for(let i = 0; i < items.length; i += 500){
  up += 'insert into public.learning_items (item_id, tema_id, kind, level) values\n' + items.slice(i, i + 500).map(r => `(${q(r[0])}, ${q(r[1])}, ${q(r[2])}, ${q(r[3])})`).join(',\n') + '\non conflict (item_id) do update set tema_id = excluded.tema_id, kind = excluded.kind, level = excluded.level;\n';
}
for(const f of R.free) up += `insert into public.learning_free_practice (tema_id, level, n_items) values (${q(f[0])}, ${q(f[1])}, ${f[2]}) on conflict (tema_id, level) do update set n_items = excluded.n_items;\n`;
for(const c of Object.keys(R.courseTema)) up += `update public.learning_temas set course_id = ${q(c)} where tema_id = ${q(R.courseTema[c])} and course_id is null;\n`;
up += 'commit;\n';
fs.writeFileSync(path.join(root, 'private', 'sync-catalogo-aprendizaje.sql'), up);
console.info = console.log;
process.stdout.write(`temas ${R.temas.length}, ejercicios con tema ${items.length} de ${R.items.length}, practica gratis tema-nivel ${R.free.length}, sql ${sql.length} bytes\n`);
