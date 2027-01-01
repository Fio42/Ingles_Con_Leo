const fs=require('fs');const idx=require('./idx.json');
let raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).result; const st=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1));
const S={}; st.forEach(s=>S[s.item]=s);
const sel=f=>Object.keys(S).filter(f);
const P={
 plural_they_are:['ac:to-be:l1-a3','ac:pronombres:l4-a3','ac:pronombres:l4-a6','ac:pronombres:l3-a3','ac:to-be:l4-a6'],
 ustedes_you:['ac:pronombres:l5-a1','ac:pronombres:l3-a4'],
 yo_y_otro_we:['ac:pronombres:l3-a1','ac:pronombres:l4-a2','ac:pronombres:l3-a6'],
 was_were:sel(k=>k.startsWith('ac:pasado-simple:')&&idx[k]&&idx[k]._topic==='ww'),
 irregulares:sel(k=>k.startsWith('ac:pasado-simple:')&&idx[k]&&idx[k]._topic==='irr'),
 did_base:sel(k=>k.startsWith('ac:pasado-simple:')&&idx[k]&&idx[k]._topic==='did'),
 ed_regular:sel(k=>k.startsWith('ac:pasado-simple:')&&idx[k]&&idx[k]._topic==='ed'),
 tobe_neg:sel(k=>k.startsWith('ac:to-be:')&&idx[k]&&idx[k]._topic==='neg'),
 tobe_preg:sel(k=>k.startsWith('ac:to-be:')&&idx[k]&&idx[k]._topic==='preg'),
 contracciones:sel(k=>k.startsWith('ac:to-be:')&&idx[k]&&idx[k]._topic==='afirm'),
 a_an:sel(k=>(k.startsWith('ac:articulos:')&&idx[k]&&idx[k]._topic==='aan')||k.startsWith('g-facil-art')),
 genero_he_she:['ac:pronombres:l5-a6','ac:pronombres:l4-a5','ac:pronombres:l4-a7'],
 comparativos:sel(k=>k.startsWith('g-facil-m400')||k.startsWith('g-facil6-comp')||k.startsWith('ac:comparativos:')),
 can_preg:sel(k=>k.startsWith('g-facil5-can')||k.startsWith('ac:can:')),
 its_its:sel(k=>k.startsWith('g-facil8-itsits')),
 there_their:sel(k=>k.startsWith('g-facil-there')),
 demostrativos:sel(k=>k.startsWith('g-facil-this')||(idx[k]&&idx[k].micro==='dem-elegir-demostrativo')),
 do_does:sel(k=>k.startsWith('g-facil7-dodoes')||k.startsWith('g-principiante5-dodoes')||k.startsWith('ac:do-does:')),
 some_any:sel(k=>k.startsWith('g-facil-some')),
 in_on_at:sel(k=>k.startsWith('ac:in-on-at:')||k.startsWith('g-facil-prep')),
 presente_s:sel(k=>k.startsWith('ac:presente-simple:')),
 tobe_forma:sel(k=>k.startsWith('ac:to-be:')&&idx[k]&&idx[k]._topic==='forma'),
};
// Cada ejercicio cuenta en un solo grupo: lo que ya está en plural_they_are sale de los demás (corrección del 31 dic 2026).
const plural=new Set(P.plural_they_are); for(const k in P) if(k!=='plural_they_are') P[k]=P[k].filter(it=>!plural.has(it));
const out=[];
for(const [k,items] of Object.entries(P)){ let n=0,f=0;const us=new Set(); const det=[]; for(const it of items){const s=S[it]; if(!s) continue; n+=s.n; f+=s.fallos; s.us.forEach(u=>us.add(u)); det.push(it+':'+s.fallos+'/'+s.n);} out.push({k,n,f,personas:us.size,pct:n?Math.round(1000*f/n)/10:0,items:det.length,det}); }
out.sort((a,b)=>b.pct-a.pct); out.forEach(o=>console.log(o.k.padEnd(18),'n',o.n,'personas',o.personas,'error',o.pct+'%','items',o.items));
fs.writeFileSync('patrones.json',JSON.stringify(out,null,1));
