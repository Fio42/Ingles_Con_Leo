# SITE HEALTH — 2026-12-17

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
| Home | 94/100 | 100/100 | 100/100 | 100/100 | 1269ms | 0.100 | 199ms |
| Práctica (gratis) | 94/100 | 100/100 | 99/100 | 100/100 | 1494ms | 0.000 | 269ms |
| Artículos (índice) | 98/100 | 100/100 | 96/100 | 100/100 | 1295ms | 0.000 | 143ms |
| Artículo: verbo to be | 92/100 | 100/100 | 100/100 | 95/100 | 1164ms | 0.001 | 348ms |
| Artículo: presente simple | 91/100 | 100/100 | 100/100 | 100/100 | 2432ms | 0.009 | 215ms |
| Artículo: cómo aprender desde cero | 95/100 | 100/100 | 100/100 | 100/100 | 1129ms | 0.006 | 260ms |
| Miembros (landing de pago) | 84/100 | 100/100 | 100/100 | 77/100 | 1318ms | 0.173 | 346ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1269ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 40ms, elementRenderDelay 160ms)
  - Bloquean el render: inglesconleo.com/style.css (323ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/inicio.css (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 120ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 107ms (tercero); fonts.googleapis.com/css2 89ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4131, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1494ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 115ms, elementRenderDelay 180ms)
  - Bloquean el render: inglesconleo.com/v2/v4-ui.css (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v2-init.js (nullms)
  - Peticiones más lentas: inglesconleo.com/data.js 265ms; inglesconleo.com/v2/v3-art.js 180ms; inglesconleo.com/site.webmanifest 172ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4259, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1295ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 37ms, elementRenderDelay 114ms)
  - Bloquean el render: inglesconleo.com/style.css (322ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 168ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 121ms (tercero); www.google-analytics.com/g/collect 120ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4068, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 1164ms en `body > main > article.article-body > p` (timeToFirstByte 137ms, elementRenderDelay 196ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/video-guia.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 684ms (tercero); www.google.com/js/th/iLfiYfjkdIQdGp_7TtfRuXwQcJWq2o3zpYxxhlDeC6w.js 262ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 193ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3985, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88.5); este valor (92) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 2432ms en `body > main > article.article-body > p` (timeToFirstByte 36ms, elementRenderDelay 112ms)
  - Bloquean el render: inglesconleo.com/style.css (318ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 389ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 111ms (tercero); fonts.googleapis.com/css2 102ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4090, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (91) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1129ms en `body > main > article.article-body > p` (timeToFirstByte 108ms, elementRenderDelay 103ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 210ms (tercero); inglesconleo.com/app.js 124ms; cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 120ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3968, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (95) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1318ms en `main > div#gate > div > h1` (timeToFirstByte 103ms, elementRenderDelay 173ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 192ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 186ms (tercero); accounts.google.com/gsi/button 181ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4206, Lighthouse 13.9.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (84) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
