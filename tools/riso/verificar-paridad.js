/* Compara el sello de Riso publicado en el servidor con el del repositorio (8 dic 2026).
   Uso: node tools/riso/verificar-paridad.js   (necesita salida a internet hacia supabase.co)
   En el navegador también sirve: fetch('https://iviksyhzhiygkuaojply.supabase.co/functions/v1/leo-ai').then(r=>r.json()) */
const { sello } = require('./sello-servidor.js');
const local = sello();
fetch('https://iviksyhzhiygkuaojply.supabase.co/functions/v1/leo-ai').then(r => r.json()).then(j => {
  const remoto = j && j.riso;
  if (!remoto) { console.log('El servidor todavía no tiene sello (versión anterior al 8 dic): DESFASE probable. Local: ' + local); process.exit(2); }
  if (remoto === local) { console.log('PARIDAD OK: ' + local); process.exit(0); }
  console.log('DESFASE: servidor ' + remoto + ' / repositorio ' + local + '. Hay que actualizar Riso AI del servidor (ACTUALIZAR_RISO_SERVIDOR.bat).'); process.exit(1);
}).catch(e => { console.log('No se pudo consultar el servidor: ' + e.message); process.exit(3); });
