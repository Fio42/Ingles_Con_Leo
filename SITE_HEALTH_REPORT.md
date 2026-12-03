# SITE HEALTH — 2026-12-03

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 81 de 83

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
| Home | 95/100 | 100/100 | 97/100 | 100/100 | 1235ms | 0.010 | 241ms |
| Práctica (gratis) | 92/100 | 100/100 | 91/100 | 100/100 | 1422ms | 0.002 | 333ms |
| Artículos (índice) | 93/100 | 100/100 | 92/100 | 100/100 | 1231ms | 0.003 | 318ms |
| Artículo: verbo to be | 86/100 | 100/100 | 97/100 | 95/100 | 1383ms | 0.004 | 546ms |
| Artículo: presente simple | 95/100 | 100/100 | 97/100 | 100/100 | 1082ms | 0.022 | 267ms |
| Artículo: cómo aprender desde cero | 95/100 | 100/100 | 97/100 | 100/100 | 1079ms | 0.002 | 258ms |
| Miembros (landing de pago) | 80/100 | 100/100 | 97/100 | 77/100 | 1243ms | 0.175 | 463ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1235ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 26ms, elementRenderDelay 151ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (155ms); inglesconleo.com/style.css (310ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 95ms (tercero); connect.facebook.net/en_US/fbevents.js 57ms (tercero); inglesconleo.com/video/promo-ingles-con-leo-2-poster.webp 48ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3069, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 89); este valor (95) ya se había visto.
- practica: LCP 1422ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 107ms, elementRenderDelay 174ms)
  - Bloquean el render: inglesconleo.com/style.css (311ms); inglesconleo.com/v2/v2-lecciones.css (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: inglesconleo.com/riso/img/riso-neutro.webp 109ms; inglesconleo.com/practica.html 106ms; www.googletagmanager.com/gtag/js 90ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3075, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 60 y 98 (mediana 88); este valor (92) ya se había visto.
- articulos: LCP 1231ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 25ms, elementRenderDelay 143ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 92ms (tercero); connect.facebook.net/en_US/fbevents.js 68ms (tercero); img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 45ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2894, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 65 y 98 (mediana 92); este valor (93) ya se había visto.
- articulo-verbo-to-be: LCP 1383ms en `body > main > article.article-body > p` (timeToFirstByte 111ms, elementRenderDelay 171ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/video-guia.css (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: googleads.g.doubleclick.net/pagead/id 362ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 361ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 163ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3111, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (86) ya se había visto.
- articulo-presente-simple: LCP 1082ms en `body > main > article.article-body > p` (timeToFirstByte 90ms, elementRenderDelay 134ms)
  - Bloquean el render: inglesconleo.com/style.css (312ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 344ms (tercero); www.googletagmanager.com/gtag/js 95ms (tercero); inglesconleo.com/articulo-presente-simple.html 89ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3091, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 82 y 98 (mediana 90.5); este valor (95) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1079ms en `body > main > article.article-body > p` (timeToFirstByte 26ms, elementRenderDelay 86ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 344ms (tercero); www.googletagmanager.com/gtag/js 93ms (tercero); connect.facebook.net/en_US/fbevents.js 56ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3020, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89.5); este valor (95) ya se había visto.
- miembros: LCP 1243ms en `main > div#gate > div > h1` (timeToFirstByte 91ms, elementRenderDelay 154ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 246ms (tercero); accounts.google.com/gsi/client 163ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 147ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2893, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 81.5); este valor (80) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 83 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
