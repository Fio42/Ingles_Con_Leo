# SITE HEALTH — 2026-12-16

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 90 de 92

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
| Home | 98/100 | 100/100 | 100/100 | 100/100 | 1235ms | 0.013 | 168ms |
| Práctica (gratis) | 95/100 | 100/100 | 99/100 | 100/100 | 1417ms | 0.000 | 238ms |
| Artículos (índice) | 91/100 | 100/100 | 96/100 | 100/100 | 2357ms | 0.000 | 210ms |
| Artículo: verbo to be | 90/100 | 100/100 | 100/100 | 95/100 | 2060ms | 0.007 | 293ms |
| Artículo: presente simple | 97/100 | 100/100 | 100/100 | 100/100 | 1087ms | 0.009 | 187ms |
| Artículo: cómo aprender desde cero | 97/100 | 100/100 | 100/100 | 100/100 | 1083ms | 0.000 | 194ms |
| Miembros (landing de pago) | 82/100 | 100/100 | 100/100 | 77/100 | 2074ms | 0.173 | 333ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1235ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 32ms, elementRenderDelay 175ms)
  - Bloquean el render: inglesconleo.com/style.css (309ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 192ms (tercero); www.googletagmanager.com/gtag/js 57ms (tercero); inglesconleo.com/v2/fonts/nunito-latin-800-normal.woff2 49ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3516, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (98) ya se había visto.
- practica: LCP 1417ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 116ms, elementRenderDelay 201ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/v2/v2-lecciones.css (nullms); inglesconleo.com/v2/v3-ui.css (155ms)
  - Peticiones más lentas: inglesconleo.com/v2/v2-kit.js 205ms; inglesconleo.com/video-tema.js 205ms; xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 188ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3458, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (95) ya se había visto.
- articulos: LCP 2357ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 28ms, elementRenderDelay 165ms)
  - Bloquean el render: inglesconleo.com/style.css (309ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 203ms (tercero); inglesconleo.com/favicon.ico 197ms; www.googletagmanager.com/gtag/js 62ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3444, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 93); este valor (91) ya se había visto.
- articulo-verbo-to-be: LCP 2060ms en `body > main > article.article-body > p` (timeToFirstByte 51ms, elementRenderDelay 176ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (469ms); inglesconleo.com/error-monitor.js (156ms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 192ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 115ms (tercero); inglesconleo.com/academia-lanzamiento.js 95ms
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3509, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (90) ya se había visto.
- articulo-presente-simple: LCP 1087ms en `body > main > article.article-body > p` (timeToFirstByte 130ms, elementRenderDelay 107ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (313ms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 200ms (tercero); inglesconleo.com/articulo-presente-simple.html 129ms; iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 99ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3523, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (97) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1083ms en `body > main > article.article-body > p` (timeToFirstByte 36ms, elementRenderDelay 107ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 190ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 136ms (tercero); www.googletagmanager.com/gtag/js 86ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3489, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (97) ya se había visto.
- miembros: LCP 2074ms en `main > div#gate > div > h1` (timeToFirstByte 31ms, elementRenderDelay 154ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 188ms (tercero); accounts.google.com/gsi/button 165ms (tercero); accounts.google.com/gsi/client 143ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3514, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 81.5); este valor (82) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
