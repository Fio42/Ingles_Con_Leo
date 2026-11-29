/* VISTA PREVIA LOCAL (solo tools/preview, excluido de Pages). Con ?escenario= en academia.html, la Academia se dibuja como
   la vería un miembro con ese avance: siembra el avance de cada curso en el almacenamiento local (misma estructura que
   academia_progress) y presenta las insignias del escenario. Las lecciones y evaluaciones NO se pueden abrir aquí: su
   contenido lo entrega el servidor solo a miembros. Sin Supabase, sin producción. Lo inyectan los servidores de vista previa. */
(function(){
  var esc = '';
  try{ var q = new URLSearchParams(location.search).get('escenario'); if(q) localStorage.setItem('leo_prev_esc', q); esc = localStorage.getItem('leo_prev_esc') || ''; }catch(e){}
  if(!esc) return;
  var IDS = ['to-be','pronombres','articulos','posesivos','there-is-are','can','presente-simple','do-does','in-on-at','wh','presente-continuo'];
  var pad = function(n){ return ('0' + n).slice(-2); }, hace = function(n){ var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var lid = function(id, n){ try{ return ACADEMIA.courses[id].lessons[n - 1].id; }catch(e){ return 'l' + n; } };
  var cid;   // curso que se está sembrando
  var curso = function(done, dias, resume){ var l = {}; for(var i = 1; i <= done; i++) l[lid(cid, i)] = { done: true, firstOk: 9, total: 10 }; var r = {}; if(resume) r[lid(cid, done + 1)] = { idx: 2, seen: true };
    return { v: 1, lessons: l, resume: r, last: null, missed: {}, cleared: {}, exam: { attempts: [], best: done === 5 ? 90 : null, lastIds: [] }, goal: null, goalAt: 0, days: dias.map(hace), completions: [], snooze: null, returnTo: null }; };
  var prog = {}, won = [];
  if(esc === 'curso' || esc === 'hoy' || esc === 'vuelve'){
    var off = esc === 'vuelve' ? 9 : 0;
    IDS.forEach(function(id, i){ cid = id; if(i < 2 || (i > 3 && i < 7) || i > 7) prog[id] = curso(5, [off + 20 - i]); });
    cid = 'articulos'; prog['articulos'] = curso(1, [off + 1], true);
    won = IDS.filter(function(id){ return prog[id] && Object.keys(prog[id].lessons).length >= 5; });
    won.pop();   // uno con las lecciones completas y la evaluación pendiente, para ver ese estado
    if(prog['presente-continuo']) prog['presente-continuo'].exam.best = null;
  } else if(esc === 'todo'){
    IDS.forEach(function(id, i){ cid = id; prog[id] = curso(5, [3 + i]); }); won = IDS.slice();
  }
  try{
    IDS.forEach(function(id){ var k = (id === 'to-be' ? 'leo_academia_piloto_v1' : 'leo_academia_v1_' + id) + '@@u:prev-miembro'; if(prog[id]) localStorage.setItem(k, JSON.stringify(prog[id])); else localStorage.removeItem(k); });
    localStorage.setItem('leo_member_hint', JSON.stringify({ m: 1, t: Date.now() }));
  }catch(e){}
  /* Cuando el motor registra los cursos: modo miembro e insignias del escenario (solo presentación) */
  function parchear(){
    var reg = window.ICL_ACADEMIA; if(!reg || !reg.apps) return false;
    Object.keys(reg.apps).forEach(function(id){ var a = reg.apps[id]; if(a.__prev) return; a.__prev = true;
      a.mode = function(){ return 'member'; };
      a.badge = function(){ var DIAS = { 'wh': 1, 'can': 2, 'in-on-at': 3, 'presente-simple': 5, 'there-is-are': 6, 'to-be': 12, 'pronombres': 9, 'articulos': 4, 'posesivos': 7, 'do-does': 8, 'presente-continuo': 10 };   // fechas que no siguen el orden de la lista, para comprobar la vitrina
        return Promise.resolve(won.indexOf(id) >= 0 ? { score_pct: 90, awarded_at: new Date(Date.now() - (DIAS[id] || 11) * 86400000).toISOString() } : null); };
      if(a.visible) a.visible = function(){ return true; };
    });
    return true;
  }
  var tries = 0;
  (function espera(){
    if(parchear() && window.K){ var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); window.dispatchEvent(new CustomEvent('icl:academia-ruta', { detail: { parts: parts } })); return; }
    if(++tries < 80) setTimeout(espera, 50);
  })();
  window.addEventListener('hashchange', function(){ setTimeout(function(){ var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); window.dispatchEvent(new CustomEvent('icl:academia-ruta', { detail: { parts: parts } })); }, 60); });
  window.__ACADEMIA_SIMULADA = { esc: esc, won: won };
})();
