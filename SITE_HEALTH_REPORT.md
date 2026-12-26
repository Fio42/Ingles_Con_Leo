# SITE HEALTH — 2026-12-26

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 1
🟢 Páginas sin problemas: 100 de 102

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
| Home | 97/100 | 100/100 | 100/100 | 100/100 | 1348ms | 0.000 | 162ms |
| Práctica (gratis) | 95/100 | 100/100 | 99/100 | 100/100 | 1480ms | 0.000 | 242ms |
| Artículos (índice) | 98/100 | 100/100 | 96/100 | 100/100 | 1266ms | 0.006 | 147ms |
| Artículo: verbo to be | 92/100 | 100/100 | 100/100 | 95/100 | 2297ms | 0.001 | 215ms |
| Artículo: presente simple | 96/100 | 100/100 | 100/100 | 100/100 | 1107ms | 0.015 | 224ms |
| Artículo: cómo aprender desde cero | 92/100 | 100/100 | 100/100 | 100/100 | 2314ms | 0.000 | 204ms |
| Miembros (landing de pago) | 84/100 | 100/100 | 100/100 | 77/100 | 1508ms | 0.173 | 334ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1348ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 199ms, elementRenderDelay 265ms)
  - Bloquean el render: inglesconleo.com/style.css (327ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: inglesconleo.com/ 197ms; www.googletagmanager.com/gtag/js 194ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 188ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4006, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1480ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 89ms, elementRenderDelay 255ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (319ms)
  - Peticiones más lentas: inglesconleo.com/error-monitor.js 171ms; inglesconleo.com/marca.png 167ms; inglesconleo.com/site.webmanifest 167ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4200, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (95) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1266ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 38ms, elementRenderDelay 115ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/signals/config/2182739922655837 304ms (tercero); img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 112ms (tercero); www.googletagmanager.com/gtag/js 111ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4111, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 2297ms en `body > main > article.article-body > p` (timeToFirstByte 40ms, elementRenderDelay 108ms)
  - Bloquean el render: inglesconleo.com/style.css (323ms); inglesconleo.com/video-guia.css (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 643ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 180ms (tercero); www.googletagmanager.com/gtag/js 121ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4237, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (92) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 1107ms en `body > main > article.article-body > p` (timeToFirstByte 135ms, elementRenderDelay 86ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 935ms (tercero); inglesconleo.com/articulo-presente-simple.html 134ms; inglesconleo.com/site.webmanifest 128ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4082, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 2314ms en `body > main > article.article-body > p` (timeToFirstByte 143ms, elementRenderDelay 113ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 154ms (tercero); inglesconleo.com/articulo-como-aprender-ingles-desde-cero.html 143ms; www.googletagmanager.com/gtag/js 133ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4169, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (92) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1508ms en `main > div#gate > div > h1` (timeToFirstByte 52ms, elementRenderDelay 147ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (164ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (328ms)
  - Peticiones más lentas: accounts.google.com/gsi/button 173ms (tercero); m.stripe.com/6 169ms (tercero); accounts.google.com/gsi/client 144ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4064, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (84) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
