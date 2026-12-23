/* =========================================================
   Riso AI · «Recuerda entre días» (dic 2026). Sin IA, sin servidor, sin costo.
   Guarda en ESTE navegador, en el espacio de la cuenta (clave «riso_memoria_v1@@u:<id>», el mismo aislamiento por
   cuenta que usa el resto del sitio: dos cuentas en un equipo compartido nunca ven la memoria de la otra; sin cuenta no
   se guarda nada) un resumen mínimo:
     - el último tema del que se habló (id y nombre),
     - la última recomendación (qué, para qué tema o curso, y el punto de partida para saber después si la siguió),
     - la fecha, y el día del último saludo (como mucho un saludo de seguimiento al día).
   Nunca guarda el texto de la conversación. Al abrir a Riso AI otro día, un seguimiento breve y real: «La última vez te
   recomendé…; vi que lo practicaste» SOLO si el perfil del servidor (my_learning_profile) lo demuestra; si no se puede
   comprobar, se ofrece de nuevo sin culpa; si no hay datos, saludo normal. La persona puede borrarlo cuando quiera.
   ========================================================= */
(function (root) {
  'use strict';
  if (root.RisoMemoria) return;
  var BASE = 'riso_memoria_v1', SEP = '@@u:', ID_RE = /^[\w.-]{1,100}$/, AUTH_RE = /^sb-.*-auth-token$/;
  function ls() { try { return root.localStorage || null; } catch (e) { return null; } }
  // La cuenta de esta página: la de LeoScope (app.js) si está; si no, la sesión guardada por Supabase (misma regla).
  // Sesión ilegible o sin cuenta: null (no se guarda nada).
  function cuenta() {
    try { if (root.LeoScope && typeof root.LeoScope.uid === 'function') { var u = root.LeoScope.uid(); return u && ID_RE.test(u) ? u : null; } } catch (e) {}
    var L = ls(); if (!L) return null;
    try {
      for (var i = 0; i < L.length; i++) {
        var k = L.key(i) || ''; if (!AUTH_RE.test(k)) continue;
        var v = JSON.parse(L.getItem(k) || 'null'), us = v && (v.user || (v.currentSession && v.currentSession.user)), id = us && us.id;
        return typeof id === 'string' && ID_RE.test(id) ? id : null;
      }
    } catch (e) {}
    return null;
  }
  function clave(uid) { uid = uid || cuenta(); return uid ? BASE + SEP + uid : null; }
  function leer(uid) { var k = clave(uid), L = ls(); if (!k || !L) return null; try { var m = JSON.parse(L.getItem(k) || 'null'); return m && m.v === 1 ? m : null; } catch (e) { return null; } }
  function escribir(m, uid) { var k = clave(uid), L = ls(); if (!k || !L) return false; try { m.v = 1; L.setItem(k, JSON.stringify(m)); return true; } catch (e) { return false; } }
  // ---------- Objetivo y nivel dichos en esta sesión ----------
  // Solo en la pestaña (sessionStorage: se va al cerrarla) y por cuenta. Se guardan etiquetas propias («un call center», «cero»), nunca el texto.
  var SES = 'riso_sesion_v1';
  function leerSesion() { try { var x = JSON.parse(root.sessionStorage.getItem(SES) || 'null'); return x && x.u === (cuenta() || '') ? x.d || {} : {}; } catch (e) { return {}; } }
  function anotarSesion(d) { try { root.sessionStorage.setItem(SES, JSON.stringify({ u: cuenta() || '', d: { meta: d.meta || null, nivel: d.nivel || null, trabajo: d.trabajo || null } })); return true; } catch (e) { return false; } }
  function olvidarSesion() { try { root.sessionStorage.removeItem(SES); } catch (e) {} try { root.RisoCharla._int.olvidarSesion(); } catch (e) {} }
  function borrar(uid) { olvidarSesion(); var k = clave(uid), L = ls(); if (!k || !L) return false; try { L.removeItem(k); return true; } catch (e) { return false; } }
  function hoyStr(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function diaDe(ms) { return ms ? hoyStr(new Date(ms)) : ''; }

  // ---------- anotar ----------
  function anotarTema(t, o) {
    o = o || {};
    if (!t || !t.id) return false;
    var m = leer(o.uid) || {};
    m.tema = { id: String(t.id).slice(0, 60), label: String(t.l || t.label || t.id).replace(/\s*\([^)]*\)\s*/g, ' ').trim().slice(0, 80) };
    m.t = o.ahora || Date.now();
    return escribir(m, o.uid);
  }
  function recentDe(perfil, tema) { return ((perfil && perfil.recent) || []).filter(function (x) { return x && x.tema === tema; })[0] || null; }
  function cursoDe(perfil, id) { return ((perfil && perfil.courses) || []).filter(function (x) { return x && x.course === id; })[0] || null; }
  // rec: lo que devuelve RisoGuia.recomendacion (kind, tema, corto, boton). Solo las que se pueden comprobar después.
  function anotarRecomendacion(rec, perfil, o) {
    o = o || {};
    if (!rec || !rec.kind || !rec.boton || /^(visitante|sinperfil|done)$/.test(rec.kind)) return false;
    var m = leer(o.uid) || {}, ahora = o.ahora || Date.now();
    var curso = rec.boton.href && /[?&]curso=([\w-]+)/.exec(rec.boton.href);
    var r = { kind: rec.kind, corto: String(rec.corto || '').replace(/\bde hoy\b/g, 'del día').slice(0, 120), boton: { label: String(rec.boton.label || '').slice(0, 80), href: rec.boton.href || null, to: rec.boton.to || null }, t: ahora };
    if (rec.tema) { r.tema = String(rec.tema).slice(0, 60); var re0 = recentDe(perfil, rec.tema); r.base = re0 && typeof re0.answers === 'number' ? re0.answers : 0; }
    if (curso) { r.curso = curso[1]; var c0 = cursoDe(perfil, curso[1]); r.hechas = c0 ? (+c0.lessons_done || 0) : 0; }
    r.ultima = perfil && perfil.last_practice_at ? String(perfil.last_practice_at) : null;
    m.rec = r; m.t = ahora;
    return escribir(m, o.uid);
  }
  // ¿La siguió? true / false / null (no se puede saber). Solo con datos del servidor; nunca se supone.
  function siguio(r, perfil) {
    if (!r || !perfil) return null;
    var despues = perfil.last_practice_at && Date.parse(perfil.last_practice_at) > r.t;
    if (r.curso) { var c = cursoDe(perfil, r.curso); return c ? (+c.lessons_done || 0) > (r.hechas || 0) : false; }
    if (r.tema) {
      var re = recentDe(perfil, r.tema);
      if (!re || !despues) return false;
      if (typeof re.answers !== 'number') return null;   // perfil viejo sin el número: no se puede afirmar
      return re.answers > (r.base || 0);
    }
    return !!despues;   // práctica del día, retomar, primera práctica
  }

  // ---------- saludo de seguimiento (como mucho uno al día, solo otro día) ----------
  var BORRAR = { label: 'Borrar lo que recuerdas' };
  var PRIVACIDAD = 'Solo recuerdo esto, en este equipo y en tu cuenta; puedes borrarlo cuando quieras.';
  function saludo(perfil, o) {
    o = o || {};
    var m = leer(o.uid); if (!m || (!m.rec && !m.tema)) return null;
    var hoy = o.hoy || hoyStr();
    if (m.saludo === hoy || diaDe(m.t) >= hoy) return null;   // ya saludó hoy, o lo último fue hoy: nada que recordar
    m.saludo = hoy; escribir(m, o.uid);
    var r = m.rec, texto = null, boton = null, s = r ? siguio(r, perfil) : null;
    if (r && s === true) {
      texto = '¡Hola de nuevo! La última vez te recomendé ' + r.corto + '. Vi que lo hiciste: ¡bien hecho!';
      boton = o.siguiente && o.siguiente.boton ? o.siguiente.boton : null;
      if (o.siguiente && o.siguiente.corto && boton) texto += ' Para hoy te sugiero ' + o.siguiente.corto.replace(/\bde hoy\b/g, 'del día') + '.';
    } else if (r && s === false) {
      texto = '¡Hola de nuevo! La última vez te recomendé ' + r.corto + '. Si quieres, lo retomamos hoy: sin apuro, a tu ritmo.';
      boton = r.boton && (r.boton.href || r.boton.to) ? r.boton : null;
    } else if (m.tema) {
      texto = '¡Hola de nuevo! La última vez hablamos de «' + m.tema.label + '». Si te quedó alguna duda, pregúntame.';
      boton = { label: 'Seguir con «' + m.tema.label + '»', enviar: m.tema.label };
    } else return null;
    return { texto: texto, privacidad: PRIVACIDAD, boton: boton, borrar: BORRAR, siguio: s };
  }
  // «olvida lo que hablamos», «borra tu memoria», «no recuerdes nada»
  function pideBorrar(q) {
    var n = String(q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    return n.length <= 70 && /\b(olvida|olvidate|borra|borrar|elimina|eliminar)\b.{0,30}\b(memoria|recuerdas|hablamos|conversaciones|lo que sabes de mi|todo lo que)\b|\bno recuerdes\b/.test(n);
  }

  var api = { cuenta: cuenta, clave: clave, leer: leer, borrar: borrar, leerSesion: leerSesion, anotarSesion: anotarSesion, anotarTema: anotarTema, anotarRecomendacion: anotarRecomendacion, siguio: siguio, saludo: saludo, pideBorrar: pideBorrar, PRIVACIDAD: PRIVACIDAD, _int: { hoyStr: hoyStr } };
  root.RisoMemoria = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
