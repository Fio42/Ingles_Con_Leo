#!/usr/bin/env node
/* Portada: Riso siempre visible (también en el celular) con una invitación temporal que nunca tapa contenido y no se
   repite en la visita (decisión de Leo, 8 dic 2026). Uso: node tools/tests/riso-portada.e2e.js */
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..'); let fallas=0; const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const p=path.join(root,u==='/'?'/index.html':u);if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(0,async()=>{
 const base='http://127.0.0.1:'+srv.address().port; const b=await chromium.launch({executablePath:fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined,args:['--no-sandbox']});
 for (const [w,h] of [[375,812],[320,640],[1280,800]]) {
  // Decisión de Leo (8-9 dic): Riso siempre visible y nunca tapa botones, precios, formularios ni texto. La invitación es
  // temporal: en computadora una burbuja de 8 s (solo donde no tapa nada); en el celular, guiño + punto en el Riso de la barra.
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500}); await ctx.route(/supabase\.co|googletagmanager|facebook|jsdelivr|unpkg|google\.com/,r=>r.abort());
  const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/index.html'); await pg.waitForTimeout(6500);
  if(w<768){ await pg.evaluate(()=>{const t=document.querySelector('.hm-riso-pitch');window.scrollTo(0,t.getBoundingClientRect().bottom+scrollY+40);}); await pg.waitForTimeout(800); }   // en el teléfono espera a que pase la tarjeta «Conoce a Riso AI»
  const m=await pg.evaluate(()=>{const f=document.getElementById('leobotFab'),g=document.getElementById('leobotGreet'),d=document.querySelector('.leobot-fab-dot');const rf=f&&f.getBoundingClientRect();
    let tapa=false; if(g&&g.classList.contains('show')){const r=g.getBoundingClientRect();g.style.visibility='hidden';for(const x of [r.left+6,r.left+r.width/2,r.right-6])for(const y of [r.top+6,r.top+r.height/2,r.bottom-6]){const e=document.elementFromPoint(x,y);if(e&&e.closest('a,button,input,form,[class*=price],[class*=plan]')&&!e.closest('.leobot-fab,.mobile-nav'))tapa=true;}g.style.visibility='';}
    return {fabVisible:!!f&&getComputedStyle(f).display!=='none'&&rf.width>0,greet:!!(g&&g.classList.contains('show')),punto:!!(d&&!d.hidden),tapa,sw:document.documentElement.scrollWidth,vw:innerWidth};});
  const aviso = w<900 ? (m.punto && !m.greet) : m.greet;
  await pg.waitForTimeout(9500); const sigue=await pg.evaluate(()=>{const g=document.getElementById('leobotGreet'),d=document.querySelector('.leobot-fab-dot');return (g&&g.classList.contains('show'))||!!(d&&!d.hidden);});
  await pg.reload(); await pg.waitForTimeout(6500); const otraVez=await pg.evaluate(()=>{const g=document.getElementById('leobotGreet');return !!(g&&g.classList.contains('show'));});
  const ok = m.fabVisible && aviso && !m.tapa && !sigue && !otraVez && m.sw<=m.vw && !errs.filter(e=>/leobot|chatbot|riso/i.test(e)).length; if(!ok) fallas++;
  console.log((ok?'  ok   ':'  FAIL ')+'portada '+w+' px: Riso visible, invitación temporal sin tapar nada, no se repite en la visita, sin desbordes', ok?'':JSON.stringify({m,sigue,otraVez,errs}));
  await ctx.close(); }
 await b.close(); srv.close(); process.exit(fallas?1:0); });
