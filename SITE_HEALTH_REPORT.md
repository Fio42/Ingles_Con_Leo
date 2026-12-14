# SITE HEALTH — 2026-12-14

🔴 Críticos: 1
🟠 Importantes: 2
🟡 Mejoras: 1
🟢 Páginas sin problemas: 90 de 92

## Las 3 cosas que más conviene revisar

🔴 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance sigue bajo: 71 hoy y 69 en la corrida anterior (lo normal era ~82).
Impacto: Dos corridas seguidas por debajo de lo normal: ya no parece ruido, puede ser una regresión real (algo que se agregó o cambió empeoró la página).
Acción: Revisar qué cambió en esta página desde hace dos días y el detalle de rendimiento del reporte (elemento LCP y recursos lentos).

🟠 https://inglesconleo.com/miembros.html
Lighthouse Performance = 71/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🔴 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance sigue bajo: 71 hoy y 69 en la corrida anterior (lo normal era ~82).
Impacto: Dos corridas seguidas por debajo de lo normal: ya no parece ruido, puede ser una regresión real (algo que se agregó o cambió empeoró la página).
Acción: Revisar qué cambió en esta página desde hace dos días y el detalle de rendimiento del reporte (elemento LCP y recursos lentos).

🟠 https://inglesconleo.com/miembros.html
Lighthouse Performance = 71/100.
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
| Home | 91/100 | 100/100 | 100/100 | 100/100 | 1514ms | 0.014 | 350ms |
| Práctica (gratis) | 84/100 | 100/100 | 99/100 | 100/100 | 2097ms | 0.000 | 524ms |
| Artículos (índice) | 89/100 | 100/100 | 96/100 | 100/100 | 1352ms | 0.000 | 435ms |
| Artículo: verbo to be | 82/100 | 100/100 | 100/100 | 95/100 | 1202ms | 0.001 | 758ms |
| Artículo: presente simple | 88/100 | 100/100 | 100/100 | 100/100 | 1141ms | 0.015 | 469ms |
| Artículo: cómo aprender desde cero | 86/100 | 100/100 | 100/100 | 100/100 | 1139ms | 0.006 | 553ms |
| Miembros (landing de pago) | 71/100 | 100/100 | 100/100 | 77/100 | 1549ms | 0.173 | 936ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1514ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 67ms, elementRenderDelay 218ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/inicio.css (nullms)
  - Peticiones más lentas: connect.facebook.net/signals/config/2182739922655837 198ms (tercero); connect.facebook.net/en_US/fbevents.js 186ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 153ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2449, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (91) ya se había visto.
- practica: LCP 2097ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 131ms, elementRenderDelay 212ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v5-ui.css (nullms)
  - Peticiones más lentas: inglesconleo.com/assets/libro/libro-ejemplo-error.webp 352ms; connect.facebook.net/en_US/fbevents.js 165ms (tercero); inglesconleo.com/v2/v3-sound.js 154ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2480, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (84) ya se había visto.
- articulos: LCP 1352ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 65ms, elementRenderDelay 146ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (334ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 188ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 151ms (tercero); www.googletagmanager.com/gtag/js 96ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2399, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 93); este valor (89) ya se había visto.
- articulo-verbo-to-be: LCP 1202ms en `body > main > article.article-body > p` (timeToFirstByte 123ms, elementRenderDelay 202ms)
  - Bloquean el render: inglesconleo.com/video-guia.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 345ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 211ms (tercero); googleads.g.doubleclick.net/pagead/id 194ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2463, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (82) ya se había visto.
- articulo-presente-simple: LCP 1141ms en `body > main > article.article-body > p` (timeToFirstByte 165ms, elementRenderDelay 137ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 251ms (tercero); connect.facebook.net/en_US/fbevents.js 183ms (tercero); inglesconleo.com/articulo-presente-simple.html 159ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2479, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (88) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1139ms en `body > main > article.article-body > p` (timeToFirstByte 64ms, elementRenderDelay 156ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (335ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 304ms (tercero); connect.facebook.net/en_US/fbevents.js 165ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 151ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2481, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (86) ya se había visto.
- miembros: LCP 1549ms en `main > div#gate > div > h1` (timeToFirstByte 123ms, elementRenderDelay 171ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: accounts.google.com/gsi/button 238ms (tercero); accounts.google.com/gsi/client 205ms (tercero); connect.facebook.net/en_US/fbevents.js 161ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2472, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 81.5); este valor (71) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
