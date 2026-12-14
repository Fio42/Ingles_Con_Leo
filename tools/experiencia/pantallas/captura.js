/* Capturas de la experiencia con los archivos REALES del sitio y una nube falsa (sin red ni base real).
   Uso: XP=escenarios/s1.json FC=3 node captura.js miembros.html 0 390 salida.png [script.js]
   Variables: XP/XPA resumen antes/después, FC ejercicios gratis hechos hoy, DARK=1, GUEST=1, CLICK=selector, WAIT=ms */
let chromium; try{ chromium = require('playwright').chromium; }catch(e){ chromium = require('/opt/npm-tools/node_modules/playwright').chromium; }
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..','..');
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const f=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]).replace(/^\//,''));fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);res.end();return;}if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/ integrity="[^"]*"/g,''));res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});res.end(b);});});
const FAKE=fs.readFileSync(''+__dirname+'/supabase-falso.js','utf8');
(async()=>{
 await new Promise(r=>server.listen(8765,r));
 const b=await chromium.launch();
 const [pageName,member,width,out,inject]=process.argv.slice(2);
 const mobile=+width<700;
 const ctx=await b.newContext({viewport:{width:+width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:2});
 const p=await ctx.newPage();
 await p.addInitScript(c=>{window.__FAKE=c;window.__XP_FIN=!!c.xpAfter;if(c.guest){var d=new Date();var t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('leoLocalDailyCount:'+t,String(c.gc||0));localStorage.setItem('leo_profile@@g',JSON.stringify({level:'facil',src:'self'}));return;}localStorage.setItem('sb-test-auth-token',JSON.stringify({user:{id:'m1',email:'ana@example.com'},access_token:'t'}));if(!localStorage.getItem('leo_profile@@u:m1'))localStorage.setItem('leo_profile@@u:m1',JSON.stringify({name:'Ana',level:'facil',src:'self',onboarded:true,createdAt:Date.now()}));if(c.dark){localStorage.setItem('icl.theme_claro_20261209','1');localStorage.setItem('icl.theme','dark');}if(c.member){localStorage.setItem('leo_member_hint','1');}if(c.seed)Object.keys(c.seed).forEach(k=>localStorage.setItem(k,c.seed[k]));},{member:member==='1',xp:process.env.XP?JSON.parse(fs.readFileSync(process.env.XP,'utf8')):null,xpAfter:process.env.XPA?JSON.parse(fs.readFileSync(process.env.XPA,'utf8')):null,dark:!!process.env.DARK,guest:!!process.env.GUEST,gc:+(process.env.GC||0),fc:+(process.env.FC||0),seed:process.env.SEED?JSON.parse(fs.readFileSync(process.env.SEED,'utf8')):null});
 await p.route('**/*',route=>{const u=route.request().url();if(u.startsWith('http://localhost'))return route.continue();if(u.includes('supabase'))return route.fulfill({contentType:'application/javascript',body:FAKE});if(u.includes('fonts.g'))return route.continue();return route.abort();});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:8765/'+pageName,{waitUntil:'load'});
 await p.waitForTimeout(+(process.env.WAIT||3500));
 if(process.env.CLICK){try{await p.evaluate(s=>{var e=[...document.querySelectorAll(s)].filter(x=>x.offsetParent);e[e.length-1].click();},process.env.CLICK);}catch(e){console.log('noclick',e.message.slice(0,80));}await p.waitForTimeout(900);}
 if(inject){ p.on('console',m=>console.log('C:',m.text())); await p.addScriptTag({path:inject}); await p.waitForTimeout(800);}
 if(process.env.SCROLL)await p.evaluate(y=>window.scrollTo(0,+y),process.env.SCROLL);await p.waitForTimeout(300);await p.screenshot({path:out,fullPage:!!process.env.FULL});
 console.log('ok',out,errs.slice(0,3).join(' | '));
 await b.close();server.close();
})();
