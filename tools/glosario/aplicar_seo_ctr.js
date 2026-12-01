#!/usr/bin/env node
/* Aplica tools/glosario/seo-ctr.json a las fichas ya publicadas SIN regenerar el glosario entero: cambia solo <title>,
   la descripción y sus copias de og/twitter, la fecha dateModified y el lastmod del sitemap de esas fichas. Las URLs y el
   contenido no cambian. Idempotente. Uso: node tools/glosario/aplicar_seo_ctr.js  (--comprobar: solo valida) */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..'), HOY = process.env.FECHA || new Date().toISOString().slice(0, 10);
const SEO = JSON.parse(fs.readFileSync(path.join(__dirname, 'seo-ctr.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const solo = process.argv.includes('--comprobar'); let sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8'), n = 0;
Object.keys(SEO).filter(k => !k.startsWith('_')).forEach(slug => {
  const f = path.join(root, 'glosario', slug, 'index.html');
  if(!fs.existsSync(f)) throw new Error('No existe la ficha ' + slug);
  const { titulo, descripcion } = SEO[slug];
  if(titulo.length > 62 || descripcion.length > 158) throw new Error(slug + ': título o descripción demasiado largos');
  let s = fs.readFileSync(f, 'utf8'); const antes = s;
  const rep = (re, val) => { if(!re.test(s)) throw new Error(slug + ': no encontré ' + re); s = s.replace(re, val); };
  rep(/<title>[^<]*<\/title>/, '<title>' + esc(titulo) + '</title>');
  rep(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(descripcion) + '">');
  rep(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(titulo) + '">');
  rep(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(descripcion) + '">');
  rep(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + esc(titulo) + '">');
  rep(/<meta name="twitter:description" content="[^"]*">/, '<meta name="twitter:description" content="' + esc(descripcion) + '">');
  if(s !== antes){ s = s.replace(/"dateModified": "\d{4}-\d{2}-\d{2}"/, '"dateModified": "' + HOY + '"');
    sm = sm.replace(new RegExp('(<loc>https://inglesconleo.com/glosario/' + slug + '/</loc><lastmod>)[^<]*'), '$1' + HOY); n++; }
  if(!solo) fs.writeFileSync(f, s);
});
if(!solo) fs.writeFileSync(path.join(root, 'sitemap.xml'), sm);
console.log((solo ? 'ok: ' : 'Listo: ') + n + ' fichas con cambios');
