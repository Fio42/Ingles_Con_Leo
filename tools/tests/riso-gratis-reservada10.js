/* CONJUNTO RESERVADO 10 (9 dic 2026, madrugada, escrito a ciegas tras medir R9 y ANTES de corregir nada de R10).
   NO se usa para ajustar a Riso. Se ejecuta solo en la proxima medicion. Esta lista no se edita.
   «^nose\|» = no sabe con honestidad (no cuenta como correcta). */
module.exports = [
  [['como se dice cuchara', 'y en plural?'], /spoons/i],
  [['pasado de write', 'y el participio?'], /written/i],
  ['que significa run out of', /quedarse sin|acabar|agotar/i],
  ['como se dice estoy cansado', /i'?m tired|i am tired/i],
  ['q significa btw', /by the way|por cierto/i],
  ['como se dice sandia', /watermelon/i],
  ['que quiere decir although', /aunque/i],
  ['lo contrario de early', /late/i],
  ['plural de child', /children/i],
  ['como digo que tengo hambre', /i'?m hungry|i am hungry/i],
  ['como pregunto donde esta el baño', /where is the (bathroom|restroom|toilet)|where'?s the (bathroom|restroom)/i],
  ['como pido la cuenta en un restaurante', /check|bill/i],
  ['esta bien dicho she have a car', /has/i],
  ['esta bien dicho i am agree', /i agree/i],
  ['diferencia entre say y tell', /say|tell/i],
  ['cuando se usa since y for', /since|for/i],
  ['como se dice 3 de mayo', /may (3rd|third)|third of may/i],
  ['como se dice 1990', /nineteen ninety/i],
  ['que es el presente perfecto', /have|has/i],
  ['que significa i miss you', /extra[ñn]o|echo de menos/i],
  ['como se dice me duele la cabeza', /headache|my head hurts/i],
  ['quiero seguir practicando el pasado simple', /practicar.*pasado|pasado.*practic/i],
  ['como digo que trabajo en un hospital', /i work (in|at) a hospital/i],
  ['como se pronuncia knife', /n|naif|^nose\|/i],
];
