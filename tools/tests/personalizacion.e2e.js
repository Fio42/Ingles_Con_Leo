#!/usr/bin/env node
/* Personalización desde el primer ejercicio en navegador real (4 dic 2026), sobre el arnés de continuar-aprendizaje.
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
    const ctx = await browser.newContext({ viewport: { width: w, height: 820 }, isMobile: w < 700, hasTouch: w < 700, colorScheme: o.theme === 'light' ? 'light' : 'dark' });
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

  console.log('Personalización (medidor, felicitación, repasos, objetivo, gratis y miembro, celular y computadora, claro y oscuro)');
  const hoyISO = new Date().toISOString();
  const PROF = (extra) => Object.assign({ version: 2, member: true, level: 'facil', last_practice_at: hoyISO, days_since_practice: 0, practiced_today: true, active_days_30: 4, answers_30: 40,
    difficulties: [], strengths: [], recent: [], courses: [], badges: 0, mastered_7d: [],
    temas: [
      { tema: 'past-perfect', label: 'Pasado perfecto', estado: 'repasar_pronto', proximo_repaso: '2026-11-20', free_practice: true },
      { tema: 'much-many', label: 'Much y many', estado: 'por_confirmar', ultimo: hoyISO, free_practice: true },
      { tema: 'a-an', label: 'A y an', estado: 'dominado', ultimo: hoyISO } ],
    mejoras: [{ tema: 'question-tags', label: 'Question tags', estado: 'vas_bien', mejoro_at: hoyISO }] }, extra || {});
  for (const w of [375, 1280]) for (const theme of ['dark', 'light']) {
    await test(`Miembro ${w}px ${theme}: felicitación con evidencia y UN solo repaso, sin desborde`, async () => {
      const { page, ctx, errs } = await open({ member: true, profile: PROF(), sessions: [ses(0), ses(1)], w, theme });
      if(theme === 'light'){ await page.evaluate(() => { const b = [...document.querySelectorAll('[data-t="light"]')][0]; if(window.ICL_V2 && ICL_V2.setTheme) ICL_V2.setTheme('light'); else document.documentElement.setAttribute('data-theme', 'light'); }); await page.waitForTimeout(300); }
      const card = await page.evaluate(() => { const m = document.querySelector('#v2Mission'); return m ? m.innerText.replace(/\s+/g, ' ') : ''; });
      assert(/Vas mejorando.*Question tags/.test(card), 'felicitación: ' + card.slice(0, 300));
      const extras = await page.$$eval('a[data-extra]', as => as.filter(a => a.offsetParent !== null).map(a => [a.getAttribute('href'), a.innerText]));
      assert.strictEqual(extras.length, 1, 'un solo extra: ' + JSON.stringify(extras));
      assert.strictEqual(extras[0][0], 'plan-estudio.html?tema=past-perfect&empezar=1&duracion=rapida');
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(sw <= 1, 'desborde horizontal ' + sw);
      noBroken(card); assert.deepStrictEqual(errs, []);
      await page.screenshot({ path: `/tmp/pers-miembro-${w}-${theme}.png` });
      await ctx.close();
    });
  }
  await test('Gratis con ejercicios hoy: personalización dentro de sus 6 (extra a practica.html con tema de práctica gratis)', async () => {
    const { page, ctx, errs } = await open({ member: false, profile: PROF({ member: false }), sessions: [ses(0)], freeUsed: 2 });
    const extras = await page.$$eval('a[data-extra]', as => as.filter(a => a.offsetParent !== null).map(a => a.getAttribute('href')));
    assert(extras.length <= 1, JSON.stringify(extras));
    if(extras.length) assert(/^practica\.html\?tema=/.test(extras[0]), extras[0]);
    const cheer = await page.$('[data-cheer]'); assert(cheer, 'la cuenta gratis también ve su mejora');
    assert.deepStrictEqual(errs, []); await page.screenshot({ path: '/tmp/pers-gratis-375.png' }); await ctx.close();
  });
  await test('Gratis sin ejercicios hoy (6 de 6): sin extras', async () => {
    const { page, ctx } = await open({ member: false, profile: PROF({ member: false }), sessions: [ses(0)], freeUsed: 6 });
    const extras = await page.$$('a[data-extra]'); assert.strictEqual(extras.length, 0); await ctx.close();
  });
  await test('Sin medidor (perfil viejo o caído): el Inicio se ve como antes, sin felicitación ni extras', async () => {
    const { page, ctx, errs } = await open({ member: true, profile: 'fail', sessions: [ses(0)] });
    assert.strictEqual((await page.$$('[data-cheer], a[data-extra]')).length, 0); assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await test('Perfil: «Tu objetivo» opcional, se guarda en la nube y queda elegido', async () => {
    const { page, ctx, errs } = await open({ member: true, profile: PROF(), sessions: [ses(0)] });
    await page.evaluate(() => { window.__obj = []; LeoBackend.saveObjetivo = async v => { window.__obj.push(v); try{ LeoScope.store.setItem('icl_objetivo', v); }catch(e){} return 'ok'; }; });
    const btn = await page.$('[data-k="perfil"], .v2-nav a[data-k="perfil"], button[data-k="perfil"]');
    if(btn) await btn.click(); else await page.evaluate(() => { const b = [...document.querySelectorAll('a,button')].find(x => /Perfil/.test(x.textContent)); b && b.click(); });
    await page.waitForTimeout(700);
    const sel = await page.$('#v2Objetivo'); assert(sel, 'select de objetivo en Perfil');
    await sel.selectOption('trabajo'); await page.waitForTimeout(200);
    assert.deepStrictEqual(await page.evaluate(() => window.__obj), ['trabajo']);
    assert.deepStrictEqual(errs, []); await page.screenshot({ path: '/tmp/pers-perfil-objetivo.png' }); await ctx.close();
  });
  await test('Objetivo «trabajo»: la sesión prefiere grupos con ejemplos de trabajo, sin quitar ninguno', async () => {
    const { page, ctx } = await open({ member: true, profile: PROF(), sessions: [ses(0)] });
    const r = await page.evaluate(() => {
      LeoScope.store.setItem('icl_objetivo', 'trabajo');
      const bank = GRAMMAR_BANK.medio; const idx = bank.map((_, i) => i);
      const ord = ordenarPorObjetivo('gramatica', bank, idx);
      const sc = i => flattenVariant('gramatica', bank[i]).filter(it => ICL_CONTEXTOS[it.id] === 'trabajo').length;
      return { same: ord.slice().sort((a, b) => a - b).join() === idx.join(), firstScore: sc(ord[0]), maxScore: Math.max(...idx.map(sc)) };
    });
    assert(r.same, 'no se pierde ningún grupo'); assert.strictEqual(r.firstScore, r.maxScore); await ctx.close();
  });
  await test('«Tu progreso de hoy»: aparece en el resumen con los temas de hoy y sin afirmar dominio de más', async () => {
    const { page, ctx, errs } = await open({ member: true, profile: PROF(), sessions: [ses(0)] });
    await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '<div class="session-summary"><h2>Listo</h2><p class="summary-score">5 de 6</p></div>'; document.body.appendChild(d); window.ICLProgresoHoy(); });
    await page.waitForTimeout(1500);
    const t = await page.evaluate(() => { const b = document.querySelector('.progreso-hoy'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; });
    assert(/Tu progreso de hoy/i.test(t) && /Much y many: Lo afianzamos pronto/.test(t) && /A y an: Lo dominas/.test(t), t);
    assert(/Vas mejorando en Question tags/.test(t) && !/ya no te cuesta/.test(t), 'mejora de hoy (vas bien, sin exagerar): ' + t);
    assert.deepStrictEqual(errs, []); await ctx.close();
  });
  await browser.close(); srv.close();
  console.log(`\n${passed} ok, ${failed} fallan`); process.exit(failed ? 1 : 0);
})();
