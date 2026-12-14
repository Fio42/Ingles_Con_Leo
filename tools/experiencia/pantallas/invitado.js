let chromium; try{ chromium = require('playwright').chromium; }catch(e){ chromium = require('/opt/npm-tools/node_modules/playwright').chromium; }
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..','..');
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const f=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);res.end();return;}if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/ integrity="[^"]*"/g,''));res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});res.end(b);});});
(async()=>{
 await new Promise(r=>server.listen(8766,r));
 const b=await chromium.launch(); const dark=!!process.env.DARK;
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.addInitScript(dk=>{ if(dk){localStorage.setItem('icl.theme_claro_20261209','1');localStorage.setItem('icl.theme','dark');} }, dark);
 await p.route('**/*',r=>{const u=r.request().url(); if(u.startsWith('http://localhost')||u.includes('fonts.g'))return r.continue(); return r.abort();});
 await p.goto('http://localhost:8766/practica.html',{waitUntil:'load'}); await p.waitForTimeout(2500);
 for(let q=0;q<10;q++){ if(await p.evaluate(()=>!!document.querySelector('.session-summary'))) break;
   const ok = await p.evaluate(()=>{const opt=[...document.querySelectorAll('#optList button, #optList label, #optList .option, .option-list > *, .error-word, [data-word-idx], .err-word, .tap-word')].find(e=>e.offsetParent);if(opt){opt.click();return opt.textContent.trim();} var bs=[...document.querySelectorAll('.session-shell button, .practice-card button, #practiceArea button')].filter(e=>e.offsetParent).map(e=>e.className+'|'+e.textContent.trim().slice(0,20)); var w=[...document.querySelectorAll('.word-bank button, .wb-word, .bank-word, [data-word]')].find(e=>e.offsetParent); if(w){w.click(); return 'banco:'+w.textContent.trim();} return 'SIN:'+bs.join(' ; ');});
   await p.waitForTimeout(500);
   const nx = await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.offsetParent&&/Comprobar|Siguiente|Continuar|Ver (mi )?resultado|Terminar/i.test(e.textContent));if(b){b.click();return b.textContent.trim();}return null;});
   await p.waitForTimeout(600);
   const nx2 = await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.offsetParent&&/Siguiente|Continuar|Ver (mi )?resultado|Terminar/i.test(e.textContent));if(b){b.click();return b.textContent.trim();}return null;});
   await p.waitForTimeout(700);
   console.log('q',q,ok,nx,nx2);
 }
 await p.waitForTimeout(1500);
 const g = await p.evaluate(()=>{const g=document.querySelector('[data-xp="invitado"]'); if(g) g.scrollIntoView({block:'center'}); return g? g.innerText.slice(0,200):null;});
 console.log('INVITADO:', g, 'count', await p.evaluate(()=>Object.keys(localStorage).filter(k=>/leoLocalDailyCount/.test(k)).map(k=>k+'='+localStorage.getItem(k)).join(',')));
 await p.waitForTimeout(400); await p.screenshot({path: process.argv[2]||'g1.png'}); if(process.argv[3]){ const h=await p.evaluate(()=>{const s=document.querySelector('.session-summary'); const r=s.getBoundingClientRect(); return [r.top+scrollY, r.height];}); await p.screenshot({path:process.argv[3], fullPage:true, clip:{x:0,y:h[0],width:390,height:Math.min(h[1],2600)}}); }
 console.log('errores', errs.slice(0,3));
 await b.close(); server.close();
})();
