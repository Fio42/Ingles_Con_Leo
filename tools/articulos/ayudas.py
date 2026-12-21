# Ayudas para escribir fuentes de artículos (tools/articulos/fuentes/<slug>.py). Sin rayas largas en texto visible; negritas mínimas.

def ex(en, es):
    return '<div class="article-example"><div class="en">%s</div><div class="es">%s</div></div>' % (en, es)

def tabla(cab, filas):
    th = ''.join('<th>%s</th>' % c for c in cab)
    tr = ''.join('<tr>%s</tr>' % ''.join('<td>%s</td>' % c for c in f) for f in filas)
    return '<div class="article-table-wrap"><table class="article-table"><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>' % (th, tr)

def mal_bien(mal, bien):
    return '<div class="article-wrong">❌ %s</div><div class="article-right">✅ %s</div>' % (mal, bien)

def g(slug, txt):
    return '<a href="glosario/%s/" class="inline-link">%s</a>' % (slug, txt)

def a(href, txt):
    return '<a href="%s" class="inline-link">%s</a>' % (href, txt)

def resumen(items):
    return '<h2>Resumen</h2><ul>%s</ul>' % ''.join('<li>%s</li>' % i for i in items)

