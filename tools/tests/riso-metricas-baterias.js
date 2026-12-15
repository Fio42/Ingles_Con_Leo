// Clasifica las respuestas de las baterías a ciegas de Riso AI (15 dic 2026): correctas, incorrectas y limitaciones reconocidas.
// Uso: node tools/tests/riso-metricas-baterias.js 36:/tmp/b36.json 37:/tmp/b37.json ...
// Cubierta = el contenido del sitio la responde (la regex esperada no es solo «nose»). No cubierta = lo correcto es «no sé».
// Precisión = correctas / (correctas + incorrectas). Cobertura = correctas cubiertas / cubiertas.
const path = require('path');
let C = { correctas: 0, incorrectas: 0, limitaciones: 0, cubiertas: 0, cubiertasOk: 0, noCubiertas: 0, noCubiertasReconocidas: 0, total: 0 }, detalle = [];
for (const arg of process.argv.slice(2)) {
  const [b, f] = arg.split(':'), casos = require(path.join(__dirname, 'riso-gratis-bateria' + b + '.js')), inf = require(path.resolve(f));
  inf.bateria.forEach((r, i) => {
    const re = casos[i][1], soloNose = /^\^nose\\\|$/.test(re.source), puedeNose = /\^nose/.test(re.source);
    C.total++;
    const nose = r.destino === 'nose';
    if (soloNose) { C.noCubiertas++; if (nose) { C.noCubiertasReconocidas++; C.limitaciones++; } else if (r.ok) C.correctas++; else { C.incorrectas++; detalle.push('INCORRECTA (debía decir no sé) b' + b + ': ' + r.q); } return; }
    if (!puedeNose) C.cubiertas++;
    if (nose) { C.limitaciones++; if (!puedeNose) detalle.push('LIMITACIÓN en cubierta b' + b + ': ' + r.q); return; }
    if (r.ok) { C.correctas++; if (!puedeNose) C.cubiertasOk++; } else { C.incorrectas++; detalle.push('INCORRECTA b' + b + ': ' + r.q + ' -> ' + String(r.texto).slice(0, 120)); }
  });
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-';
console.log(JSON.stringify(C));
console.log('Precisión (correctas / respondidas): ' + pct(C.correctas, C.correctas + C.incorrectas));
console.log('Cobertura de lo cubierto por el sitio: ' + pct(C.cubiertasOk, C.cubiertas));
console.log('No cubiertas reconocidas como límite: ' + pct(C.noCubiertasReconocidas, C.noCubiertas));
console.log('Respuestas incorrectas: ' + C.incorrectas + ' de ' + C.total);
detalle.forEach(x => console.log('  ' + x));
