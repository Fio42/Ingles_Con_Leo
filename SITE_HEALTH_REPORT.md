# SITE HEALTH — 2026-12-08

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
| Home | 94/100 | 100/100 | 97/100 | 100/100 | 1270ms | 0.011 | 291ms |
| Práctica (gratis) | 84/100 | 100/100 | 91/100 | 100/100 | 2767ms | 0.002 | 325ms |
| Artículos (índice) | 95/100 | 100/100 | 92/100 | 100/100 | 1241ms | 0.003 | 243ms |
| Artículo: verbo to be | 88/100 | 100/100 | 97/100 | 95/100 | 1082ms | 0.004 | 480ms |
| Artículo: presente simple | 95/100 | 100/100 | 97/100 | 100/100 | 1120ms | 0.022 | 265ms |
| Artículo: cómo aprender desde cero | 93/100 | 100/100 | 97/100 | 100/100 | 1927ms | 0.002 | 272ms |
| Miembros (landing de pago) | 83/100 | 100/100 | 97/100 | 77/100 | 1255ms | 0.109 | 514ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1270ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 107ms, elementRenderDelay 225ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: connect.facebook.net/signals/config/2182739922655837 174ms (tercero); inglesconleo.com/app.js 133ms; inglesconleo.com/mini-lecciones.js 133ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2828, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (94) ya se había visto.
- practica: LCP 2767ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 27ms, elementRenderDelay 180ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 115ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 80ms (tercero); www.facebook.com/tr/ 64ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3059, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (84) ya se había visto.
- articulos: LCP 1241ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 30ms, elementRenderDelay 119ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (311ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 108ms (tercero); img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 86ms (tercero); www.facebook.com/tr/ 65ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2968, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 87 y 98 (mediana 93); este valor (95) ya se había visto.
- articulo-verbo-to-be: LCP 1082ms en `body > main > article.article-body > p` (timeToFirstByte 27ms, elementRenderDelay 155ms)
  - Bloquean el render: inglesconleo.com/style.css (311ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 340ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 120ms (tercero); www.facebook.com/tr/ 103ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2923, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (88) ya se había visto.
- articulo-presente-simple: LCP 1120ms en `body > main > article.article-body > p` (timeToFirstByte 54ms, elementRenderDelay 122ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (317ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 309ms (tercero); www.googletagmanager.com/gtag/js 110ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 59ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2961, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 91.5); este valor (95) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1927ms en `body > main > article.article-body > p` (timeToFirstByte 53ms, elementRenderDelay 151ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (467ms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 337ms (tercero); www.googletagmanager.com/gtag/js 98ms (tercero); inglesconleo.com/app.js 95ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3064, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 90.5); este valor (93) ya se había visto.
- miembros: LCP 1255ms en `main > div#gate > div > h1` (timeToFirstByte 80ms, elementRenderDelay 165ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/style.css (317ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: inglesconleo.com/data.js 440ms; inglesconleo.com/v2/fonts/nunito-latin-900-normal.woff2 360ms; m.stripe.com/6 261ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2984, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81); este valor (83) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
