# SITE HEALTH — 2026-12-29

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 100 de 102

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
| Home | 96/100 | 100/100 | 100/100 | 100/100 | 1241ms | 0.008 | 236ms |
| Práctica (gratis) | 92/100 | 100/100 | 99/100 | 100/100 | 2118ms | 0.000 | 263ms |
| Artículos (índice) | 96/100 | 100/100 | 96/100 | 100/100 | 1241ms | 0.006 | 230ms |
| Artículo: verbo to be | 86/100 | 100/100 | 100/100 | 95/100 | 2063ms | 0.001 | 443ms |
| Artículo: presente simple | 95/100 | 100/100 | 100/100 | 100/100 | 1081ms | 0.026 | 258ms |
| Artículo: cómo aprender desde cero | 95/100 | 100/100 | 100/100 | 100/100 | 1081ms | 0.000 | 249ms |
| Miembros (landing de pago) | 82/100 | 100/100 | 100/100 | 77/100 | 1449ms | 0.173 | 397ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1241ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 26ms, elementRenderDelay 153ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/style.css (312ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 92ms (tercero); fonts.googleapis.com/css2 49ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 42ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2887, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (96) ya se había visto.
- practica: LCP 2118ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 30ms, elementRenderDelay 210ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (467ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: inglesconleo.com/app.js 193ms; inglesconleo.com/chatbot.js 146ms; inglesconleo.com/site.webmanifest 113ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3024, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (92) ya se había visto.
- articulos: LCP 1241ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 57ms, elementRenderDelay 155ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (312ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 112ms (tercero); www.googletagmanager.com/gtag/js 102ms (tercero); img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 92ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3042, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 83 y 98 (mediana 92.5); este valor (96) ya se había visto.
- articulo-verbo-to-be: LCP 2063ms en `body > main > article.article-body > p` (timeToFirstByte 38ms, elementRenderDelay 235ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 343ms (tercero); www.googletagmanager.com/gtag/js 105ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 96ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2970, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 87.5); este valor (86) ya se había visto.
- articulo-presente-simple: LCP 1081ms en `body > main > article.article-body > p` (timeToFirstByte 28ms, elementRenderDelay 137ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (311ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 362ms (tercero); inglesconleo.com/chatbot.css 101ms; www.googletagmanager.com/gtag/js 96ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2936, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92.5); este valor (95) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1081ms en `body > main > article.article-body > p` (timeToFirstByte 99ms, elementRenderDelay 106ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (311ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 309ms (tercero); inglesconleo.com/articulo-como-aprender-ingles-desde-cero.html 98ms; www.googletagmanager.com/gtag/js 97ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3024, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (95) ya se había visto.
- miembros: LCP 1449ms en `main > div#gate > div > h1` (timeToFirstByte 26ms, elementRenderDelay 181ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 247ms (tercero); accounts.google.com/gsi/button 143ms (tercero); accounts.google.com/gsi/client 126ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2984, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (82) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
