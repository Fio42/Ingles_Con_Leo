// Contraste de los textos de la experiencia y choque de botones con elementos fijos (Riso, barras)
(function(){
function rgb(c){var m=c.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0];}
function lum(c){var a=[c[0],c[1],c[2]].map(function(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2];}
function fondo(el){var e=el;while(e&&e.nodeType===1){var cs=getComputedStyle(e);var c=rgb(cs.backgroundColor);if((c[3]===undefined||c[3]>0.85)&&cs.backgroundColor!=='rgba(0, 0, 0, 0)')return c; if(cs.backgroundImage&&cs.backgroundImage.indexOf('gradient')>=0){var g=cs.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{6}/i);if(g)return rgb(g[0]);} e=e.parentElement;}return [255,255,255];}
var peor=99, malos=[];
document.querySelectorAll('[data-xp] *').forEach(function(el){
  if(!el.childNodes.length||![].some.call(el.childNodes,function(n){return n.nodeType===3&&n.textContent.trim();}))return;
  if(!el.offsetParent)return;
  var cs=getComputedStyle(el), f=rgb(cs.color), b=el.closest('.xpx__lv')?rgb(getComputedStyle(el.closest('.xpx__lv'),'::before').backgroundColor):fondo(el);
  var a=f[3]===undefined?1:f[3]; if(a<1){f=[f[0]*a+b[0]*(1-a),f[1]*a+b[1]*(1-a),f[2]*a+b[2]*(1-a)];}
  var L1=lum(f),L2=lum(b),r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  var grande=parseFloat(cs.fontSize)>=18.6||(parseFloat(cs.fontSize)>=14&&+cs.fontWeight>=700);
  if(r<peor)peor=r; if(r<(grande?3:4.5))malos.push(el.textContent.trim().slice(0,30)+' '+r.toFixed(2));
});
var fijos=[].filter.call(document.querySelectorAll('body *'),function(e){var cs=getComputedStyle(e);return (cs.position==='fixed'||cs.position==='sticky')&&e.offsetParent!==undefined&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().width<200&&!e.closest('[data-xp]');});
var choques=[];
document.querySelectorAll('.xpx__btn,.xpgain__btn,[data-xp-registro]').forEach(function(bt){var r=bt.getBoundingClientRect();if(r.width===0)return;fijos.forEach(function(f){var q=f.getBoundingClientRect();if(r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top)choques.push(bt.textContent.trim()+' x '+(f.className||f.tagName));});});
var desborde=[].filter.call(document.querySelectorAll('[data-xp]'),function(e){return e.scrollWidth>e.clientWidth+2;}).length;
console.log('CHECK contraste_min='+peor.toFixed(2)+' bajo_umbral='+JSON.stringify(malos)+' choques_con_fijos='+JSON.stringify(choques)+' desbordes='+desborde+' piezas='+document.querySelectorAll('[data-xp]').length);
})();
