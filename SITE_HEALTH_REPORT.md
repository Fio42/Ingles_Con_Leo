# SITE HEALTH — 2026-12-28

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 4
🟢 Páginas sin problemas: 98 de 102

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 74/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 74/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 96 a 85 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (85) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/articulo-presente-simple.html 🆕 NUEVO
Lighthouse Performance bajó de 95 a 84 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92.5); este valor (84) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance bajó de 86 a 74 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (74) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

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
| Home | 91/100 | 100/100 | 100/100 | 100/100 | 1372ms | 0.013 | 358ms |
| Práctica (gratis) | 85/100 | 100/100 | 99/100 | 100/100 | 1370ms | 0.000 | 572ms |
| Artículos (índice) | 83/100 | 100/100 | 96/100 | 100/100 | 2368ms | 0.000 | 454ms |
| Artículo: verbo to be | 83/100 | 100/100 | 100/100 | 95/100 | 1574ms | 0.001 | 629ms |
| Artículo: presente simple | 84/100 | 100/100 | 100/100 | 100/100 | 2349ms | 0.015 | 449ms |
| Artículo: cómo aprender desde cero | 89/100 | 100/100 | 100/100 | 100/100 | 1063ms | 0.000 | 458ms |
| Miembros (landing de pago) | 74/100 | 100/100 | 100/100 | 77/100 | 1365ms | 0.173 | 752ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1372ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 19ms, elementRenderDelay 177ms)
  - Bloquean el render: inglesconleo.com/style.css (303ms); inglesconleo.com/error-monitor.js (152ms); inglesconleo.com/inicio.css (nullms)
  - Peticiones más lentas: inglesconleo.com/v2/fonts/baloo-2-latin-800-normal.woff2 132ms; www.googletagmanager.com/gtag/js 93ms (tercero); inglesconleo.com/chatbot.css 91ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2430, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (91) ya se había visto.
- practica: LCP 1370ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 30ms, elementRenderDelay 157ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/v2/v2-botones.css (nullms); inglesconleo.com/style.css (303ms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 103ms (tercero); fonts.googleapis.com/css2 55ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 49ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2473, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (85) ya se había visto.
- articulos: LCP 2368ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 19ms, elementRenderDelay 245ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (303ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: inglesconleo.com/meta-pixel.js 107ms; inglesconleo.com/video-tema.js 102ms; www.googletagmanager.com/gtag/js 85ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2465, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (83) ya se había visto.
- articulo-verbo-to-be: LCP 1574ms en `body > main > article.article-body > p` (timeToFirstByte 25ms, elementRenderDelay 189ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (607ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 318ms (tercero); connect.facebook.net/signals/config/2182739922655837 217ms (tercero); connect.facebook.net/en_US/fbevents.js 208ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2439, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (83) ya se había visto.
- articulo-presente-simple: LCP 2349ms en `body > main > article.article-body > p` (timeToFirstByte 101ms, elementRenderDelay 140ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (303ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 550ms (tercero); connect.facebook.net/en_US/fbevents.js 133ms (tercero); inglesconleo.com/articulo-presente-simple.html 100ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2348, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92.5); este valor (84) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1063ms en `body > main > article.article-body > p` (timeToFirstByte 17ms, elementRenderDelay 126ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (303ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 301ms (tercero); www.googletagmanager.com/gtag/js 94ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 51ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2447, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (89) ya se había visto.
- miembros: LCP 1365ms en `main > div#gate > div > h1` (timeToFirstByte 109ms, elementRenderDelay 222ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (151ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (303ms)
  - Peticiones más lentas: m.stripe.com/6 248ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 169ms (tercero); js.stripe.com/v3/ 152ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (2)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2443, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (74) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
