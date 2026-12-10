# SITE HEALTH — 2026-12-10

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
| Home | 93/100 | 100/100 | 100/100 | 100/100 | 1356ms | 0.098 | 220ms |
| Práctica (gratis) | 97/100 | 100/100 | 99/100 | 100/100 | 1489ms | 0.000 | 188ms |
| Artículos (índice) | 98/100 | 100/100 | 96/100 | 100/100 | 1275ms | 0.006 | 167ms |
| Artículo: verbo to be | 93/100 | 100/100 | 100/100 | 95/100 | 2006ms | 0.001 | 235ms |
| Artículo: presente simple | 96/100 | 100/100 | 100/100 | 100/100 | 1104ms | 0.015 | 224ms |
| Artículo: cómo aprender desde cero | 96/100 | 100/100 | 100/100 | 100/100 | 1115ms | 0.000 | 229ms |
| Miembros (landing de pago) | 84/100 | 100/100 | 100/100 | 77/100 | 2119ms | 0.173 | 272ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1356ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 57ms, elementRenderDelay 186ms)
  - Bloquean el render: inglesconleo.com/style.css (328ms); inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: inglesconleo.com/video/promo-ingles-con-leo-4-portada3.webp 241ms; inglesconleo.com/chatbot.js 154ms; inglesconleo.com/icon-192.png 142ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4077, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (93) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1489ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 85ms, elementRenderDelay 209ms)
  - Bloquean el render: inglesconleo.com/v2/v4-ui.css (nullms); inglesconleo.com/v2/v3-ui.css (162ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 219ms (tercero); inglesconleo.com/data.js 149ms; inglesconleo.com/v2/v4-ui.css 146ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3913, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1275ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 47ms, elementRenderDelay 135ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 153ms (tercero); img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 115ms (tercero); img.youtube.com/vi/qYfRn_KUcyE/hqdefault.jpg 111ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4184, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 87 y 98 (mediana 93); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 2006ms en `body > main > article.article-body > p` (timeToFirstByte 96ms, elementRenderDelay 189ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/video-guia.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 541ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 191ms (tercero); www.googletagmanager.com/gtag/js 172ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4112, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (93) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 1104ms en `body > main > article.article-body > p` (timeToFirstByte 51ms, elementRenderDelay 141ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 144ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 119ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 96ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3914, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1115ms en `body > main > article.article-body > p` (timeToFirstByte 82ms, elementRenderDelay 96ms)
  - Bloquean el render: inglesconleo.com/style.css (324ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 166ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 129ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 105ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4055, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 91.5); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 2119ms en `main > div#gate > div > h1` (timeToFirstByte 101ms, elementRenderDelay 183ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/style.css (328ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 240ms (tercero); inglesconleo.com/descubre.js 228ms; inglesconleo.com/academia-cursos.js 226ms
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3956, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81.5); este valor (84) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
