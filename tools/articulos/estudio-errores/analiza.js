const fs=require('fs'),vm=require('vm');
const W=require('path').join(__dirname,'..','..','..')+'/';
function load(f){const ctx={window:{},document:{addEventListener(){}},console,localStorage:{getItem(){return null},setItem(){}}};ctx.self=ctx.window;vm.createContext(ctx);try{vm.runInContext(fs.readFileSync(W+f,'utf8')+'\n;this.__G={GRAMMAR_BANK:typeof GRAMMAR_BANK!=="undefined"?GRAMMAR_BANK:null,VOCAB_BANK:typeof VOCAB_BANK!=="undefined"?VOCAB_BANK:null,LISTENING_BANK:typeof LISTENING_BANK!=="undefined"?LISTENING_BANK:null,WRITING_BANK:typeof WRITING_BANK!=="undefined"?WRITING_BANK:null}',ctx);}catch(e){console.error(f,e.message)};return ctx;}
const idx={};
function walk(o,pref,topic){ if(Array.isArray(o)) o.forEach(v=>walk(v,pref,topic)); else if(o&&typeof o==='object'){ const t=o.topic&&typeof o.topic==='string'?o.topic:topic; if(typeof o.id==='string'&&(o.q||o.prompt||o.word||o.options||o.tokens||o.source)) idx[pref+o.id]=Object.assign({_topic:t},o); for(const k in o) walk(o[k],pref,t);} }
// academia DB
let raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).result; let arr=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1));
for(const r of arr) walk(r.content,'ac:'+r.course_id+':',null);
// to-be (público)
const a=load('academia-data.js'); vm.runInContext('this.__A=ACADEMIA',a); const g={A:a.__A}; for(const k in g){ try{ const s=JSON.stringify(g[k]); if(s&&s.includes('"to-be"')&&s.includes('l1-a1')){ const tb=g[k]; const find=o=>{ if(o&&typeof o==='object'){ if(o.id==='to-be'&&o.lessons) return o; for(const kk in o){const r=find(o[kk]); if(r) return r;} } return null}; const c=find(tb); if(c) walk(c,'ac:to-be:',null);} }catch(e){} }
// data.js
const d=load('data.js'); for(const k of ['GRAMMAR_BANK','VOCAB_BANK','LISTENING_BANK','WRITING_BANK']) if(d.__G[k]) walk(d.__G[k],'',null);
raw=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).result; const st=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1));
let miss=0; const grp={};
for(const s of st){ const it=idx[s.item]; if(!it){miss+=s.n;continue;}
  let key = s.item.startsWith('ac:') ? s.item.split(':')[1]+'/'+(it._topic||'?') : 'g/'+(it.micro||s.item.replace(/-\d+$/,''));
  const G=grp[key]||(grp[key]={n:0,f:0,us:new Set(),items:[]}); G.n+=s.n; G.f+=s.fallos; s.us.forEach(u=>G.us.add(u)); G.items.push([s.item,s.n,s.fallos]); }
console.log('items indexados',Object.keys(idx).length,'respuestas sin mapear',miss,'de',st.reduce((a,s)=>a+s.n,0));
const rows=Object.entries(grp).filter(([k,G])=>G.us.size>=15&&G.n>=40).map(([k,G])=>[k,G.n,G.us.size,Math.round(100*G.f/G.n)]).sort((x,y)=>y[3]-x[3]);
rows.forEach(r=>console.log(r.join(' | ')));
fs.writeFileSync('grupos.json',JSON.stringify(Object.fromEntries(Object.entries(grp).map(([k,G])=>[k,{n:G.n,f:G.f,personas:G.us.size,items:G.items}])),null,0));
fs.writeFileSync('idx.json',JSON.stringify(idx));
