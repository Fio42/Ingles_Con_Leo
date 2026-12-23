/* Verifica artículos en celular (320, 360 y 375 px): desbordes, errores de JS y que el quiz se pueda completar.
   Uso: python3 -m http.server 8765 &  luego  node tools/articulos/movil.js <slug> [<slug>...] */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(require('fs').existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] } : {});
  const pages = process.argv.slice(2); if(!pages.length){ console.log('Uso: node tools/articulos/movil.js <slug> [<slug>...]  (con un servidor: python3 -m http.server 8765 desde la raiz)'); process.exit(1); }
  for (const w of [320,360,375]) for (const p of pages) {
    const c = await b.newContext({ viewport:{width:w,height:740}, isMobile:true, hasTouch:true });
    const pg = await c.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
    await pg.route(/googletagmanager|supabase|facebook|fonts\.g/, r=>r.abort());
    await pg.goto('http://localhost:8765/'+p+'.html',{waitUntil:'load'});
    const r = await pg.evaluate(() => {
      const vw = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
      const over = [...document.querySelectorAll('main *')].filter(e => { const rc=e.getBoundingClientRect(); if (rc.right <= vw+1) return false; let a=e.parentElement; while(a){ const s=getComputedStyle(a); if(/(auto|scroll)/.test(s.overflowX)) return false; a=a.parentElement;} return true; }).slice(0,3).map(e=>e.tagName+'.'+e.className);
      return { sw, vw, over };
    });
    // responde el quiz completo
    const qs = await pg.$$('.toeic-mini-opts');
    for (const q of qs) { const o = await q.$('.option'); await o.click(); }
    const res = await pg.$eval('.toeic-mini-result', e => !e.hidden && e.textContent.slice(0,40));
    if (w===360) await pg.screenshot({path:require('os').tmpdir()+'/'+p+'-360.png', fullPage:false});
    console.log(w, p, 'scroll', r.sw>r.vw?'DESBORDA':'ok', r.over.join(','), 'quiz', qs.length, res, errs.join('|'));
    await c.close();
  }
  await b.close();
})();
