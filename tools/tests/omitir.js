/* Una prueba que no puede correr (falta una dependencia o un archivo privado) NO cuenta como aprobada.
   Se anuncia con «OMITIDA» y el proceso termina con código 1, para que nunca pase en silencio.
   Solo si se define LEO_PERMITIR_OMITIR=1 (a propósito, por ejemplo en una máquina sin los archivos privados)
   la omisión se acepta y el código de salida no cambia. */
let marcada = false;
module.exports = function omitir(motivo){
  const permitido = process.env.LEO_PERMITIR_OMITIR === '1';
  console.log('OMITIDA: ' + String(motivo).replace(/^\s*\(?\s*(omitida:?\s*)?/i, '').replace(/\)\s*$/, '') + (permitido ? ' (permitido por LEO_PERMITIR_OMITIR=1)' : ' -> cuenta como FALLA (instala lo que falta o define LEO_PERMITIR_OMITIR=1)'));
  if(!permitido && !marcada){ marcada = true; process.on('exit', () => { process.exitCode = 1; }); }
};
