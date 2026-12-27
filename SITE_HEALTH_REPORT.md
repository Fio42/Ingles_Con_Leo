# SITE HEALTH — 2026-12-27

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
| Home | 98/100 | 100/100 | 100/100 | 100/100 | 1425ms | 0.008 | 144ms |
| Práctica (gratis) | 96/100 | 100/100 | 99/100 | 100/100 | 1396ms | 0.000 | 207ms |
| Artículos (índice) | 90/100 | 100/100 | 96/100 | 100/100 | 2486ms | 0.006 | 225ms |
| Artículo: verbo to be | 87/100 | 100/100 | 100/100 | 95/100 | 2379ms | 0.001 | 357ms |
| Artículo: presente simple | 95/100 | 100/100 | 100/100 | 100/100 | 1081ms | 0.009 | 249ms |
| Artículo: cómo aprender desde cero | 84/100 | 100/100 | 100/100 | 100/100 | 3078ms | 0.006 | 238ms |
| Miembros (landing de pago) | 86/100 | 100/100 | 100/100 | 77/100 | 1435ms | 0.167 | 317ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1425ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 31ms, elementRenderDelay 140ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (312ms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 245ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 207ms (tercero); connect.facebook.net/signals/config/2182739922655837 128ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3357, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (98) ya se había visto.
- practica: LCP 1396ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 169ms, elementRenderDelay 295ms)
  - Bloquean el render: inglesconleo.com/v2/v3-ui.css (155ms); inglesconleo.com/v2/v2-botones.css (nullms); inglesconleo.com/v2/v2-lecciones.css (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 273ms (tercero); inglesconleo.com/data.js 270ms; xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 209ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3286, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (96) ya se había visto.
- articulos: LCP 2486ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 31ms, elementRenderDelay 249ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (157ms); inglesconleo.com/style.css (314ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 252ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 246ms (tercero); www.facebook.com/tr/ 193ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3369, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (90) ya se había visto.
- articulo-verbo-to-be: LCP 2379ms en `body > main > article.article-body > p` (timeToFirstByte 25ms, elementRenderDelay 157ms)
  - Bloquean el render: inglesconleo.com/style.css (310ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 250ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 204ms (tercero); www.facebook.com/tr/ 125ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3488, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (87) ya se había visto.
- articulo-presente-simple: LCP 1081ms en `body > main > article.article-body > p` (timeToFirstByte 28ms, elementRenderDelay 107ms)
  - Bloquean el render: inglesconleo.com/style.css (311ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 251ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 205ms (tercero); inglesconleo.com/temas.js 147ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3090, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92); este valor (95) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 3078ms en `body > main > article.article-body > p` (timeToFirstByte 24ms, elementRenderDelay 184ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (465ms); inglesconleo.com/meta-pixel.js (155ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 247ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 244ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 175ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3097, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (84) ya se había visto.
- miembros: LCP 1435ms en `main > div#gate > div > h1` (timeToFirstByte 26ms, elementRenderDelay 169ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (156ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 254ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 206ms (tercero); inglesconleo.com/favicon-32x32.png 146ms
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3311, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (86) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
