// Utilidades compartidas de las pruebas Sandbox. Nada de esto toca produccion: solo lee tools/sandbox/.env.sandbox.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.join(here, '..', '..');
export function loadEnv(){
  const f = path.join(here, '.env.sandbox');
  if(!fs.existsSync(f)){ console.error('Falta tools/sandbox/.env.sandbox (copia sandbox.env.example y llenalo).'); process.exit(2); }
  const env = {};
  for(const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)){
    const m = /^\s*([A-Z0-9_]+)\s*=\s*([^#\r\n]*?)\s*(?:#.*)?$/.exec(line);
    if(m) env[m[1]] = m[2].trim();
  }
  return env;
}
export function need(env, keys){
  const miss = keys.filter(k => !env[k]);
  if(miss.length){ console.error('Faltan en .env.sandbox: ' + miss.join(', ')); process.exit(2); }
}
