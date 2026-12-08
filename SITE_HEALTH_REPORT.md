# SITE HEALTH — 2026-12-08

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 4
🟢 Páginas sin problemas: 86 de 91

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 96 a 84 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 89); este valor (84) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/articulo-verbo-to-be.html 🆕 NUEVO
Lighthouse Performance bajó de 92 a 80 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (80) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/articulo-como-aprender-ingles-desde-cero.html 🆕 NUEVO
Lighthouse Performance bajó de 96 a 84 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (84) ya se había visto.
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
| Home | 91/100 | 100/100 | 97/100 | 100/100 | 1348ms | 0.000 | 376ms |
| Práctica (gratis) | 84/100 | 100/100 | 91/100 | 100/100 | 2387ms | 0.000 | 447ms |
| Artículos (índice) | 88/100 | 100/100 | 92/100 | 100/100 | 1400ms | 0.003 | 455ms |
| Artículo: verbo to be | 80/100 | 100/100 | 97/100 | 95/100 | 2021ms | 0.004 | 695ms |
| Artículo: presente simple | 88/100 | 100/100 | 97/100 | 100/100 | 1093ms | 0.022 | 473ms |
| Artículo: cómo aprender desde cero | 84/100 | 100/100 | 97/100 | 100/100 | 2114ms | 0.002 | 502ms |
| Miembros (landing de pago) | 77/100 | 100/100 | 97/100 | 77/100 | 1286ms | 0.108 | 818ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1348ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 168ms, elementRenderDelay 310ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: inglesconleo.com/leo-pointing.png 294ms; xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 221ms (tercero); connect.facebook.net/en_US/fbevents.js 173ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2643, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (91) ya se había visto.
- practica: LCP 2387ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 258ms, elementRenderDelay 395ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (158ms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/style.css (474ms)
  - Peticiones más lentas: inglesconleo.com/icon-192.png 378ms; inglesconleo.com/riso/img/riso-neutro.webp 376ms; inglesconleo.com/academia-lanzamiento.js 304ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2609, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 89); este valor (84) ya se había visto.
- articulos: LCP 1400ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 13ms, elementRenderDelay 118ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (150ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 184ms (tercero); connect.facebook.net/en_US/fbevents.js 114ms (tercero); www.googletagmanager.com/gtag/js 96ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2579, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 65 y 98 (mediana 93); este valor (88) ya se había visto.
- articulo-verbo-to-be: LCP 2021ms en `body > main > article.article-body > p` (timeToFirstByte 129ms, elementRenderDelay 270ms)
  - Bloquean el render: inglesconleo.com/style.css (475ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 326ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 242ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 203ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2525, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (80) ya se había visto.
- articulo-presente-simple: LCP 1093ms en `body > main > article.article-body > p` (timeToFirstByte 121ms, elementRenderDelay 126ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 239ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 203ms (tercero); inglesconleo.com/articulo-presente-simple.html 120ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2639, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (88) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 2114ms en `body > main > article.article-body > p` (timeToFirstByte 124ms, elementRenderDelay 115ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (316ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 329ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 196ms (tercero); inglesconleo.com/articulo-como-aprender-ingles-desde-cero.html 124ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2635, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (84) ya se había visto.
- miembros: LCP 1286ms en `main > div#gate > div > h1` (timeToFirstByte 114ms, elementRenderDelay 227ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/style.css (301ms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: accounts.google.com/gsi/button 295ms (tercero); inglesconleo.com/data.js 227ms; m.stripe.com/6 223ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2603, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81.5); este valor (77) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 91 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
