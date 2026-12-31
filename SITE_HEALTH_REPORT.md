# SITE HEALTH — 2026-12-31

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
| Home | 99/100 | 100/100 | 100/100 | 100/100 | 1495ms | 0.015 | 82ms |
| Práctica (gratis) | 98/100 | 100/100 | 99/100 | 100/100 | 1549ms | 0.000 | 139ms |
| Artículos (índice) | 99/100 | 100/100 | 96/100 | 100/100 | 1281ms | 0.000 | 125ms |
| Artículo: verbo to be | 95/100 | 100/100 | 100/100 | 95/100 | 1117ms | 0.007 | 249ms |
| Artículo: presente simple | 98/100 | 100/100 | 100/100 | 100/100 | 1122ms | 0.015 | 177ms |
| Artículo: cómo aprender desde cero | 97/100 | 100/100 | 100/100 | 100/100 | 1120ms | 0.006 | 203ms |
| Miembros (landing de pago) | 87/100 | 100/100 | 100/100 | 77/100 | 1501ms | 0.175 | 252ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1495ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 57ms, elementRenderDelay 141ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (167ms)
  - Peticiones más lentas: inglesconleo.com/site.webmanifest 159ms; www.googletagmanager.com/gtag/js 152ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 92ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4510, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (99) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1549ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 148ms, elementRenderDelay 199ms)
  - Bloquean el render: inglesconleo.com/v2/v2-gratis.css (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/v2/v5-ui.css (164ms)
  - Peticiones más lentas: inglesconleo.com/data.js 275ms; inglesconleo.com/app.js 209ms; inglesconleo.com/assets/libro/libro-portada.webp 180ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4495, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1281ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 181ms, elementRenderDelay 93ms)
  - Bloquean el render: inglesconleo.com/style.css (326ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: inglesconleo.com/articulos.html 182ms; img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 138ms (tercero); inglesconleo.com/app.js 136ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4490, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 83 y 98 (mediana 92); este valor (99) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 1117ms en `body > main > article.article-body > p` (timeToFirstByte 51ms, elementRenderDelay 145ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/video-guia.css (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 172ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 153ms (tercero); www.googletagmanager.com/gtag/js 108ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4215, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 95 (mediana 87); este valor (95) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 1122ms en `body > main > article.article-body > p` (timeToFirstByte 174ms, elementRenderDelay 91ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: inglesconleo.com/articulo-presente-simple.html 173ms; iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 164ms (tercero); www.googletagmanager.com/gtag/js 152ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4486, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 93); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1120ms en `body > main > article.article-body > p` (timeToFirstByte 53ms, elementRenderDelay 118ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 140ms (tercero); www.googletagmanager.com/gtag/js 101ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 88ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4421, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 97 (mediana 92.5); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 1501ms en `main > div#gate > div > h1` (timeToFirstByte 58ms, elementRenderDelay 131ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/signals/config/2182739922655837 218ms (tercero); accounts.google.com/gsi/button 201ms (tercero); m.stripe.com/6 171ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4505, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 90 (mediana 82); este valor (87) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
