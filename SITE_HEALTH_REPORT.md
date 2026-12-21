# SITE HEALTH — 2026-12-21

🔴 Críticos: 0
🟠 Importantes: 3
🟡 Mejoras: 2
🟢 Páginas sin problemas: 94 de 97

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 78/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 78/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 88 a 77 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 89); este valor (77) ya se había visto.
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
| Home | 91/100 | 100/100 | 100/100 | 100/100 | 1240ms | 0.008 | 374ms |
| Práctica (gratis) | 77/100 | 100/100 | 99/100 | 100/100 | 4350ms | 0.102 | 259ms |
| Artículos (índice) | 90/100 | 100/100 | 96/100 | 100/100 | 2460ms | 0.000 | 241ms |
| Artículo: verbo to be | 89/100 | 100/100 | 100/100 | 95/100 | 1931ms | 0.001 | 399ms |
| Artículo: presente simple | 96/100 | 100/100 | 100/100 | 100/100 | 1080ms | 0.015 | 213ms |
| Artículo: cómo aprender desde cero | 92/100 | 100/100 | 100/100 | 100/100 | 1078ms | 0.000 | 340ms |
| Miembros (landing de pago) | 78/100 | 100/100 | 100/100 | 77/100 | 1479ms | 0.167 | 576ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1240ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 29ms, elementRenderDelay 162ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (312ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 271ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 201ms (tercero); connect.facebook.net/signals/config/2182739922655837 128ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2840, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (91) ya se había visto.
- practica: LCP 4350ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 29ms, elementRenderDelay 153ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/v2/v2-gratis.css (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 256ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 205ms (tercero); connect.facebook.net/signals/config/2182739922655837 125ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3015, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 89); este valor (77) ya se había visto.
- articulos: LCP 2460ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 26ms, elementRenderDelay 238ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 263ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 204ms (tercero); www.facebook.com/tr/ 133ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2998, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (90) ya se había visto.
- articulo-verbo-to-be: LCP 1931ms en `body > main > article.article-body > p` (timeToFirstByte 30ms, elementRenderDelay 215ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (310ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 259ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 196ms (tercero); connect.facebook.net/signals/config/2182739922655837 129ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2903, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (89) ya se había visto.
- articulo-presente-simple: LCP 1080ms en `body > main > article.article-body > p` (timeToFirstByte 122ms, elementRenderDelay 132ms)
  - Bloquean el render: inglesconleo.com/style.css (310ms); inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 249ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 199ms (tercero); connect.facebook.net/signals/config/2182739922655837 131ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2940, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92); este valor (96) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1078ms en `body > main > article.article-body > p` (timeToFirstByte 28ms, elementRenderDelay 108ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 253ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 213ms (tercero); connect.facebook.net/signals/config/2182739922655837 128ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3026, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (92) ya se había visto.
- miembros: LCP 1479ms en `main > div#gate > div > h1` (timeToFirstByte 42ms, elementRenderDelay 156ms)
  - Bloquean el render: inglesconleo.com/style.css (318ms); inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 250ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 213ms (tercero); connect.facebook.net/signals/config/2182739922655837 132ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2971, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (78) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 97 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
