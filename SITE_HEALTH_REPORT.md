# SITE HEALTH — 2026-12-24

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 99 de 101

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
| Home | 96/100 | 100/100 | 100/100 | 100/100 | 1350ms | 0.008 | 228ms |
| Práctica (gratis) | 92/100 | 100/100 | 99/100 | 100/100 | 1541ms | 0.000 | 321ms |
| Artículos (índice) | 95/100 | 100/100 | 96/100 | 100/100 | 1434ms | 0.006 | 238ms |
| Artículo: verbo to be | 91/100 | 100/100 | 100/100 | 95/100 | 1177ms | 0.001 | 384ms |
| Artículo: presente simple | 96/100 | 100/100 | 100/100 | 100/100 | 1179ms | 0.015 | 224ms |
| Artículo: cómo aprender desde cero | 96/100 | 100/100 | 100/100 | 100/100 | 1180ms | 0.006 | 234ms |
| Miembros (landing de pago) | 86/100 | 100/100 | 100/100 | 77/100 | 1409ms | 0.108 | 430ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1350ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 89ms, elementRenderDelay 227ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 248ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 202ms (tercero); www.googletagmanager.com/gtag/js 180ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3003, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92); este valor (96) ya se había visto.
- practica: LCP 1541ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 85ms, elementRenderDelay 168ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/v2/v2-init.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 252ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 198ms (tercero); connect.facebook.net/signals/config/2182739922655837 181ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3011, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (92) ya se había visto.
- articulos: LCP 1434ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 87ms, elementRenderDelay 329ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: inglesconleo.com/app.js 319ms; connect.facebook.net/en_US/fbevents.js 246ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 204ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2967, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (95) ya se había visto.
- articulo-verbo-to-be: LCP 1177ms en `body > main > article.article-body > p` (timeToFirstByte 91ms, elementRenderDelay 155ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/video-guia.css (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 248ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 205ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 192ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2954, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (91) ya se había visto.
- articulo-presente-simple: LCP 1179ms en `body > main > article.article-body > p` (timeToFirstByte 88ms, elementRenderDelay 144ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (349ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 252ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 202ms (tercero); www.googletagmanager.com/gtag/js 162ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3040, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92); este valor (96) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1180ms en `body > main > article.article-body > p` (timeToFirstByte 86ms, elementRenderDelay 128ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 247ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 201ms (tercero); inglesconleo.com/articulo-clics.js 178ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2948, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (96) ya se había visto.
- miembros: LCP 1409ms en `main > div#gate > div > h1` (timeToFirstByte 84ms, elementRenderDelay 158ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: inglesconleo.com/app.js 326ms; connect.facebook.net/en_US/fbevents.js 269ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 203ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2874, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (86) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 101 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
