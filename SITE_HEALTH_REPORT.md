# SITE HEALTH — 2026-12-06

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 89 de 91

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
| Home | 97/100 | 100/100 | 97/100 | 100/100 | 1268ms | 0.008 | 163ms |
| Práctica (gratis) | 96/100 | 100/100 | 91/100 | 100/100 | 1557ms | 0.002 | 198ms |
| Artículos (índice) | 93/100 | 100/100 | 92/100 | 100/100 | 2313ms | 0.003 | 177ms |
| Artículo: verbo to be | 92/100 | 100/100 | 97/100 | 95/100 | 1876ms | 0.004 | 308ms |
| Artículo: presente simple | 93/100 | 100/100 | 97/100 | 100/100 | 2327ms | 0.022 | 175ms |
| Artículo: cómo aprender desde cero | 96/100 | 100/100 | 97/100 | 100/100 | 1062ms | 0.002 | 228ms |
| Miembros (landing de pago) | 83/100 | 100/100 | 97/100 | 77/100 | 1215ms | 0.174 | 389ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1268ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 23ms, elementRenderDelay 135ms)
  - Bloquean el render: inglesconleo.com/style.css (305ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 105ms (tercero); fonts.googleapis.com/css2 31ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 30ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3532, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 89.5); este valor (97) ya se había visto.
- practica: LCP 1557ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 14ms, elementRenderDelay 131ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (151ms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 85ms (tercero); inglesconleo.com/assets/libro/libro-portada.webp 43ms; fonts.googleapis.com/css2 29ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3508, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (96) ya se había visto.
- articulos: LCP 2313ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 15ms, elementRenderDelay 128ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (302ms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 73ms (tercero); fonts.googleapis.com/css2 31ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 26ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3489, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 65 y 98 (mediana 92.5); este valor (93) ya se había visto.
- articulo-verbo-to-be: LCP 1876ms en `body > main > article.article-body > p` (timeToFirstByte 41ms, elementRenderDelay 131ms)
  - Bloquean el render: inglesconleo.com/video-guia.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (607ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 888ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 189ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 139ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3507, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (92) ya se había visto.
- articulo-presente-simple: LCP 2327ms en `body > main > article.article-body > p` (timeToFirstByte 14ms, elementRenderDelay 96ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 298ms (tercero); www.googletagmanager.com/gtag/js 81ms (tercero); fonts.googleapis.com/css2 35ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3495, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 91.5); este valor (93) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1062ms en `body > main > article.article-body > p` (timeToFirstByte 16ms, elementRenderDelay 104ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 344ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 123ms (tercero); www.googletagmanager.com/gtag/js 77ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3463, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 90.5); este valor (96) ya se había visto.
- miembros: LCP 1215ms en `main > div#gate > div > h1` (timeToFirstByte 46ms, elementRenderDelay 163ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 184ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 149ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 119ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3529, Lighthouse 13.7.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81); este valor (83) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 91 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
