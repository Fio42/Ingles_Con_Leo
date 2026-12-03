#!/usr/bin/env node
/* Portada: Riso siempre visible (también en el celular) con su invitación «¿Necesitas ayuda?», que se queda hasta que la
   persona la cierra y no vuelve en esa visita. Uso: node tools/tests/riso-portada.e2e.js */
let chromium; try { chromium = require('playwright').chromium; } catch (e) { require('./omitir.js')('omitida: falta playwright'); process.exit(0); }
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..'); let fallas=0; const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const p=path.join(root,u==='/'?'/index.html':u);if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(0,async()=>{
 const base='http://127.0.0.1:'+srv.address().port; const b=await chromium.launch({executablePath:fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined,args:['--no-sandbox']});
 for (const [w,h] of [[375,812],[320,640],[1280,800]]) {
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500}); await ctx.route(/supabase\.co|googletagmanager|facebook|jsdelivr|unpkg|google\.com/,r=>r.abort());
  const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/index.html'); await pg.waitForTimeout(6500); 
  if(w<768){ // en el teléfono la invitación espera a que la tarjeta «Conoce a Riso AI» salga de la pantalla
    const antes=await pg.evaluate(()=>document.getElementById('leobotGreet').classList.contains('show'));
    if(antes){fallas++; console.log('  FAIL portada '+w+': la invitación tapa la tarjeta de Riso AI');}
    await pg.evaluate(()=>{const t=document.querySelector('.hm-riso-pitch');window.scrollTo(0,t.getBoundingClientRect().bottom+scrollY+40);}); await pg.waitForTimeout(800);
  }
  const m=await pg.evaluate(()=>{const f=document.getElementById('leobotFab'),g=document.getElementById('leobotGreet');const rf=f&&f.getBoundingClientRect(),rg=g&&g.getBoundingClientRect();return {docked:document.documentElement.classList.contains('leobot-docked'),fabVisible:!!f&&getComputedStyle(f).display!=='none'&&rf.width>0,greet:g&&g.classList.contains('show')&&getComputedStyle(g).display!=='none',greetText:g&&g.textContent.trim(),fab:rf&&[Math.round(rf.left),Math.round(rf.top),Math.round(rf.right),Math.round(rf.bottom)],gr:rg&&[Math.round(rg.left),Math.round(rg.top),Math.round(rg.right)],sw:document.documentElement.scrollWidth,vw:document.documentElement.clientWidth}});
  if(!m.greet){fallas++; console.log('  FAIL portada '+w+': sin invitación'); await ctx.close(); continue;}
  await pg.waitForTimeout(9000); const sigue=await pg.evaluate(()=>document.getElementById('leobotGreet').classList.contains('show'));
  await pg.click('#leobotGreetClose'); await pg.reload(); await pg.waitForTimeout(4500); const trasCerrar=await pg.evaluate(()=>document.getElementById('leobotGreet').classList.contains('show'));
  const ok = m.fabVisible && m.greet && sigue && !trasCerrar && m.sw<=m.vw && !errs.filter(e=>/leobot|chatbot|riso/i.test(e)).length; if(!ok) fallas++; console.log((ok?'  ok   ':'  FAIL ')+'portada '+w+' px: Riso visible, invitación fija hasta cerrarla, sin desbordes', ok?'':JSON.stringify({m,sigue,trasCerrar,errs}));
  await ctx.close(); }
 await b.close(); srv.close(); process.exit(fallas?1:0); });
