#!/usr/bin/env node
/* «Explícame más» de Riso AI en las lecciones de la Academia (riso/riso-explica-academia.js + academia.js, 7 dic 2026).
   Navegador real (Playwright) con un LeoBackend SIMULADO: no hay red, ni IA, ni cupo gastado.
   Corre con:  NODE_PATH=$(npm root -g) node tools/tests/riso-explica-academia.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const MOD = fs.readFileSync(path.join(root, 'riso/riso-explica-academia.js'), 'utf8');
const ACJS = fs.readFileSync(path.join(root, 'academia.js'), 'utf8');
let passed = 0, failed = 0;
async function test(n, f){ try{ await f(); passed++; console.log('  ok  ' + n); }catch(e){ failed++; console.log('  FAIL ' + n + '\n       ' + String(e.message).split('\n').slice(0, 3).join('\n       ')); } }
const ITEM = { id: 'a1', type: 'choice', topic: 'forma', q: 'Elige la forma correcta: She ___ my sister.', options: ['am', 'is', 'are'], answer: 1, why: 'Con she se usa is.' };
const BASE = { miembro: true, tipo: 'choice', item: ITEM, mine: 'are', right: 'is', why: ITEM.why, curso: 'Domina el verbo TO BE: Elegir am, is o are', nivel: 'facil' };

(async()=>{
  console.log('Riso «Explícame más» en la Academia');
  // 1) Pedido: solo datos del ejercicio, nunca de la cuenta.
  const M = require(path.join(root, 'riso/riso-explica-academia.js'));
  await test('pedido: modo explain, fallo, pregunta, opciones, respuesta del alumno y correcta; sin datos de la cuenta', ()=>{
    const p = M.pedido(BASE);
    assert.strictEqual(p.mode, 'explain'); assert.strictEqual(p.isCorrect, false); assert.strictEqual(p.skill, 'grammar');
    assert.strictEqual(p.studentAnswer, 'are'); assert.strictEqual(p.correctAnswer, 'is'); assert.deepStrictEqual(p.options, ['am', 'is', 'are']);
    assert(/TO BE/.test(p.topic)); assert.strictEqual(p.baseExplanation, 'Con she se usa is.');
    assert(!/@|user|email|uid|token/i.test(JSON.stringify(Object.keys(p))));
  });
  await test('pedido: tipos sin explicación fiable (write, match) o sin respuesta no generan pedido', ()=>{
    assert.strictEqual(M.pedido(Object.assign({}, BASE, { tipo: 'write' })), null);
    assert.strictEqual(M.pedido(Object.assign({}, BASE, { tipo: 'match' })), null);
    assert.strictEqual(M.pedido(Object.assign({}, BASE, { mine: '' })), null);
    assert.strictEqual(M.pedido(Object.assign({}, BASE, { mine: 'is' })), null, 'si en realidad acertó, nada');
  });
  // 2) academia.js: la función real decide a quién se muestra.
  const a = ACJS.indexOf('function risoExplica('), b = ACJS.indexOf('function runActivities(');
  const SRC = ACJS.slice(a, b);
  function gate(mode, acc, openFree, tipo){
    let llamado = null;
    const ctx = { mode, ACC: acc, OPEN_FREE: openFree, COURSE: { title: 'Domina el verbo TO BE', topics: { forma: 'Elegir' } }, NAME: 'TO BE', courseId: 'to-be',
      track: ()=>{}, localStorage: { getItem: ()=> null }, window: {}, document: { createElement: ()=> ({}), head: { appendChild: ()=> {} } }, Object, JSON };
    ctx.window.RisoExplicaAcademia = { adjuntar: (fb, c)=>{ llamado = c; } }; ctx.RisoExplicaAcademia = ctx.window.RisoExplicaAcademia;
    vm.createContext(ctx); vm.runInContext(SRC + ';this.f = risoExplica;', ctx);
    ctx.f({ isConnected: true }, Object.assign({}, ITEM, { type: tipo || 'choice' }), 'are', 'is');
    return llamado;
  }
  await test('academia.js: solo miembro confirmado por el servidor (ACC.member) y no en curso abierto a cuentas gratis', ()=>{
    assert(gate('member', { member: true }, false), 'miembro');
    assert.strictEqual(gate('member', null, false), null, 'piloto local sin servidor: no gasta IA');
    assert.strictEqual(gate('member', { member: false, open: true }, true), null, 'cuenta gratis en TO BE abierto');
    assert.strictEqual(gate('free', { member: false }, false), null);
    assert.strictEqual(gate('member', { member: true }, false, 'write'), null, 'escritura libre no');
  });
  await test('academia.js: se llama solo tras el SEGUNDO fallo, fuera de la demostración, y el examen sale antes (sin Riso)', ()=>{
    const i = ACJS.indexOf("if(!opts.demo) risoExplica(");
    assert(i > 0);
    const before = ACJS.slice(ACJS.lastIndexOf('else if(!ok){', i), i);
    assert(/refuerzoNode\(true\)/.test(before), 'en la rama del segundo fallo (después del refuerzo)');
    const exam = ACJS.indexOf("if(opts.mode === 'exam'){");
    assert(exam > 0 && exam < i && /step\(\); return;/.test(ACJS.slice(exam, exam + 200)), 'el examen vuelve antes de corregir');
    const vAc = (/academia\.js\?v=(\d{8}[a-z])/.exec(fs.readFileSync(path.join(root, 'academia.html'), 'utf8')) || [])[1] || '';
    assert(vAc >= '20261207d', 'versión nueva en academia.html (la de esta función, 20261207d, o una posterior): ' + vAc);
  });
  await test('academia.js: la revisión con Riso solo vive en las pantallas de RESULTADO (práctica y oficial), nunca en runActivities', ()=>{
    const i0 = ACJS.indexOf('function runActivities('), ra = ACJS.slice(i0, ACJS.indexOf('function finish()', i0) + 200);
    assert(ra.length > 2000, 'recorte de runActivities');
    assert(!/revisionExtra\(/.test(ra), 'nada de revisión dentro del examen');
    const pr = ACJS.slice(ACJS.indexOf('function showExamResult('), ACJS.indexOf('function showOfficialResult('));
    assert(/revisionExtra\(det\.lastChild, a\.item, a\.text, a\.right, 'practica_examen'\)/.test(pr), 'práctica de examen');
    const of = ACJS.slice(ACJS.indexOf('function showOfficialResult('), ACJS.indexOf('function showOfficialResult(') + 6000);
    assert(/revisionExtra\(det\.lastChild, Object\.assign/.test(of) && of.indexOf("'evaluacion');") > 0, 'evaluación oficial');
    assert(/oficialVisto\[a\.item\.id\] = \{ item: a\.item, text: a\.text \}/.test(ACJS), 'se recuerda solo en memoria de la página');
    assert(!/localStorage[^;]*oficialVisto/.test(ACJS), 'no se guarda en el navegador');
  });
  // 3) Interfaz real en el navegador.
  let chromium; try{ chromium = require('playwright').chromium; }catch(e){ console.log('  (sin playwright: se omite la parte visual)'); return fin(); }
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
  async function montar(respuestas){
    await page.goto('about:blank');   // ventana nueva: sin módulo, caché ni LeoBackend de la prueba anterior
    await page.setContent('<!doctype html><html lang="es"><head><style>' + css + '</style></head><body><div class="ac-fb is-bad" id="fb"><p>Respuesta correcta: is</p></div></body></html>');
    await page.evaluate(r => { window.__pedidos = []; window.__resp = r.slice(); window.__eventos = [];
      window.LeoBackend = { askLeoAI: p => { window.__pedidos.push(p); return Promise.resolve(window.__resp.shift()); } }; }, respuestas);
    await page.addScriptTag({ content: MOD });
    return page.evaluate(c => !!RisoExplicaAcademia.adjuntar(document.getElementById('fb'), Object.assign(c, { track: (n, p) => window.__eventos.push(p.estado) })), BASE);
  }
  await test('interfaz: botón «Explícame más»; al tocarlo, una sola llamada y la explicación con ejemplo', async()=>{
    assert(await montar([{ ok: true, answer: { explanation: 'Usamos is con she.', example_en: 'She is a nurse.', example_es: 'Ella es enfermera.' } }]));
    assert.strictEqual(await page.textContent('.leo-ai-btn'), 'Explícame más');
    await page.click('.leo-ai-btn'); await page.waitForSelector('.leo-ai-text');
    assert.strictEqual(await page.textContent('.leo-ai-text'), 'Usamos is con she.');
    assert.strictEqual(await page.textContent('.example-en'), 'She is a nurse.');
    assert.strictEqual(await page.$('.leo-ai-btn'), null, 'el botón desaparece');
    assert.strictEqual(await page.evaluate(()=> window.__pedidos.length), 1);
    assert.deepStrictEqual(await page.evaluate(()=> window.__eventos), ['mostrada', 'usada']);
  });
  await test('interfaz: sin respuesta (red o cupo) muestra el aviso y deja reintentar', async()=>{
    assert(await montar([{ ok: false, reason: 'daily_limit' }, { ok: true, answer: { explanation: 'Ahora sí.' } }]));
    await page.click('.leo-ai-btn'); await page.waitForSelector('.leo-ai-answer.is-error');
    assert(/explicaciones de Riso AI de hoy/.test(await page.textContent('.leo-ai-answer')));
    assert.strictEqual(await page.textContent('.leo-ai-btn'), 'Intentar de nuevo');
    await page.click('.leo-ai-btn'); await page.waitForSelector('.leo-ai-answer:not(.is-error) .leo-ai-text');
    assert.strictEqual(await page.$$eval('.leo-ai-answer', e => e.length), 1, 'no se acumulan respuestas');
  });
  await test('interfaz: no miembro o sin LeoBackend: no aparece nada', async()=>{
    await page.goto('about:blank'); await page.setContent('<div id="fb"></div>'); await page.addScriptTag({ content: MOD });
    assert.strictEqual(await page.evaluate(c => !!RisoExplicaAcademia.adjuntar(document.getElementById('fb'), Object.assign({}, c, { miembro: false })), BASE), false);
    assert.strictEqual(await page.evaluate(c => !!RisoExplicaAcademia.adjuntar(document.getElementById('fb'), c), BASE), false, 'sin LeoBackend');
  });
  await test('interfaz: sin rayas largas en los textos visibles', ()=>{ assert(!/—/.test(MOD.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''))); });
  await browser.close();
  fin();
  function fin(){ console.log('\n' + passed + ' ok, ' + failed + ' fallos'); process.exit(failed ? 1 : 0); }
})().catch(e => { console.error(e); process.exit(1); });
