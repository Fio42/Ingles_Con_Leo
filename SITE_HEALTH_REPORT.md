# SITE HEALTH — 2026-12-19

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

ℹ️ https://inglesconleo.com 🆕 NUEVO
Best Practices se calculó sin la cookie de terceros del Meta Pixel (6 página(s)).
Impacto: Lighthouse penaliza la cookie "fr" de facebook.com aunque no se puede quitar sin desactivar el pixel de anuncios; se ignora para no marcar críticos falsos.
Acción: Nada que hacer, salvo que algún día se quite el pixel.

</details>

## Lighthouse (páginas clave)

| Página | Performance | SEO | Accesibilidad | Best Practices | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 96/100 | 100/100 | 100/100 | 100/100 | 1364ms | 0.008 | 206ms |
| Práctica (gratis) | 86/100 | 100/100 | 99/100 | 100/100 | 2808ms | 0.000 | 238ms |
| Artículos (índice) | 91/100 | 100/100 | 96/100 | 100/100 | 2333ms | 0.000 | 238ms |
| Artículo: verbo to be | 85/100 | 100/100 | 100/100 | 95/100 | 2354ms | 0.001 | 431ms |
| Artículo: presente simple | 91/100 | 100/100 | 100/100 | 100/100 | 2325ms | 0.009 | 229ms |
| Artículo: cómo aprender desde cero | 92/100 | 100/100 | 100/100 | 100/100 | 2322ms | 0.000 | 218ms |
| Miembros (landing de pago) | 82/100 | 100/100 | 100/100 | 77/100 | 1390ms | 0.167 | 432ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1364ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 16ms, elementRenderDelay 178ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (152ms); inglesconleo.com/inicio.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 82ms (tercero); fonts.googleapis.com/css2 81ms (tercero); www.googletagmanager.com/gtag/js 78ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2891, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91); este valor (96) ya se había visto.
- practica: LCP 2808ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 15ms, elementRenderDelay 157ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: fonts.googleapis.com/css2 94ms (tercero); www.googletagmanager.com/gtag/js 91ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 79ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2941, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 90.5); este valor (86) ya se había visto.
- articulos: LCP 2333ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 15ms, elementRenderDelay 123ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 105ms (tercero); fonts.googleapis.com/css2 87ms (tercero); www.googletagmanager.com/gtag/js 70ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2936, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (91) ya se había visto.
- articulo-verbo-to-be: LCP 2354ms en `body > main > article.article-body > p` (timeToFirstByte 14ms, elementRenderDelay 153ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 327ms (tercero); www.youtube.com/s/_/ytembeds/_/js/k=ytembeds.base.en_US.Utds8w-IF10.2021.O/ck=ytembeds.bas 141ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 122ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3091, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (85) ya se había visto.
- articulo-presente-simple: LCP 2325ms en `body > main > article.article-body > p` (timeToFirstByte 15ms, elementRenderDelay 83ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 191ms (tercero); connect.facebook.net/en_US/fbevents.js 107ms (tercero); fonts.googleapis.com/css2 101ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2968, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (91) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 2322ms en `body > main > article.article-body > p` (timeToFirstByte 13ms, elementRenderDelay 93ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 255ms (tercero); connect.facebook.net/en_US/fbevents.js 95ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 85ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2952, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (92) ya se había visto.
- miembros: LCP 1390ms en `main > div#gate > div > h1` (timeToFirstByte 105ms, elementRenderDelay 169ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 197ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 187ms (tercero); accounts.google.com/gsi/button 130ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2942, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 82); este valor (82) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
