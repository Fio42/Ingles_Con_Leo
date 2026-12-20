# SITE HEALTH — 2026-12-20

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
| Home | 98/100 | 100/100 | 100/100 | 100/100 | 1369ms | 0.008 | 149ms |
| Práctica (gratis) | 88/100 | 100/100 | 99/100 | 100/100 | 2806ms | 0.000 | 188ms |
| Artículos (índice) | 98/100 | 100/100 | 96/100 | 100/100 | 1212ms | 0.000 | 147ms |
| Artículo: verbo to be | 88/100 | 100/100 | 100/100 | 95/100 | 2405ms | 0.001 | 302ms |
| Artículo: presente simple | 94/100 | 100/100 | 100/100 | 100/100 | 2326ms | 0.009 | 151ms |
| Artículo: cómo aprender desde cero | 93/100 | 100/100 | 100/100 | 100/100 | 2356ms | 0.000 | 150ms |
| Miembros (landing de pago) | 83/100 | 100/100 | 100/100 | 77/100 | 1439ms | 0.167 | 379ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1369ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 17ms, elementRenderDelay 134ms)
  - Bloquean el render: inglesconleo.com/inicio.css (nullms); inglesconleo.com/style.css (305ms); inglesconleo.com/error-monitor.js (153ms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 85ms (tercero); www.googletagmanager.com/gtag/js 73ms (tercero); www.facebook.com/tr/ 65ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4022, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 2806ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 15ms, elementRenderDelay 138ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/v2/v4-ui.css (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 92ms (tercero); fonts.googleapis.com/css2 80ms (tercero); inglesconleo.com/site.webmanifest 73ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4010, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 90.5); este valor (88) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1212ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 19ms, elementRenderDelay 84ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 100ms (tercero); img.youtube.com/vi/IyPbbyuz1ho/hqdefault.jpg 89ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 78ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3955, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 2405ms en `body > main > article.article-body > p` (timeToFirstByte 20ms, elementRenderDelay 85ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 264ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 116ms (tercero); www.googletagmanager.com/gtag/js 81ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4044, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88.5); este valor (88) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 2326ms en `body > main > article.article-body > p` (timeToFirstByte 64ms, elementRenderDelay 87ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (305ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 310ms (tercero); www.googletagmanager.com/gtag/js 87ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 71ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3884, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 2356ms en `body > main > article.article-body > p` (timeToFirstByte 21ms, elementRenderDelay 101ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 108ms (tercero); connect.facebook.net/signals/config/2182739922655837 105ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 100ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4214, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (93) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1439ms en `main > div#gate > div > h1` (timeToFirstByte 15ms, elementRenderDelay 130ms)
  - Bloquean el render: inglesconleo.com/tema.js (153ms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/style.css (305ms)
  - Peticiones más lentas: m.stripe.com/6 199ms (tercero); accounts.google.com/gsi/button 140ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 87ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3592, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (83) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
