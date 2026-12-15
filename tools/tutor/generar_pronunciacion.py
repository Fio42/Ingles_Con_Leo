#!/usr/bin/env python3
"""Genera riso/tutor/pronunciacion.js: pronunciación (IPA, inglés de Estados Unidos) para que Riso responda
«¿cómo se pronuncia X?» sin IA. Fuente: CMU Pronouncing Dictionary (diccionario público de la Universidad
Carnegie Mellon, inglés estadounidense), convertido de ARPAbet a IPA con la sílaba fuerte marcada con ˈ.
Palabras: todas las del vocabulario de la práctica (VOCAB_BANK de data.js, una sola palabra) + una lista de palabras
que suelen pronunciar mal los hispanohablantes (abajo). Solo se incluye la primera pronunciación del diccionario.
Las aproximaciones en español salen SOLO de lo que ya escribió el Profe Leo en articulo-pronunciacion-ingles.html.
Uso (desde la carpeta inglesconLeo, con pip install cmudict):
   python3 tools/tutor/generar_pronunciacion.py
"""
import json, os, re, sys
import cmudict

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
DIFICILES = """schedule comfortable vegetable wednesday chocolate clothes island recipe often women determine colonel receipt debt
salmon knife knee know listen castle answer honest hour walk talk could should would world word work girl bird three think
thought through though tough enough laugh people beach sheet live leave ship sheep full fool cut cart focus sweat sword suite
sure usually idea video menu area february library probably interesting different every family business chef chaos choir
queue iron mortgage subtle thumb climb comb lamb doubt foreign sign height weight eight bread break steak great heart earth
early learn birthday months sixth twelfth year ear hear here there their water little bottle better butter city twenty
because of the a an and for from with what where who whose which why how hello thank thanks you your our hour
apple banana tomato potato coffee doctor hospital pizza hotel airport restaurant university school teacher student english
spanish can can't want went won't world walked worked played watched wanted needed called asked liked""".split()
APROX = {  # escritas por el Profe Leo en articulo-pronunciacion-ingles.html
    'comfortable': 'COMF-ter-bul', 'vegetable': 'VEJ-tuh-bul',
}
V = {'AA':'ɑ','AE':'æ','AO':'ɔ','AW':'aʊ','AY':'aɪ','EH':'ɛ','EY':'eɪ','IH':'ɪ','IY':'i','OW':'oʊ','OY':'ɔɪ','UH':'ʊ','UW':'u'}
C = {'B':'b','CH':'tʃ','D':'d','DH':'ð','F':'f','G':'ɡ','HH':'h','JH':'dʒ','K':'k','L':'l','M':'m','N':'n','NG':'ŋ','P':'p',
     'R':'r','S':'s','SH':'ʃ','T':'t','TH':'θ','V':'v','W':'w','Y':'j','Z':'z','ZH':'ʒ'}
ONSETS = set('b d f ɡ h dʒ k l m n p r s ʃ t tʃ θ ð v w j z ʒ'.split()) | set(map(tuple, [
  ['p','l'],['p','r'],['b','l'],['b','r'],['t','r'],['d','r'],['k','l'],['k','r'],['ɡ','l'],['ɡ','r'],['f','l'],['f','r'],['θ','r'],['ʃ','r'],
  ['s','p'],['s','t'],['s','k'],['s','m'],['s','n'],['s','l'],['s','w'],['t','w'],['k','w'],['d','w'],['ɡ','w'],['θ','w'],
  ['p','j'],['b','j'],['k','j'],['f','j'],['m','j'],['v','j'],['h','j'],['s','p','l'],['s','p','r'],['s','t','r'],['s','k','r'],['s','k','w']]))
def ipa(fon):
    seg = []  # (símbolo, es_vocal, acento)
    for f in fon:
        b, d = re.match(r'([A-Z]+)(\d?)', f).groups()
        if b == 'AH': seg.append(('ə' if d == '0' else 'ʌ', True, d))
        elif b == 'ER': seg.append(('ɚ' if d == '0' else 'ɝ', True, d))
        elif b in V: seg.append((V[b], True, d))
        else: seg.append((C[b], False, ''))
    out = [s for s, _, _ in seg]
    idx = next((i for i, (_, v, d) in enumerate(seg) if v and d == '1'), None)
    if idx is None or sum(1 for _, v, _ in seg if v) < 2: return ''.join(out)   # una sola sílaba: sin marca
    j = idx  # inicio de la sílaba fuerte: máximo ataque legal
    while j > 0 and not seg[j-1][1]:
        cand = tuple(s for s, _, _ in seg[j-1:idx])
        if (len(cand) == 1 and cand[0] in ONSETS) or cand in ONSETS: j -= 1
        else: break
    out.insert(j, 'ˈ')
    return ''.join(out)
def main():
    d = cmudict.dict()
    pal = list(DIFICILES)
    import subprocess   # las palabras de una sola pieza del vocabulario de la práctica (VOCAB_BANK de data.js)
    js_v = ("const vm=require('vm'),fs=require('fs');const c={console,document:{addEventListener(){},querySelector(){return null}}};c.window=c;"
            "vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[1],'utf8')+';this.__V=VOCAB_BANK;',c);const s=new Set();"
            "for(const lv in c.__V)for(const v of c.__V[lv])for(const it of v){const w=String(it.word||'').trim().toLowerCase();if(/^[a-z]+$/.test(w))s.add(w)}"
            "console.log([...s].join('\\n'))")
    pal += subprocess.check_output(['node', '-e', js_v, os.path.join(RAIZ, 'data.js')], text=True).split()
    res = {}
    for w in pal:
        if w in res or w not in d or not re.fullmatch(r"[a-z']+", w): continue
        e = {'i': '/' + ipa(d[w][0]) + '/'}
        if w in APROX: e['a'] = APROX[w]
        res[w] = e
    js = ('/* Generado por tools/tutor/generar_pronunciacion.py (CMU Pronouncing Dictionary, inglés de EE. UU.). No editar a mano. */\n'
          '(function(r){ r.RISO_PRONUNCIACION = ' + json.dumps(res, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '; })(typeof window !== "undefined" ? window : globalThis);\n')
    open(os.path.join(RAIZ, 'riso', 'tutor', 'pronunciacion.js'), 'w', encoding='utf-8').write(js)
    print('pronunciacion.js:', len(res), 'palabras,', len(js.encode()) // 1024, 'KB')
main()
