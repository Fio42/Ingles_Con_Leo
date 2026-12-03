#!/usr/bin/env node
/* Registro anónimo de preguntas sin respuesta (supabase/migrations/20261202010000_riso_sin_respuesta.sql) en un Postgres real
   (PGlite): limpieza de datos personales, agrupación, tope diario y permisos (anon solo puede registrar, nunca leer). */
const fs = require('fs'), path = require('path'), assert = require('assert');
let PGlite; try { ({ PGlite } = require('@electric-sql/pglite')); } catch (e) { try { ({ PGlite } = require('/tmp/pg/node_modules/@electric-sql/pglite')); } catch (e2) { require('./omitir.js')('omitida: falta @electric-sql/pglite'); process.exit(0); } }
const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'migrations', '20261202010000_riso_sin_respuesta.sql'), 'utf8');
let ok = 0, fail = 0;
async function test(n, fn) { try { await fn(); ok++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } }
(async () => {
  const db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated;`);
  await db.exec(sql);
  const reg = async (t, plan = 'visitante', tipo = 'academia', pag = 'index.html', rol = 'anon') => {
    await db.exec('set role ' + rol);
    try { const r = await db.query('select public.riso_registrar_sin_respuesta($1,$2,$3,$4) as ok', [t, plan, tipo, pag]); return r.rows[0].ok; }
    finally { await db.exec('reset role'); }
  };
  const filas = async () => (await db.query('select * from public.riso_sin_respuesta order by primera')).rows;
  await test('anon registra una pregunta', async () => { assert.strictEqual(await reg('¿Tienen clases los domingos?'), true); assert.strictEqual((await filas()).length, 1); });
  await test('la misma pregunta con otras tildes y mayúsculas suma, no crea fila', async () => {
    await reg('tienen clases los domingos'); await reg('TIENEN CLASES LOS DOMINGOS?', 'gratis');
    const f = await filas(); assert.strictEqual(f.length, 1); assert.strictEqual(f[0].veces, 3);
  });
  await test('correo, teléfono, tarjeta y contraseña se borran en la base', async () => {
    await reg('mi correo es ana.perez@gmail.com y mi cel +57 300 123 4567, tarjeta 4111 1111 1111 1111, contraseña: Secreta123');
    const t = (await filas()).map(r => r.texto).join(' | ');
    assert.ok(!/ana\.perez|300 123|4111|Secreta123/.test(t), t);
    assert.ok(/\[dato\]/.test(t));
  });
  await test('valores raros de plan, tipo y página se normalizan', async () => {
    await reg('pregunta rara uno', 'admin', 'sql', '<script>alert(1)</script>');
    const r = (await filas()).find(x => x.texto === 'pregunta rara uno');
    assert.strictEqual(r.plan, 'visitante'); assert.strictEqual(r.tipo, 'academia'); assert.ok(!/[<>()]/.test(r.pagina));
  });
  await test('texto vacío o de 1-2 letras no se guarda', async () => { assert.strictEqual(await reg('  '), false); assert.strictEqual(await reg('ok'), false); });
  await test('texto larguísimo se corta a 160', async () => { await reg('a '.repeat(500) + 'fin'); assert.ok((await filas()).every(r => r.texto.length <= 160)); });
  await test('anon y authenticated NO pueden leer, cambiar ni borrar la tabla', async () => {
    for (const rol of ['anon', 'authenticated']) {
      for (const q of ['select * from public.riso_sin_respuesta', 'select * from public.riso_sin_respuesta_top', "update public.riso_sin_respuesta set revisada = true", 'delete from public.riso_sin_respuesta', "insert into public.riso_sin_respuesta (clave,texto,plan,tipo) values ('x','xxx','visitante','academia')"]) {
        await db.exec('set role ' + rol);
        let err = null; try { await db.query(q); } catch (e) { err = e; } finally { await db.exec('reset role'); }
        assert.ok(err && /permission denied/i.test(err.message), rol + ': ' + q + ' -> ' + (err ? err.message : 'sin error'));
      }
    }
  });
  await test('tope de 300 preguntas NUEVAS por día (las repetidas siguen sumando)', async () => {
    const antes = (await filas()).length;
    for (let i = 0; i < 320; i++) await reg('pregunta distinta numero ' + 'abcdefghijklmnopqrstuvwxyz'[i % 26] + ' ' + 'xyzw'.repeat(1 + (i / 26 | 0)).slice(0, 1 + (i / 26 | 0)));
    const f = await filas(); assert.ok(f.length <= 300, 'filas ' + f.length); assert.ok(f.length > antes);
    assert.strictEqual(await reg('tienen clases los domingos'), true);
  });
  await test('authenticated también puede registrar', async () => { assert.strictEqual(await reg('tienen clases los domingos', 'gratis', 'ingles', 'miembros.html', 'authenticated'), true); });
  console.log(`\n${ok} ok, ${fail} fallan`); process.exit(fail ? 1 : 0);
})();
