# SITE HEALTH — 2026-12-04

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 84 de 86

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
| Home | 96/100 | 100/100 | 97/100 | 100/100 | 1119ms | 0.010 | 226ms |
| Práctica (gratis) | 98/100 | 100/100 | 91/100 | 100/100 | 1520ms | 0.000 | 157ms |
| Artículos (índice) | 98/100 | 100/100 | 92/100 | 100/100 | 1270ms | 0.002 | 165ms |
| Artículo: verbo to be | 94/100 | 100/100 | 97/100 | 95/100 | 1111ms | 0.004 | 286ms |
| Artículo: presente simple | 96/100 | 100/100 | 97/100 | 100/100 | 1106ms | 0.022 | 211ms |
| Artículo: cómo aprender desde cero | 97/100 | 100/100 | 97/100 | 100/100 | 1146ms | 0.002 | 181ms |
| Miembros (landing de pago) | 81/100 | 100/100 | 97/100 | 77/100 | 1393ms | 0.175 | 448ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1119ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 49ms, elementRenderDelay 131ms)
  - Bloquean el render: inglesconleo.com/style.css (327ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 152ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 120ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 97ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4285, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 89.5); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1520ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 135ms, elementRenderDelay 166ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/v2/v2-gratis.css (nullms); inglesconleo.com/v2/v4-ui.css (nullms)
  - Peticiones más lentas: fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2 239ms (tercero); inglesconleo.com/data.js 151ms; www.googletagmanager.com/gtag/js 145ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4246, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 62 y 98 (mediana 88); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1270ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 46ms, elementRenderDelay 121ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: img.youtube.com/vi/VjH45nwgf38/hqdefault.jpg 169ms (tercero); img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 165ms (tercero); fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2 153ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4275, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 65 y 98 (mediana 92.5); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 1111ms en `body > main > article.article-body > p` (timeToFirstByte 52ms, elementRenderDelay 119ms)
  - Bloquean el render: inglesconleo.com/style.css (330ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/video-guia.css (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 273ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 163ms (tercero); www.googletagmanager.com/gtag/js 159ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4348, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 1106ms en `body > main > article.article-body > p` (timeToFirstByte 42ms, elementRenderDelay 140ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (322ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 281ms (tercero); www.googletagmanager.com/gtag/js 158ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 114ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3976, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 82 y 98 (mediana 91.5); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1146ms en `body > main > article.article-body > p` (timeToFirstByte 106ms, elementRenderDelay 107ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (328ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 274ms (tercero); fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2 238ms (tercero); www.googletagmanager.com/gtag/js 141ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4092, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 90.5); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1393ms en `main > div#gate > div > h1` (timeToFirstByte 103ms, elementRenderDelay 201ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 166ms (tercero); accounts.google.com/gsi/button 158ms (tercero); www.googletagmanager.com/gtag/js 155ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4245, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 81.5); este valor (81) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 86 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
