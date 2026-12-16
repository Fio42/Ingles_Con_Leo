# SITE HEALTH — 2026-12-16

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 2
🟢 Páginas sin problemas: 89 de 92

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

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 95 a 84 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (84) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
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
| Home | 97/100 | 100/100 | 100/100 | 100/100 | 1225ms | 0.008 | 204ms |
| Práctica (gratis) | 84/100 | 100/100 | 99/100 | 100/100 | 2833ms | 0.000 | 318ms |
| Artículos (índice) | 92/100 | 100/100 | 96/100 | 100/100 | 2351ms | 0.000 | 205ms |
| Artículo: verbo to be | 85/100 | 100/100 | 100/100 | 95/100 | 2380ms | 0.001 | 418ms |
| Artículo: presente simple | 92/100 | 100/100 | 100/100 | 100/100 | 2339ms | 0.009 | 182ms |
| Artículo: cómo aprender desde cero | 94/100 | 100/100 | 100/100 | 100/100 | 2201ms | 0.000 | 172ms |
| Miembros (landing de pago) | 84/100 | 100/100 | 100/100 | 77/100 | 1431ms | 0.167 | 362ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1225ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 20ms, elementRenderDelay 129ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/style.css (308ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 150ms (tercero); fonts.googleapis.com/css2 98ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 67ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3965, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 90.5); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 2833ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 16ms, elementRenderDelay 139ms)
  - Bloquean el render: inglesconleo.com/style.css (306ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 108ms (tercero); fonts.googleapis.com/css2 92ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 74ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3891, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (84) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 2351ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 17ms, elementRenderDelay 113ms)
  - Bloquean el render: inglesconleo.com/style.css (307ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 152ms (tercero); img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 113ms (tercero); img.youtube.com/vi/IyPbbyuz1ho/hqdefault.jpg 109ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3893, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (92) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 2380ms en `body > main > article.article-body > p` (timeToFirstByte 18ms, elementRenderDelay 120ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 269ms (tercero); www.googletagmanager.com/gtag/js 154ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 138ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3943, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (85) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 2339ms en `body > main > article.article-body > p` (timeToFirstByte 17ms, elementRenderDelay 74ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 292ms (tercero); fonts.googleapis.com/css2 99ms (tercero); www.facebook.com/tr/ 97ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3812, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (92) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 2201ms en `body > main > article.article-body > p` (timeToFirstByte 16ms, elementRenderDelay 75ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (307ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 242ms (tercero); www.googletagmanager.com/gtag/js 101ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 77ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3961, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1431ms en `main > div#gate > div > h1` (timeToFirstByte 14ms, elementRenderDelay 137ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 204ms (tercero); www.googletagmanager.com/gtag/js 159ms (tercero); accounts.google.com/gsi/button 129ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4094, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 81.5); este valor (84) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
