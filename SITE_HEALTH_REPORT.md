# SITE HEALTH — 2026-12-23

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 96 de 98

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/app.html
No se encontró ningún enlace interno hacia esta página durante el rastreo.
Impacto: Si nada del sitio la enlaza, ni Google ni las personas la encuentran fácil (dependen 100% del sitemap).
Acción: Enlazarla desde alguna página relacionada (por ejemplo articulos.html u otro artículo).

</details>

<details>
<summary>ℹ️ Contexto / notas del propio auditor</summary>

ℹ️ https://inglesconleo.com
Best Practices se calculó sin la cookie de terceros del Meta Pixel (6 página(s)).
Impacto: Lighthouse penaliza la cookie "fr" de facebook.com aunque no se puede quitar sin desactivar el pixel de anuncios; se ignora para no marcar críticos falsos.
Acción: Nada que hacer, salvo que algún día se quite el pixel.

</details>

## Lighthouse (páginas clave)

| Página | Performance | SEO | Accesibilidad | Best Practices | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 93/100 | 100/100 | 100/100 | 100/100 | 1482ms | 0.014 | 295ms |
| Práctica (gratis) | 88/100 | 100/100 | 99/100 | 100/100 | 1430ms | 0.000 | 473ms |
| Artículos (índice) | 91/100 | 100/100 | 96/100 | 100/100 | 1357ms | 0.000 | 364ms |
| Artículo: verbo to be | 84/100 | 100/100 | 100/100 | 95/100 | 1310ms | 0.001 | 636ms |
| Artículo: presente simple | 91/100 | 100/100 | 100/100 | 100/100 | 1104ms | 0.009 | 368ms |
| Artículo: cómo aprender desde cero | 90/100 | 100/100 | 100/100 | 100/100 | 1147ms | 0.000 | 420ms |
| Miembros (landing de pago) | 80/100 | 100/100 | 100/100 | 77/100 | 1462ms | 0.103 | 675ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1482ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 46ms, elementRenderDelay 167ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/inicio.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 141ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 129ms (tercero); www.google-analytics.com/g/collect 71ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2105, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92); este valor (93) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1430ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 43ms, elementRenderDelay 162ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 161ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 111ms (tercero); fonts.googleapis.com/css2 81ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2583, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (88) ya se había visto.
- articulos: LCP 1357ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 190ms, elementRenderDelay 136ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (328ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 266ms (tercero); img.youtube.com/vi/qYfRn_KUcyE/hqdefault.jpg 256ms (tercero); img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 233ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2594, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (91) ya se había visto.
- articulo-verbo-to-be: LCP 1310ms en `body > main > article.article-body > p` (timeToFirstByte 43ms, elementRenderDelay 146ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (161ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 207ms (tercero); www.googletagmanager.com/gtag/js 167ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 149ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2552, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (84) ya se había visto.
- articulo-presente-simple: LCP 1104ms en `body > main > article.article-body > p` (timeToFirstByte 43ms, elementRenderDelay 127ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 241ms (tercero); www.googletagmanager.com/gtag/js 159ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 117ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2564, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92.5); este valor (91) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1147ms en `body > main > article.article-body > p` (timeToFirstByte 53ms, elementRenderDelay 114ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (327ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 150ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 119ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 101ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2549, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (90) ya se había visto.
- miembros: LCP 1462ms en `main > div#gate > div > h1` (timeToFirstByte 150ms, elementRenderDelay 196ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (164ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: inglesconleo.com/academia-cursos.js 258ms; iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 243ms (tercero); m.stripe.com/6 206ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2413, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (80) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 98 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
