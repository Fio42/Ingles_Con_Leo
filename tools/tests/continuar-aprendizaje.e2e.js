#!/usr/bin/env node
/* «Continuar mi aprendizaje» y activación después del registro, en navegador real (3 dic 2026).
   Cuentas SIMULADAS (sin red, sin Supabase, sin pagos): miembro con unlock() y cuenta gratis con showMemberPreview(), con un
   cliente de datos falso (academia_progress, academia_badges y my_learning_profile).
   Casos: alumno nuevo, lección a medias, curso casi terminado, dificultades, inactivo, va bien; gratis vs miembro; perfil del
   servidor caído; bienvenida (nivel) que lleva directo a la primera práctica; sin desborde en el celular.
   Corre con:  NODE_PATH=... node tools/tests/continuar-aprendizaje.e2e.js */
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, rsp) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if(!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp); });
let passed = 0, failed = 0;
async function test(name, fn){ try{ await fn(); passed++; console.log('  ok  ' + name); }catch(e){ failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').slice(0, 5).join('\n       ')); } }
const pad = n => ('0' + n).slice(-2);
const day = (ago) => { const d = new Date(Date.now() - ago * 86400000); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const st = (done, ago, resume) => { const l = {}; for(let i = 1; i <= done; i++) l['l' + i] = { done: true }; return { v: 1, lessons: l, resume: resume || {}, days: ago == null ? [] : [day(ago)] }; };
const UID = '11111111-2222-3333-4444-555555555555';
const ses = (ago) => ({ skill: 'gramatica', level: 'facil', date: day(ago), startedAt: Date.now() - ago * 86400000, durationMs: 300000, results: [{ itemId: 'x1', isCorrect: true }] });

(async()=>{
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  /* o: { member, prog, badges, profile ('fail' = la función falla), sessions, freeUsed, noLocalProfile, w } */
  async function open(o){
    o = o || {};
    const w = o.w || 390;
    const ctx = await browser.newContext({ viewport: { width: w, height: 820 }, isMobile: w < 700, hasTouch: w < 700 });
    await ctx.route(/googletagmanager|facebook|fonts\.(googleapis|gstatic)|supabase|stripe|paypal|mercadopago/, r => r.abort());
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(({ uid, o }) => {
      try{
        localStorage.setItem('sb-test-auth-token', JSON.stringify({ user: { id: uid } }));
        const sfx = '@@u:' + uid;
        if(!o.noLocalProfile){ const p = JSON.stringify({ name: 'Ana', level: 'facil', src: 'self', createdAt: 1793000000000 }); localStorage.setItem('leo_profile' + sfx, p); }
        if(o.sessions) localStorage.setItem('leo_progress_v2' + sfx, JSON.stringify({ sessions: o.sessions }));
      }catch(e){}
    }, { uid: UID, o: { noLocalProfile: !!o.noLocalProfile, sessions: o.sessions || null } });
    await page.goto(base + '/miembros.html'); await page.waitForTimeout(400);
    await page.evaluate(({ sv, uid }) => {
      const q = (data) => { const r = Promise.resolve({ error: null, data }); r.eq = () => r; r.select = () => r; return r; };
      const fake = {
        from: t => ({ select: () => {
          if(t === 'academia_progress') return q(Object.keys(sv.prog || {}).map(k => ({ course_id: k, state: sv.prog[k] })));
          if(t === 'academia_badges') return q((sv.badges || []).map(id => ({ course_id: id, awarded_at: '2026-11-30', score_pct: 90 })));
          return q([]);
        } }),
        rpc: async (fn) => {
          window.__rpc = (window.__rpc || 0) + 1;
          if(fn !== 'my_learning_profile' || sv.profile === 'fail') return { error: { message: 'x' }, data: null };
          return { error: null, data: sv.profile || null };
        }
      };
      LeoBackend.getClient = () => fake; LeoBackend.getSession = async () => ({ user: { id: uid } });
      LeoBackend.getMemberProfile = async () => ({ is_member: !!sv.member, free_daily_count: sv.freeUsed || 0, free_daily_date: (typeof todayStr === 'function' ? todayStr() : '') });
      if(sv.freeUsed){ try{ _leoAccessProfile = { id: uid, free_daily_count: sv.freeUsed, free_daily_date: todayStr() }; }catch(e){} }
      if(sv.member){ window.__leoMemberVerified = true; unlock(); } else showMemberPreview({ is_member: false });
    }, { sv: o, uid: UID });
    await page.waitForTimeout(1800);
    return { page, ctx, errs };
  }
  const principal = async (page) => page.evaluate(() => {
    const all = [...document.querySelectorAll('[data-v2-principal]')].filter(e => e.offsetParent !== null);
    const b = all[0];
    const card = b && b.closest('#v2Mission, .v2-hoy, .v2-next');
    return { n: all.length, href: b && b.getAttribute('href'), text: b && b.innerText.replace(/\s+/g, ' ').trim(), card: card ? card.innerText.replace(/\s+/g, ' ').trim() : '' };
  });
  const noBroken = t => assert(!/undefined|NaN|\[object Object\]|—/.test(t), 'texto roto o guion largo: ' + t.slice(0, 200));
  console.log('Continuar mi aprendizaje (miembro y cuenta gratis, simulados)');

  /* ---------- Miembro ---------- */
  await test('Miembro nuevo: UNA acción principal = su primera práctica corta en su nivel, con su porqué', async()=>{
    const { page, ctx, errs } = await open({ member: true });
    const m = await principal(page);
    assert.strictEqual(m.n, 1, 'una sola acción principal');
    assert.strictEqual(m.href, 'plan-estudio.html?empezar=1&duracion=rapida');
    assert(/Empezar mi primera práctica/.test(m.text) && /Fácil/.test(m.card) && /cambiar el nivel/.test(m.card), m.card);
    assert(await page.$('a.v2-next__alt[href="academia.html"]'), 'la Academia sigue a un toque');
    noBroken(await page.innerText('body')); assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Miembro con lección a medias: «Continuar lección» en esa lección (aunque lleve unos días sin entrar o tenga dificultades)', async()=>{
    const { page, ctx, errs } = await open({ member: true, sessions: [ses(5)], prog: { pronombres: st(1, 5, { l2: { idx: 3, stage: 'learn' } }) }, profile: { days_since_practice: 5, last_practice_at: 'x', difficulties: [{ tema: 'pasado-irregulares', label: 'Verbos irregulares', fails: 4, answers: 6 }] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'academia.html#/curso/pronombres/leccion/2'); assert(/Continuar lección/.test(m.text)); assert(/a medias/.test(m.card), m.card);
    assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Miembro inactivo 7+ días (5 dic 2026): 5 minutos personalizados con su dificultad, antes que la lección a medias', async()=>{
    const { page, ctx, errs } = await open({ member: true, sessions: [ses(9)], prog: { pronombres: st(1, 9, { l2: { idx: 3, stage: 'learn' } }) }, profile: { days_since_practice: 9, last_practice_at: 'x', difficulties: [{ tema: 'pasado-irregulares', label: 'Verbos irregulares', fails: 4, answers: 6 }] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'plan-estudio.html?tema=pasado-irregulares&empezar=1&duracion=rapida'); assert(/Empezar mis 5 minutos/.test(m.text), m.text);
    assert(/9 días sin practicar/.test(m.card) && /Verbos irregulares/.test(m.card), m.card);
    assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Miembro con curso casi terminado: «Terminar el curso» con la insignia como motivo', async()=>{
    const { page, ctx } = await open({ member: true, sessions: [ses(1)], prog: { 'to-be': st(4, 1) }, profile: { days_since_practice: 1, last_practice_at: 'x', difficulties: [] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'academia.html#/curso/to-be/leccion/5'); assert(/Terminar el curso/.test(m.text) && /insignia/.test(m.card), m.card);
    await ctx.close();
  });
  await test('Miembro con lecciones completas y sin insignia: la evaluación; con la insignia ya ganada, sigue la ruta', async()=>{
    let r = await open({ member: true, sessions: [ses(0)], prog: { 'to-be': st(5, 0) }, badges: [] });
    let m = await principal(r.page);
    assert.strictEqual(m.href, 'academia.html#/curso/to-be/evaluacion'); assert(/evaluación/.test(m.text)); await r.ctx.close();
    r = await open({ member: true, sessions: [ses(0)], prog: { 'to-be': st(5, 0) }, badges: ['to-be'] });
    m = await principal(r.page);
    assert.strictEqual(m.href, 'academia.html#/curso/pronombres/leccion/1', m.href); assert(/Empezar el curso/.test(m.text)); await r.ctx.close();
  });
  await test('Miembro con dificultad recurrente (perfil del servidor): sesión de refuerzo que mezcla el tema con su nivel', async()=>{
    const { page, ctx, errs } = await open({ member: true, sessions: [ses(0)], prog: { 'to-be': st(2, 0) }, profile: { days_since_practice: 0, last_practice_at: 'x', difficulties: [{ tema: 'pasado-regulares', label: 'Pasado simple (verbos regulares)', fails: 3, answers: 5 }] } });
    const m = await principal(page);
    assert(/^plan-estudio\.html\?foco=[a-z-]+&empezar=1&duracion=normal$/.test(m.href), m.href); assert(/Reforzar ahora/.test(m.text));
    assert(/verbos regulares/.test(m.card) && /fallaste 3 de tus últimas 5/.test(m.card), m.card);
    assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Miembro con solo 2 respuestas falladas de un tema: NO se le recomienda reforzarlo (va bien: siguiente lección)', async()=>{
    const { page, ctx } = await open({ member: true, sessions: [ses(0)], prog: { 'to-be': st(2, 0) }, profile: { days_since_practice: 0, last_practice_at: 'x', difficulties: [{ tema: 'pasado-irregulares', label: 'X', fails: 2, answers: 2 }] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'academia.html#/curso/to-be/leccion/3'); await ctx.close();
  });
  await test('Miembro inactivo 5 días: sesión corta para retomar; perfil del servidor caído: decide con lo local y el Inicio no queda vacío', async()=>{
    const { page, ctx, errs } = await open({ member: true, sessions: [ses(5)], prog: { 'to-be': st(2, 6) }, profile: 'fail' });
    const m = await principal(page);
    assert.strictEqual(m.href, 'plan-estudio.html?empezar=1&duracion=rapida'); assert(/Retomar con 5 minutos/.test(m.text) && /5 días/.test(m.card), m.card);
    assert(await page.evaluate(() => window.__rpc >= 1), 'se intentó leer el perfil');
    assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Miembro que va bien: contenido nuevo (la siguiente lección)', async()=>{
    const { page, ctx } = await open({ member: true, sessions: [ses(0)], prog: { 'to-be': st(2, 1) }, profile: { days_since_practice: 0, last_practice_at: 'x', difficulties: [] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'academia.html#/curso/to-be/leccion/3'); assert(/lección 3/.test(m.text)); await ctx.close();
  });
  await test('Orienta, no obliga: Reto diario, barra de Academia y Practicar siguen igual', async()=>{
    const { page, ctx } = await open({ member: true, sessions: [ses(0)], prog: { 'to-be': st(2, 1) } });
    const hrefs = await page.$$eval('a[href]', as => as.filter(a => a.offsetParent !== null).map(a => a.getAttribute('href')));
    assert(hrefs.includes('practica-miembros.html#reto'), 'reto diario');
    assert(hrefs.some(h => /^academia\.html/.test(h)) && hrefs.some(h => /practica(-miembros)?\.html/.test(h)), 'Academia y Practicar en la barra');
    await ctx.close();
  });

  /* ---------- Cuenta gratis ---------- */
  await test('Gratis nueva: la acción principal es su primera práctica gratis (practica.html?empezar=1), en su nivel', async()=>{
    const { page, ctx, errs } = await open({});
    const m = await principal(page);
    assert.strictEqual(m.n, 1); assert.strictEqual(m.href, 'practica.html?empezar=1');
    assert(/Empezar mi primera práctica/.test(m.text) && /Fácil/.test(m.card), m.card);
    assert(await page.$('[data-free-go="to-be"]') && await page.$('[data-free-go="pasado-simple"]'), 'los cursos gratis siguen visibles');
    noBroken(await page.innerText('.v2-preview-home')); assert.deepStrictEqual(errs, []);
    await ctx.close();
  });
  await test('Gratis con TO BE a medias: la lección es la acción principal y la práctica queda secundaria', async()=>{
    const { page, ctx, errs } = await open({ sessions: [ses(1)], prog: { 'to-be': st(0, 1, { l1: { idx: 4, stage: 'learn' } }) } });
    const m = await principal(page);
    assert.strictEqual(m.n, 1); assert.strictEqual(m.href, 'academia.html#/curso/to-be/leccion/1'); assert(/Continuar lección/.test(m.text));
    const hoy = await page.$eval('[data-hoy-continuar]', a => a.className);
    assert(/secondary/.test(hoy) && !/hero/.test(hoy), 'la práctica queda secundaria: ' + hoy);
    const orden = await page.evaluate(() => { const a = document.querySelector('#v2Mission'), b = document.querySelector('.v2-hoy'); return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); });
    assert(orden, 'la lección va arriba');
    assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Gratis con un curso de miembros empezado (membresía vencida): nunca se le recomienda ese curso', async()=>{
    const { page, ctx } = await open({ sessions: [ses(0)], prog: { pronombres: st(4, 0, { l5: { idx: 2 } }), 'to-be': st(5, 0) }, badges: ['to-be'] });
    const m = await principal(page);
    assert(!/pronombres/.test(m.href || ''), m.href); assert.strictEqual(m.href, 'academia.html#/curso/pasado-simple/leccion/1');
    await ctx.close();
  });
  await test('Gratis con los 6 ejercicios de hoy hechos: el paso es su curso gratis (no gasta ejercicios), nunca la práctica', async()=>{
    const { page, ctx } = await open({ sessions: [ses(0)], freeUsed: 6, prog: { 'to-be': st(2, 0) } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'academia.html#/curso/to-be/leccion/3'); assert.strictEqual(await page.$('[data-hoy-continuar]'), null, 'sin botón de práctica');
    await ctx.close();
  });
  await test('Gratis con dificultad del perfil (tema con práctica gratis): su práctica de hoy, con el porqué', async()=>{
    const { page, ctx } = await open({ sessions: [ses(0)], freeUsed: 2, profile: { days_since_practice: 0, last_practice_at: 'x', difficulties: [{ tema: 'to-be-presente', label: 'Verbo to be', fails: 3, answers: 4, free_practice: true }] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'practica.html?empezar=1'); assert(/fallaste 3 de tus últimas 4/.test(m.card), m.card); assert(/Continuar mi práctica/.test(m.text));
    await ctx.close();
  });
  await test('Gratis inactiva 4 días: retomar con 5 minutos', async()=>{
    const { page, ctx } = await open({ sessions: [ses(4)], profile: { days_since_practice: 4, last_practice_at: 'x', difficulties: [] } });
    const m = await principal(page);
    assert.strictEqual(m.href, 'practica.html?empezar=1'); assert(/Retomar con 5 minutos/.test(m.text) && /4 días/.test(m.card), m.card);
    await ctx.close();
  });

  /* ---------- Activación: la bienvenida lleva a la primera práctica ---------- */
  await test('Cuenta recién creada: la bienvenida (nombre opcional + nivel) lleva directo a la primera práctica en el nivel elegido', async()=>{
    const { page, ctx } = await open({ noLocalProfile: true });
    assert(await page.$('.onb-overlay'), 'aparece la bienvenida');
    assert.strictEqual((await page.innerText('#onbSubmit')).trim(), 'Empezar mi primera práctica');
    assert(/Puedes cambiarlo cuando quieras/.test(await page.innerText('.onb-overlay')));
    await page.check('input[name=onbLevel][value=principiante]');
    const nav = page.waitForRequest(r => r.isNavigationRequest() && /practica\.html\?empezar=1/.test(r.url()), { timeout: 6000 });
    await page.click('#onbSubmit');
    await nav;
    await page.waitForLoadState('domcontentloaded'); await page.waitForTimeout(900);
    const lvl = await page.evaluate(() => typeof getUserLevel === 'function' ? getUserLevel() : null);
    assert.strictEqual(lvl, 'principiante', 'la práctica abre en el nivel elegido');
    await ctx.close();
  });
  await test('«Saltar por ahora» no obliga: cierra y deja el Inicio con su acción principal', async()=>{
    const { page, ctx } = await open({ noLocalProfile: true });
    await page.click('#onbSkip'); await page.waitForTimeout(500);
    assert(/miembros\.html/.test(page.url())); assert.strictEqual(await page.$('.onb-overlay'), null);
    const m = await principal(page); assert.strictEqual(m.href, 'practica.html?empezar=1');
    await ctx.close();
  });

  /* ---------- Celular ---------- */
  for(const w of [320, 360, 375]){
    await test('A ' + w + ' px: sin desplazamiento horizontal (miembro con refuerzo y gratis con lección a medias)', async()=>{
      for(const o of [{ member: true, sessions: [ses(0)], profile: { days_since_practice: 0, last_practice_at: 'x', difficulties: [{ tema: 'pasado-regulares', label: 'Pasado simple (verbos regulares)', fails: 3, answers: 5 }] } },
                      { sessions: [ses(1)], prog: { 'to-be': st(0, 1, { l1: { idx: 4 } }) } }]){
        const { page, ctx, errs } = await open(Object.assign({ w }, o));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'hay scroll horizontal');
        if(w === 360) await page.screenshot({ path: path.join(require('os').tmpdir(), 'continuar-' + (o.member ? 'miembro' : 'gratis') + '-360.png'), fullPage: false });
        assert.deepStrictEqual(errs, []); await ctx.close();
      }
    });
  }

  await browser.close(); srv.close();
  console.log('\n' + passed + ' ok, ' + failed + ' fallan'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FALLA ' + e.message); process.exit(1); });
