/* VISTA PREVIA LOCAL: reemplaza a backend.js SOLO cuando se abre el sitio con tools/preview/servidor-preview.py (o .js).
   No hay red, no hay Supabase, no se toca produccion. Simula las tres clases de persona:
     ?as=visitante | ?as=gratis | ?as=miembro     (se recuerda en este navegador; la barrita de abajo lo cambia)
   Los datos de progreso viven en el localStorage de localhost, nunca en la nube. Nada de esto se publica. */
/* Escenarios de alumno para revisar el diseño (solo vista previa): ?escenario=nuevo | sinprogreso | curso | hoy | vuelve | todo
   Siembra sesiones de práctica en el localStorage de localhost y responde academia_progress, academia_badges y mistake_stats simulados. */
/* La Academia simulada deja una sesión ficticia (solo en esa página); en el resto de la vista previa se quita */
try{ if(!/academia\.html$/.test(location.pathname)) localStorage.removeItem('sb-preview-auth-token'); }catch(e){}
const LeoEscenario = (function(){
  const K = 'leo_prev_esc';
  try{ const q = new URLSearchParams(location.search).get('escenario'); if(q) localStorage.setItem(K, q); }catch(e){}
  const esc = (() => { try{ return localStorage.getItem(K) || ''; }catch(e){ return ''; } })();
  if(!esc) return { esc: '', progress: {}, badges: [], mistakes: [] };
  const pad = n => ('0' + n).slice(-2), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const hace = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
  const ses = (dias, skill, n, ok, min) => ({ date: hace(dias), skill: skill, level: 'facil', topics: [], startedAt: Date.now() - dias * 86400000, durationMs: min * 60000, results: Array.from({ length: n }, (_, i) => ({ isCorrect: i < ok })) });
  const curso = (done, dias, resume) => { const l = {}; for(let i = 1; i <= done; i++) l['l' + i] = { done: true }; return { v: 1, lessons: l, resume: resume ? { ['l' + (done + 1)]: { i: 2 } } : {}, days: dias.map(hace) }; };
  const IDS = ['to-be','pronombres','articulos','posesivos','there-is-are','can','presente-simple','do-does','in-on-at','wh','presente-continuo'];
  let sessions = [], progress = {}, badges = [], mistakes = [];
  const errs = (n, rec) => Array.from({ length: n }, (_, i) => ({ item_id: 'g-facil-' + ['dodoes','tobe','aan','plural','canct'][i % 5] + '-' + (i + 1), topic: ['Do y does','Verbo to be','A y an','Plurales','Can y can’t'][i % 5], correct_streak: 0, fail_count: 1 + (i % 3), kind: i % 8 === 7 ? 'reading' : 'grammar', status: i < rec ? 'recovered' : 'active', recovered_at: i < rec ? new Date().toISOString() : null, last_seen_at: new Date(Date.now() - i * 3600000).toISOString() }));
  if(esc === 'curso' || esc === 'hoy' || esc === 'vuelve'){
    const off = esc === 'vuelve' ? 9 : 0;
    sessions = [ses(off + 1, 'gramatica', 10, 4, 12), ses(off + 2, 'plan', 10, 3, 18), ses(off + 3, 'gramatica', 8, 3, 18), ses(off + 9, 'gramatica', 8, 2, 10), ses(off + 10, 'vocabulario', 10, 2, 6)];
    if(esc === 'hoy') sessions.unshift(ses(0, 'plan', 10, 7, 11), ses(0, 'reto-diario', 5, 4, 2));
    IDS.forEach((id, i) => { if(i < 2 || (i > 3 && i < 7) || i > 7) progress[id] = curso(5, [off + 20 - i]); });
    progress['articulos'] = curso(1, [off + 1], true);
    progress['articulos'].missed = { 'art-1': 1, 'art-2': 1, 'art-3': 1 }; progress['to-be'].missed = { 'tb-4': 1, 'tb-7': 1 };
    badges = IDS.filter(id => progress[id] && progress[id].lessons.l5).map(id => ({ course_id: id, awarded_at: new Date().toISOString(), score_pct: 90 }));
    mistakes = errs(23, 1);
  } else if(esc === 'todo'){
    sessions = [ses(1, 'plan', 10, 8, 12), ses(2, 'gramatica', 10, 7, 10)];
    IDS.forEach((id, i) => { progress[id] = curso(5, [3 + i]); });
    badges = IDS.map(id => ({ course_id: id, awarded_at: new Date().toISOString(), score_pct: 92 }));
    mistakes = errs(4, 2);
  }
  try{ localStorage.setItem('leo_progress_v2@@g', JSON.stringify({ sessions: sessions, v: 2 })); localStorage.setItem('leo_profile@@g', JSON.stringify({ name: 'Ana', level: 'facil', onboarded: true })); }catch(e){}
  return { esc, progress, badges, mistakes };
})();
const LeoBackend = (function(){
  /* vista previa: un miembro simulado deja la misma pista de membresía que backend.js (la barra muestra Progreso) */
  try{ const q = new URLSearchParams(location.search).get('as'); if(q === 'miembro') localStorage.setItem('leo_member_hint', JSON.stringify({ m: 1, t: Date.now() })); else if(q) localStorage.removeItem('leo_member_hint'); }catch(e){}
  const KEY = 'leo_prev_tier';
  try{ const q = new URLSearchParams(location.search).get('as'); if(q && ['visitante', 'gratis', 'miembro'].indexOf(q) !== -1) localStorage.setItem(KEY, q); }catch(e){}
  const tier = () => { try{ return localStorage.getItem(KEY) || 'visitante'; }catch(e){ return 'visitante'; } };
  const prof = () => tier() === 'miembro' ? { id: 'prev-miembro', is_member: true, display_name: 'Miembro de prueba', email: 'miembro@prueba.local' }
    : tier() === 'gratis' ? { id: 'prev-gratis', is_member: false, display_name: 'Cuenta gratis de prueba', email: 'gratis@prueba.local' } : null;
  const ok = v => Promise.resolve(v);
  const api = {
    isConfigured: () => true,
    getClient: () => LeoEscenario.esc ? { from: t => { const data = t === 'academia_progress' ? Object.keys(LeoEscenario.progress).map(k => ({ course_id: k, state: LeoEscenario.progress[k] })) : t === 'academia_courses' ? Object.keys(ACADEMIA_CURSOS.courses).map(k => ({ course_id: k, enabled: true })) : t === 'academia_badges' ? LeoEscenario.badges : [];
      const q = { select: () => q, eq: () => q, order: () => q, limit: () => q, then: (ok, ko) => Promise.resolve({ data: data, error: null }).then(ok, ko) }; return q; } } : null,
    getSession: () => ok(prof() ? { access_token: 'prueba', user: { id: prof().id, email: prof().email } } : null),
    getMemberProfile: () => ok(prof()),
    requireMemberAsync: async function(){ const p = prof(); if(p && p.is_member) return true; window.location.href = 'miembros.html'; return false; },   // misma logica que backend.js
    syncProgressFromCloud: () => ok(null), pushSession: () => ok(true), pushFreeSession: () => ok('ok'),
    bumpFreeDailyCount: count => ok(count),
    getLatestSessionLevel: () => ok(null), saveProfileToCloud: () => ok(true), saveDisplayName: () => ok(true),
    getMistakeStats: () => ok(LeoEscenario.mistakes), applyMistakeResults: () => ok(true),
    getLeoAiTrial: () => ok(null), askLeoAI: () => ok({ ok: false, error: 'preview' }),
    feedbackCardStatus: () => ok(null), academiaDemoOffer: () => ok(null),
    getArticleComments: () => ok([]), postArticleComment: () => ok({ ok: false }), deleteArticleComment: () => ok(false),
    submitMemberFeedback: () => ok(true), dismissMemberFeedback: () => ok(true), submitLeobotReport: () => ok(true),
    signOut: async function(){ try{ localStorage.setItem(KEY, 'visitante'); }catch(e){} },
    signUp: () => ok({ ok: false }), signInWithPassword: () => ok({ ok: false }), signInWithGoogle: () => ok({ ok: false }), signInWithGoogleIdToken: () => ok({ ok: false }),
    sendPasswordReset: () => ok({ ok: false }), updatePassword: () => ok({ ok: false }), onPasswordRecovery: () => {},
    startCheckout: () => ok({ ok: false }), startStripeCheckout: () => ok({ ok: false }), startPaypalCheckout: () => ok({ ok: false }), markPurchaseIntent: () => ok(true)
  };
  // Cualquier otra funcion de la nube que alguna pagina llame: responde vacio en vez de romper.
  const proxy = new Proxy(api, { get: (t, k) => (k in t) ? t[k] : (typeof k === 'string' ? (() => ok(null)) : undefined) });
  function badge(){
    try{
      if(document.getElementById('leoPrevBadge')) return;
      const t = tier(), b = document.createElement('div'); b.id = 'leoPrevBadge';
      b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#111;color:#fff;font:12px/1.3 system-ui,sans-serif;padding:4px 6px;display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;opacity:.92';
      b.innerHTML = '<b>VISTA PREVIA</b> sin nube: ' + ['visitante', 'gratis', 'miembro'].map(x => '<a href="#" data-as="' + x + '" style="color:' + (x === t ? '#7CFC9A' : '#bbb') + ';font-weight:' + (x === t ? '700' : '400') + ';text-decoration:underline;padding:2px 4px">' + x + '</a>').join(' ');
      b.addEventListener('click', e => { const a = e.target.closest('[data-as]'); if(!a) return; e.preventDefault(); try{ localStorage.setItem(KEY, a.dataset.as); }catch(err){} location.reload(); });
      document.body.appendChild(b);
    }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge); else badge();
  return proxy;
})();
function guardMemberPage(startFn){
  LeoBackend.requireMemberAsync().then(function(ok){
    if(ok){ window.__leoMemberVerified = true; startFn(); if(typeof initMemberHeader === 'function') initMemberHeader(); }
  });
}
