# SITE HEALTH — 2026-12-12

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
| Home | 97/100 | 100/100 | 100/100 | 100/100 | 1512ms | 0.014 | 161ms |
| Práctica (gratis) | 97/100 | 100/100 | 99/100 | 100/100 | 1497ms | 0.000 | 178ms |
| Artículos (índice) | 98/100 | 100/100 | 96/100 | 100/100 | 1304ms | 0.000 | 165ms |
| Artículo: verbo to be | 92/100 | 100/100 | 100/100 | 95/100 | 1140ms | 0.001 | 328ms |
| Artículo: presente simple | 95/100 | 100/100 | 100/100 | 100/100 | 1136ms | 0.009 | 245ms |
| Artículo: cómo aprender desde cero | 96/100 | 100/100 | 100/100 | 100/100 | 1146ms | 0.006 | 229ms |
| Miembros (landing de pago) | 83/100 | 100/100 | 100/100 | 77/100 | 1366ms | 0.178 | 324ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1512ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 66ms, elementRenderDelay 178ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (167ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (335ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 194ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 138ms (tercero); www.googletagmanager.com/gtag/js 126ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3912, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1497ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 120ms, elementRenderDelay 200ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v2-lecciones.css (nullms)
  - Peticiones más lentas: inglesconleo.com/data.js 207ms; connect.facebook.net/en_US/fbevents.js 185ms (tercero); fonts.gstatic.com/l/font 175ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3937, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1304ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 123ms, elementRenderDelay 125ms)
  - Bloquean el render: inglesconleo.com/style.css (334ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 255ms (tercero); img.youtube.com/vi/gf9T2K-zWcQ/hqdefault.jpg 229ms (tercero); img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 228ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3968, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 87 y 98 (mediana 93); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 1140ms en `body > main > article.article-body > p` (timeToFirstByte 71ms, elementRenderDelay 123ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/video-guia.css (nullms); inglesconleo.com/style.css (338ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 322ms (tercero); connect.facebook.net/en_US/fbevents.js 211ms (tercero); www.googletagmanager.com/gtag/js 156ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4013, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (92) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 1136ms en `body > main > article.article-body > p` (timeToFirstByte 127ms, elementRenderDelay 170ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (334ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 274ms (tercero); connect.facebook.net/en_US/fbevents.js 171ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 138ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3937, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 91.5); este valor (95) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1146ms en `body > main > article.article-body > p` (timeToFirstByte 124ms, elementRenderDelay 134ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 562ms (tercero); connect.facebook.net/en_US/fbevents.js 174ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 137ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4027, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1366ms en `main > div#gate > div > h1` (timeToFirstByte 132ms, elementRenderDelay 128ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: accounts.google.com/gsi/button 226ms (tercero); inglesconleo.com/inicio-alumno.js 203ms; connect.facebook.net/en_US/fbevents.js 203ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3999, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81); este valor (83) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
