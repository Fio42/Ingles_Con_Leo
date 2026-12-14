import { fileURLToPath } from 'url'; import path from 'path'; const __dirname = path.dirname(fileURLToPath(import.meta.url));
import * as XP from '../../supabase/functions/upgrade-nudge-emails/experiencia-email-core.mjs'
import fs from 'fs'
const r = n => JSON.parse(fs.readFileSync(__dirname+'/pantallas/escenarios/'+n+'.json','utf8'))
const site='https://inglesconleo.com'
const casos=[['welcome','s1',false],['limit_reached','s1b',false],['limit_reset','s2',false],['reactivation_3d','s4',true],['reactivation_day14','s4',false],['member_activation','s2',true],['day3','s2',false],['welcome',null,false]]
for (const [k,f,m] of casos){ for (const fr of [0,1]){ const b=XP.bloqueExperiencia(k, f? r(f):null, {site, miembro:m, frase:fr, xpUltimoCorreo: k==='reactivation_3d'?250:null}); console.log(k, f, 'frase', fr, '=>', b? b.html.replace(/<[^>]+>/g,'').trim() : '(sin bloque)'); if(k==='welcome'||k==='day3'||!f) break; } }
