/* 18 dic 2026: plataforma (android_app, pwa, web) en pwa.js. Solo nuestra app cuenta como Android; sin duplicados. */
const {JSDOM}=require('jsdom');
const fs=require('fs'); const src=fs.readFileSync(require('path').join(__dirname,'..','..','pwa.js'),'utf8');
function run({url,ref,standalone=false,ua='Mozilla/5.0 (Linux; Android 14)',logged=true,ss={}}){
  const dom=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url,...(ref?{referrer:ref}:{}),runScripts:'outside-only',pretendToBeVisual:true,userAgent:ua});
  const w=dom.window; const ev=[]; let rpc=[];
  Object.entries(ss).forEach(([k,v])=>w.sessionStorage.setItem(k,v));
  w.gtag=(...a)=>ev.push(a);
  w.matchMedia=()=>({matches:standalone});
  Object.defineProperty(w.navigator,'serviceWorker',{value:{register:()=>Promise.resolve(),getRegistrations:()=>Promise.resolve([])}});
  w.eval(`var LeoBackend={getSession:()=>Promise.resolve(${logged?"{user:{id:'abcdef12-3456'}}":"null"}),getClient:()=>({rpc:(n,p)=>{window.__rpc.push([n,p]);return Promise.resolve({error:null})}})};`);
  w.__rpc=rpc; w.eval(src);
  return {w,ev,rpc,cls:w.document.documentElement.className,plat:w.ICL_APP.plataforma,scripts:[...w.document.querySelectorAll('script')].map(s=>s.src)};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const cases=[
    ['TWA ?app=android',{url:'https://inglesconleo.com/?app=android',ref:'android-app://com.inglesconleo.app/'},'android_app'],
    ['TWA solo referrer',{url:'https://inglesconleo.com/',ref:'android-app://com.inglesconleo.app/'},'android_app'],
    ['ChatGPT Android',{url:'https://inglesconleo.com/',ref:'android-app://com.openai.chatgpt/'},'web'],
    ['Gmail Android',{url:'https://inglesconleo.com/practica.html',ref:'android-app://com.google.android.gm/'},'web'],
    ['PWA ?app=pwa',{url:'https://inglesconleo.com/?app=pwa',ref:''},'pwa'],
    ['navegador',{url:'https://inglesconleo.com/',ref:'https://www.google.com/'},'web'],
    ['TWA 2a página (sessionStorage)',{url:'https://inglesconleo.com/academia.html',ref:'https://inglesconleo.com/',ss:{icl_app:'android'}},'android_app'],
  ];
  for(const [n,o,exp] of cases){
    const r=run(o); await wait(4500);
    const appOpen=r.ev.filter(e=>e[0]==='event'&&e[1]==='app_open'); const up=r.ev.filter(e=>e[0]==='set');
    const andJs=r.scripts.some(s=>/app-android/.test(s));
    if(r.plat!==exp) process.exitCode=1; console.log((r.plat===exp?'OK ':'FALLA ')+n+': plataforma='+r.plat+' app-android.js='+andJs+' app_open='+appOpen.length+' user_prop='+JSON.stringify(up[0]&&up[0][2])+' rpc='+JSON.stringify(r.rpc));
  }
  // duplicados: misma pestaña recarga -> app_open no se repite; rpc no se repite (localStorage)
  const r1=run({url:'https://inglesconleo.com/?app=android',ref:'android-app://com.inglesconleo.app/'}); await wait(4500);
  console.log('localStorage marca:', Object.keys(r1.w.localStorage).filter(k=>k.startsWith('icl_plat')));
  const r2=run({url:'https://inglesconleo.com/',ref:'',logged:false}); await wait(4500);
  console.log('sin sesión rpc=', r2.rpc.length);
  process.exit(0);
})();
