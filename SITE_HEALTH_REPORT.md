# SITE HEALTH — 2026-12-15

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
| Home | 98/100 | 100/100 | 100/100 | 100/100 | 1395ms | 0.008 | 155ms |
| Práctica (gratis) | 87/100 | 100/100 | 99/100 | 100/100 | 2790ms | 0.000 | 215ms |
| Artículos (índice) | 97/100 | 100/100 | 96/100 | 100/100 | 1205ms | 0.000 | 189ms |
| Artículo: verbo to be | 86/100 | 100/100 | 100/100 | 95/100 | 2327ms | 0.001 | 380ms |
| Artículo: presente simple | 92/100 | 100/100 | 100/100 | 100/100 | 2330ms | 0.009 | 201ms |
| Artículo: cómo aprender desde cero | 97/100 | 100/100 | 100/100 | 100/100 | 1056ms | 0.006 | 184ms |
| Miembros (landing de pago) | 82/100 | 100/100 | 100/100 | 77/100 | 1434ms | 0.167 | 433ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1395ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 16ms, elementRenderDelay 124ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (152ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 101ms (tercero); connect.facebook.net/signals/config/2182739922655837 97ms (tercero); fonts.googleapis.com/css2 43ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3472, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (98) ya se había visto.
- practica: LCP 2790ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 9ms, elementRenderDelay 124ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/v2/v2-botones.css (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 86ms (tercero); fonts.googleapis.com/css2 41ms (tercero); cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js 33ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3550, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (87) ya se había visto.
- articulos: LCP 1205ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 99ms, elementRenderDelay 106ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (301ms)
  - Peticiones más lentas: inglesconleo.com/articulos.html 98ms; img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 95ms (tercero); img.youtube.com/vi/IyPbbyuz1ho/hqdefault.jpg 92ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3582, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 93); este valor (97) ya se había visto.
- articulo-verbo-to-be: LCP 2327ms en `body > main > article.article-body > p` (timeToFirstByte 11ms, elementRenderDelay 109ms)
  - Bloquean el render: inglesconleo.com/style.css (301ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/video-guia.css (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 328ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 86ms (tercero); www.googletagmanager.com/gtag/js 84ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3555, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (86) ya se había visto.
- articulo-presente-simple: LCP 2330ms en `body > main > article.article-body > p` (timeToFirstByte 13ms, elementRenderDelay 122ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 307ms (tercero); www.googletagmanager.com/gtag/js 87ms (tercero); fonts.googleapis.com/css2 48ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3581, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 91.5); este valor (92) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1056ms en `body > main > article.article-body > p` (timeToFirstByte 47ms, elementRenderDelay 120ms)
  - Bloquean el render: inglesconleo.com/style.css (301ms); inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 269ms (tercero); www.googletagmanager.com/gtag/js 93ms (tercero); inglesconleo.com/chatbot.css 78ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3591, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (97) ya se había visto.
- miembros: LCP 1434ms en `main > div#gate > div > h1` (timeToFirstByte 15ms, elementRenderDelay 158ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: m.stripe.com/6 185ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 125ms (tercero); accounts.google.com/gsi/button 104ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3428, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 93 (mediana 81); este valor (82) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
