# SITE HEALTH — 2026-12-18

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

## Lighthouse (páginas clave)

| Página | Performance | SEO | Accesibilidad | Best Practices | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 95/100 | 100/100 | 100/100 | 100/100 | 1458ms | 0.021 | 248ms |
| Práctica (gratis) | 93/100 | 100/100 | 99/100 | 100/100 | 1442ms | 0.000 | 312ms |
| Artículos (índice) | 92/100 | 100/100 | 96/100 | 100/100 | 2369ms | 0.000 | 198ms |
| Artículo: verbo to be | 92/100 | 100/100 | 100/100 | 96/100 | 1247ms | 0.001 | 341ms |
| Artículo: presente simple | 93/100 | 100/100 | 100/100 | 100/100 | 2311ms | 0.009 | 186ms |
| Artículo: cómo aprender desde cero | 92/100 | 100/100 | 100/100 | 100/100 | 2304ms | 0.000 | 218ms |
| Miembros (landing de pago) | 82/100 | 100/100 | 100/100 | 77/100 | 1430ms | 0.173 | 397ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1458ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 112ms, elementRenderDelay 247ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/style.css (302ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 255ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 207ms (tercero); inglesconleo.com/riso/img/riso-neutro.webp 191ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2875, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91); este valor (95) ya se había visto.
- practica: LCP 1442ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 104ms, elementRenderDelay 231ms)
  - Bloquean el render: inglesconleo.com/v2/v2-lecciones.css (nullms); inglesconleo.com/v2/v3-ui.css (152ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 256ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 204ms (tercero); inglesconleo.com/data.js 141ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2892, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 89); este valor (93) ya se había visto.
- articulos: LCP 2369ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 13ms, elementRenderDelay 215ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (300ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 302ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 204ms (tercero); connect.facebook.net/signals/config/2182739922655837 156ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2977, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (92) ya se había visto.
- articulo-verbo-to-be: LCP 1247ms en `body > main > article.article-body > p` (timeToFirstByte 14ms, elementRenderDelay 83ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (151ms); inglesconleo.com/style.css (301ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 277ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 251ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 201ms (tercero)
  - Best Practices no pasa: Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3074, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (92) ya se había visto.
- articulo-presente-simple: LCP 2311ms en `body > main > article.article-body > p` (timeToFirstByte 15ms, elementRenderDelay 75ms)
  - Bloquean el render: inglesconleo.com/style.css (300ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 273ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 203ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 178ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3065, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (93) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 2304ms en `body > main > article.article-body > p` (timeToFirstByte 11ms, elementRenderDelay 81ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (301ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 299ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 213ms (tercero); connect.facebook.net/signals/config/2182739922655837 147ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2958, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (92) ya se había visto.
- miembros: LCP 1430ms en `main > div#gate > div > h1` (timeToFirstByte 16ms, elementRenderDelay 136ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (303ms); inglesconleo.com/v2/v2-init.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 247ms (tercero); accounts.google.com/gsi/button 231ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 205ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3060, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (82) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
