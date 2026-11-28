// Riso es especialista en inglés: lo que claramente no es de inglés se redirige sin gastar IA; todo lo que pide algo
// «en inglés» (o cómo decir, preguntar o traducir algo) pasa siempre. Lo ambiguo pasa al modelo, que pide aclarar.
import assert from 'assert'
import { filtroServidor } from '../../supabase/functions/leo-ai/riso-chat.mjs'
const REDIRIGE = ['¿Cuál es la raíz cuadrada de 17?', '¿Cuánto es 2+2?', '¿cuánto es 5x3?', '¿Qué hora es?', 'Dame una receta de pasta', '¿Me ayudas con mi tarea de matemáticas?',
  'capital de Francia', '¿Quién ganó el mundial?', 'Escríbeme un código en Python', 'resuelve esta ecuación']
const PASA = ['¿Cómo se dice raíz cuadrada en inglés?', 'How do you say 2+2 in English?', '¿Cómo se dice 2+2 en inglés?', '¿Cómo pregunto qué hora es?', 'What time is it in English?',
  '¿Cómo se dice receta de pasta?', 'Traduce: receta de pasta', '¿Me ayudas con mi tarea de inglés?', '¿Cuál es la capital de Francia en inglés?', '¿Qué significa capital?',
  '¿Cómo le digo a mi jefe que llego tarde?', '¿Cuándo uso do y does?', '¿Y en pasado?', 'No entendí', '¿Por qué?', 'raíz cuadrada', 'I have 2 more books']
const SOPORTE = ['No puedo pagar', 'Olvidé mi contraseña', 'quiero cancelar mi suscripción', '¿Cuánto cuesta la membresía?']
let p = 0, f = 0
const t = (n, fn) => { try { fn(); p++; console.log('  ok   ' + n) } catch (e) { f++; console.log('  FAIL ' + n + '\n       ' + e.message) } }
for (const q of REDIRIGE) t('redirige sin IA: ' + q, () => { const r = filtroServidor(q, false); assert.ok(r && r.tipo === 'fuera_de_alcance', JSON.stringify(r)); assert.ok(/inglés/.test(r.texto)) })
for (const q of PASA) t('pasa a Riso: ' + q, () => assert.strictEqual(filtroServidor(q, false), null))
for (const q of SOPORTE) t('Soporte (no Riso ni LeoBot): ' + q, () => { const r = filtroServidor(q, false); assert.ok(r && r.tipo === 'soporte') })
console.log('\n' + p + ' ok, ' + f + ' fallos'); process.exit(f ? 1 : 0)
