#!/usr/bin/env python3
"""Crea o regenera un artículo a partir de su fuente (tools/articulos/fuentes/<slug>.py) con la plantilla del sitio.

Uso (desde la raíz del proyecto):
  python3 tools/articulos/nuevo_articulo.py tools/articulos/fuentes/<slug>.py            # genera <slug>.html y lo valida
  python3 tools/articulos/nuevo_articulo.py tools/articulos/fuentes/<slug>.py --registrar # además: tarjeta en articulos.html,
                                                                                          # sitemap.xml, llms.txt e índice de Riso
Después: node tools/articulos/movil.js <slug>   (celular 320/360/375 y ejercicios)   y publicar (git) + Search Console.

La fuente define ARTICULO = dict(slug, title, desc, h1, crumb, badge, min, about, intro, cta_t, cta_p, cta_href, cta_dest,
rapida, cuerpo, quiz_t, quiz, resumen, cta2_t, cta2_p, faq, rel) y, para --registrar, tarjeta = dict(cat, kw, tag, texto).
fecha_visible=False quita «Actualizado el ...» de la página (la fecha sigue en los datos estructurados).
Reglas: no canibalizar (buscar antes en articulos.html y glosario/), sin rayas largas, negritas mínimas, respuesta rápida al inicio.
"""
import json, re, html, os, sys, importlib.util, datetime, subprocess
ROOT = os.getcwd()
TPL = open(os.path.join(ROOT, 'articulo-question-tags-ingles.html'), encoding='utf-8').read()
HOY = os.environ.get('LEO_FECHA') or datetime.date.today().isoformat()

def esc(s):
    return html.escape(s, quote=True)

def quiz(preguntas):
    out = ['<div class="toeic-mini" data-quiz="1" id="quiz-%s"><div class="toeic-mini-head"><span class="toeic-mini-badge">Práctica</span><span class="toeic-mini-progress">0 de %d respondidas</span></div>' % ('x', len(preguntas))]
    for n, (q, ops, ok, exp) in enumerate(preguntas, 1):
        out.append('<div class="toeic-mini-q"><p class="toeic-mini-question">%d. %s</p><div class="option-list toeic-mini-opts" data-correct="%d" data-explain="%s">%s</div><div class="toeic-mini-fb"></div></div>' % (
            n, q, ok, esc(exp), ''.join('<button class="option">%s</button>' % o for o in ops)))
    out.append('<div class="toeic-mini-result" hidden></div></div>')
    return ''.join(out)

def faq_html(faq):
    return '<h2>Preguntas frecuentes</h2><div class="article-faq">' + ''.join(
        '<details><summary>%s</summary><p>%s</p></details>' % (q, a) for q, a in faq) + '</div>'

def strip(s):
    return re.sub(r'<[^>]+>', '', s)

def construir(a):
    slug = a['slug']; url = 'https://inglesconleo.com/%s.html' % slug
    h = TPL
    # cabecera
    h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % esc(a['desc']), h, count=1)
    h = re.sub(r'<title>[^<]*</title>', '<title>%s</title>' % esc(a['title']), h, count=1)
    h = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % url, h, count=1)
    h = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % esc(a['title']), h, count=1)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % esc(a['desc']), h, count=1)
    h = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="%s">' % url, h, count=1)
    h = re.sub(r'<meta name="twitter:title" content="[^"]*">', '<meta name="twitter:title" content="%s">' % esc(a['title']), h, count=1)
    h = re.sub(r'<meta name="twitter:description" content="[^"]*">', '<meta name="twitter:description" content="%s">' % esc(a['desc']), h, count=1)
    graph = [
        {"@type": "Article", "headline": a['h1'], "description": a['desc'], "mainEntityOfPage": url,
         "image": "https://inglesconleo.com/logo.png", "inLanguage": "es",
         "author": {"@type": "Person", "name": "Leo", "url": "https://inglesconleo.com/sobre-leo.html"},
         "publisher": {"@type": "Organization", "name": "Inglés con Leo", "logo": {"@type": "ImageObject", "url": "https://inglesconleo.com/logo.png"}},
         "datePublished": HOY, "dateModified": HOY, "about": a['about']},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://inglesconleo.com/"},
            {"@type": "ListItem", "position": 2, "name": "Aprende inglés", "item": "https://inglesconleo.com/articulos.html"},
            {"@type": "ListItem", "position": 3, "name": a['crumb'], "item": url}]},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(r)}} for q, r in a['faq']]}]
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace('</', '<\\/')
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">%s</script>' % ld, h, count=1, flags=re.S)
    # cuerpo
    cta_top = ('<div class="ap-callout ap-course ap-practica"><!-- practica-articulo:auto -->'
               '<p class="ap-course-t">%s</p><p>%s</p>'
               '<a href="%s" class="btn btn-primary ap-course-btn" onclick="try{trackLeoEvent(\'articulo_practica_arriba\',{pagina:\'%s\',destino:\'%s\'})}catch(e){}">Practicar gratis</a></div>'
               % (a['cta_t'], a['cta_p'], a['cta_href'], slug.replace('articulo-', ''), a['cta_dest']))
    rapida = '<div class="article-toc"><div class="article-toc-title">Respuesta rápida</div>%s</div>' % a['rapida']
    cta_fin = ('<div class="article-cta"><h3>%s</h3><p style="color:var(--ink-soft)">%s</p>'
               '<a href="%s" class="btn btn-primary" style="width:fit-content" onclick="try{trackLeoEvent(\'articulo_practica_abajo\',{pagina:\'%s\',destino:\'%s\'})}catch(e){}">Practicar inglés gratis</a></div>'
               % (a['cta2_t'], a['cta2_p'], a['cta_href'], slug.replace('articulo-', ''), a['cta_dest']))
    relacionados = '<h2>Sigue aprendiendo</h2><ul>%s</ul>' % ''.join('<li><a href="%s" class="inline-link">%s</a></li>' % (u, t) for u, t in a['rel'])
    body = ('<main><article class="article-body" style="padding-top:36px"><span class="badge badge-free">%s</span><h1>%s</h1>'
            '<div class="article-meta">Inglés con <a href="sobre-leo.html" class="inline-link">Leo</a> · %d min de lectura%s</div>'
            '%s%s%s%s<h2>%s</h2><p>Responde y lee la explicación de cada respuesta.</p>%s%s%s%s%s'
            '\n<section class="article-comments" id="article-comments"></section></article></main>') % (
        a['badge'], a['h1'], a['min'], ' · Actualizado el FECHA_ACT' if a.get('fecha_visible', True) else '', a['intro'], cta_top, rapida, a['cuerpo'], a['quiz_t'], quiz(a['quiz']),
        a['resumen'], cta_fin, faq_html(a['faq']), relacionados)
    i = h.index('<main>'); j = h.index('</main>') + len('</main>')
    h = h[:i] + body + h[j:]
    h = h.replace('id="quiz-x"', 'id="quiz-%s"' % slug.replace('articulo-', ''))
    return h



MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
def fecha_es(iso):
    d = datetime.date.fromisoformat(iso); return '%d de %s de %d' % (d.day, MESES[d.month - 1], d.year)

def validar(slug, h):
    errores = []
    if h.count('<h1') != 1: errores.append('debe haber un solo H1')
    t = re.search(r'<title>(.*?)</title>', h).group(1); d = re.search(r'name="description" content="([^"]*)"', h).group(1)
    if len(html.unescape(t)) > 75: errores.append('título largo (%d)' % len(t))
    if not 110 <= len(html.unescape(d)) <= 170: errores.append('descripción de %d caracteres (ideal 120-160)' % len(d))
    for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S): json.loads(m.replace('<\\/', '</'))
    for u in re.findall(r'(?:href|data-audio)="([^"#]+)"', h):
        if u.startswith(('http', 'mailto')): continue
        p = u.split('?')[0].lstrip('/')
        if not (os.path.exists(p) or os.path.exists(os.path.join(p, 'index.html'))): errores.append('enlace roto: ' + u)
    cuerpo = re.sub(r'<[^>]+>', ' ', h[h.index('<main>'):h.index('</main>')])
    for linea in cuerpo.split('<br>'):
        pass
    rayas = [m for m in re.findall(r'[^\n]{0,20}—[^\n]{0,20}', cuerpo) if not re.search(r'(^|\s)— ', m)]
    if rayas: errores.append('rayas largas fuera de diálogos: %d' % len(rayas))
    return errores

def registrar(A):
    slug = A['slug']; T = A.get('tarjeta')
    if not T: raise SystemExit('Para --registrar, la fuente necesita tarjeta = dict(cat, kw, tag, texto)')
    s = open('articulos.html', encoding='utf-8').read()
    if (slug + '.html"') not in s:
        card = '\n        <a href="%s.html" class="article-card" data-article-category="%s" data-search-keywords="%s"><span class="tag">%s</span><h3>%s</h3><p>%s</p><span class="read">Leer artículo →</span></a>' % (slug, T['cat'], T['kw'], T['tag'], A['h1'], T['texto'])
        i = s.index('<a href="', s.index('class="article-card"') - 200); s = s[:i] + card.lstrip('\n') + '\n        ' + s[i:]
        open('articulos.html', 'w', encoding='utf-8').write(s)
    m = open('sitemap.xml', encoding='utf-8').read()
    if slug + '.html<' not in m:
        k = m.index('<url>'); m = m[:k] + '<url><loc>https://inglesconleo.com/%s.html</loc><lastmod>%s</lastmod></url>\n  ' % (slug, HOY) + m[k:]
        open('sitemap.xml', 'w', encoding='utf-8').write(m)
    l = open('llms.txt', encoding='utf-8').read()
    if slug + '.html' not in l:
        anc = '- [Phrasal verbs](https://inglesconleo.com/articulo-phrasal-verbs.html)\n'
        l = l.replace(anc, anc + '- [%s](https://inglesconleo.com/%s.html)\n' % (A['h1'], slug), 1) if anc in l else l + '\n- [%s](https://inglesconleo.com/%s.html)\n' % (A['h1'], slug)
        open('llms.txt', 'w', encoding='utf-8').write(l)
    subprocess.run(['node', 'tools/tutor/generar_indice_sitio.js'], check=True)

if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    fuente = sys.argv[1]
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    os.environ.setdefault('LEO_RAIZ', ROOT)
    spec = importlib.util.spec_from_file_location('fuente', fuente); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    A = mod.ARTICULO
    h = construir(A).replace('FECHA_ACT', fecha_es(HOY))
    destino = A['slug'] + '.html'
    open(destino, 'w', encoding='utf-8').write(h)
    errores = validar(A['slug'], h)
    print(destino, len(h), 'bytes')
    for e in errores: print('  REVISAR:', e)
    if '--registrar' in sys.argv: registrar(A); print('  registrado en articulos.html, sitemap.xml, llms.txt e índice de Riso')
    sys.exit(1 if errores else 0)
