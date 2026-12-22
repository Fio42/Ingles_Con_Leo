# SITE HEALTH — 2026-12-22

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 1
🟢 Páginas sin problemas: 95 de 97

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html
Lighthouse Performance = 79/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html
Lighthouse Performance = 79/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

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
| Home | 93/100 | 100/100 | 100/100 | 100/100 | 1304ms | 0.008 | 319ms |
| Práctica (gratis) | 88/100 | 100/100 | 99/100 | 100/100 | 1448ms | 0.000 | 479ms |
| Artículos (índice) | 92/100 | 100/100 | 96/100 | 100/100 | 1283ms | 0.000 | 348ms |
| Artículo: verbo to be | 84/100 | 100/100 | 100/100 | 95/100 | 2013ms | 0.000 | 539ms |
| Artículo: presente simple | 87/100 | 100/100 | 100/100 | 100/100 | 2378ms | 0.015 | 357ms |
| Artículo: cómo aprender desde cero | 89/100 | 100/100 | 100/100 | 100/100 | 2300ms | 0.006 | 317ms |
| Miembros (landing de pago) | 79/100 | 100/100 | 100/100 | 77/100 | 1449ms | 0.173 | 501ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1304ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 66ms, elementRenderDelay 167ms)
  - Bloquean el render: inglesconleo.com/style.css (334ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/inicio.css (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 128ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 99ms (tercero); connect.facebook.net/en_US/fbevents.js 92ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2846, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (93) ya se había visto.
- practica: LCP 1448ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 48ms, elementRenderDelay 185ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/v2/v2-init.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 121ms (tercero); fonts.googleapis.com/css2 111ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 111ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2848, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (88) ya se había visto.
- articulos: LCP 1283ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 123ms, elementRenderDelay 137ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: img.youtube.com/vi/IyPbbyuz1ho/hqdefault.jpg 165ms (tercero); img.youtube.com/vi/gf9T2K-zWcQ/hqdefault.jpg 153ms (tercero); img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 150ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2835, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (92) ya se había visto.
- articulo-verbo-to-be: LCP 2013ms en `body > main > article.article-body > p` (timeToFirstByte 181ms, elementRenderDelay 271ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/video-guia.css (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 384ms (tercero); inglesconleo.com/articulo-verbo-to-be.html 180ms; www.youtube.com/embed/HBq0uVtB4VA 174ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2825, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (84) ya se había visto.
- articulo-presente-simple: LCP 2378ms en `body > main > article.article-body > p` (timeToFirstByte 49ms, elementRenderDelay 144ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 338ms (tercero); fonts.googleapis.com/css2 112ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 112ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2761, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92.5); este valor (87) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 2300ms en `body > main > article.article-body > p` (timeToFirstByte 117ms, elementRenderDelay 122ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 167ms (tercero); inglesconleo.com/chatbot.css 147ms; xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 119ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2804, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (89) ya se había visto.
- miembros: LCP 1449ms en `main > div#gate > div > h1` (timeToFirstByte 100ms, elementRenderDelay 184ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (162ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.google-analytics.com/g/collect 485ms (tercero); m.stripe.com/6 202ms (tercero); accounts.google.com/gsi/button 193ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2772, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (79) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 97 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
