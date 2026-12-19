import json,re,statistics as st
from wordfreq import zipf_frequency

B=json.load(open('banks.json'))
L=['principiante','facil','medio','avanzado']
def items(bank,lvl):
    out=[]
    for var in B[bank][lvl]:
        if bank=='GRAMMAR_BANK':
            for grp in var:
                for it in grp['items']: out.append((it,grp.get('topic')))
        else:
            for it in var: out.append((it,None))
    return out
def en_text(bank,it):
    if bank=='GRAMMAR_BANK':
        p=it.get('prompt') or ''
        if it.get('type')=='choice' and it.get('options'): t=it['options'][it.get('correct',0)]
        else: t=p
        if '___' in t and it.get('options'): t=t.replace('___', it['options'][it.get('correct',0)])
        if it.get('type')=='error': t=it.get('sentence') or p
        return t if re.search('[a-zA-Z]{3}',t) else ' '.join(e['en'] for e in it.get('examples',[]))
    if bank=='VOCAB_BANK': return ' '.join(e['en'] for e in it.get('examples',[]))
    if bank=='LISTENING_BANK': return it.get('transcript','')
    if bank=='READING_BANK': return it.get('passage','')
    if bank=='SPEAKING_BANK': return it.get('sentence','')
    if bank=='WRITING_BANK': return (it.get('example') or {}).get('en','')
def has_es(bank,it):
    if bank=='WRITING_BANK': return bool((it.get('example') or {}).get('es'))
    if bank=='VOCAB_BANK': return bool(it.get('translation')) and all(e.get('es') for e in it.get('examples',[]))
    return bool(it.get('translation'))
def metr(t):
    w=re.findall(r"[A-Za-z']+",t)
    if not w: return None
    rare=[x for x in w if zipf_frequency(x.lower().strip("'"),'en')<4.0]
    sents=max(1,len(re.findall(r'[.!?]',t)))
    return dict(words=len(w), wps=len(w)/sents, rare=len(rare)/len(w), rarew=rare, zipf=st.mean(zipf_frequency(x.lower(),'en') for x in w))
rows=[]
for bank in ['GRAMMAR_BANK','VOCAB_BANK','LISTENING_BANK','READING_BANK','SPEAKING_BANK','WRITING_BANK']:
    for l in L:
        for it,topic in items(bank,l):
            t=en_text(bank,it); m=metr(t)
            if not m: continue
            rows.append(dict(bank=bank[:-5].lower(),lvl=l,id=it.get('id'),topic=topic,text=t,es=has_es(bank,it),**m))
json.dump(rows,open('rows.json','w'),ensure_ascii=False)
print(len(rows))
print('banco nivel n  palabras/frase  %raras  zipfMedio  %con_es')
for bank in ['grammar','vocab','listening','reading','speaking','writing']:
    for l in L:
        r=[x for x in rows if x['bank']==bank and x['lvl']==l]
        if not r: continue
        print(f"{bank:9} {l:12} {len(r):4} {st.median(x['wps'] for x in r):5.1f} {100*st.mean(x['rare'] for x in r):6.1f} {st.mean(x['zipf'] for x in r):5.2f} {100*sum(x['es'] for x in r)/len(r):5.0f}")
