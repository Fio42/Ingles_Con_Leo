# SITE HEALTH — 2026-12-11

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 3
🟢 Páginas sin problemas: 89 de 92

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 71/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 71/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 97 a 83 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (83) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance bajó de 84 a 71 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81.5); este valor (71) ya se había visto.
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
| Home | 92/100 | 100/100 | 100/100 | 100/100 | 1403ms | 0.008 | 336ms |
| Práctica (gratis) | 83/100 | 100/100 | 99/100 | 100/100 | 2084ms | 0.000 | 544ms |
| Artículos (índice) | 90/100 | 100/100 | 96/100 | 100/100 | 1213ms | 0.000 | 412ms |
| Artículo: verbo to be | 85/100 | 100/100 | 100/100 | 95/100 | 1061ms | 0.001 | 603ms |
| Artículo: presente simple | 88/100 | 100/100 | 100/100 | 100/100 | 1063ms | 0.009 | 485ms |
| Artículo: cómo aprender desde cero | 87/100 | 100/100 | 100/100 | 100/100 | 2192ms | 0.000 | 391ms |
| Miembros (landing de pago) | 71/100 | 100/100 | 100/100 | 77/100 | 1443ms | 0.173 | 953ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1403ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 16ms, elementRenderDelay 153ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 96ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 63ms (tercero); www.google-analytics.com/g/collect 42ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2389, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (92) ya se había visto.
- practica: LCP 2084ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 63ms, elementRenderDelay 244ms)
  - Bloquean el render: inglesconleo.com/v2/v3-ui.css (304ms); inglesconleo.com/v2/v2-gratis.css (nullms); inglesconleo.com/v2/v2-lecciones.css (nullms)
  - Peticiones más lentas: inglesconleo.com/data.js 218ms; connect.facebook.net/signals/config/2182739922655837 169ms (tercero); inglesconleo.com/assets/libro/libro-ejemplo-error.webp 157ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2377, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (83) ya se había visto.
- articulos: LCP 1213ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 66ms, elementRenderDelay 145ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: img.youtube.com/vi/IyPbbyuz1ho/hqdefault.jpg 153ms (tercero); img.youtube.com/vi/QqTghI1S9Ec/hqdefault.jpg 148ms (tercero); img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 141ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2333, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 87 y 98 (mediana 93); este valor (90) ya se había visto.
- articulo-verbo-to-be: LCP 1061ms en `body > main > article.article-body > p` (timeToFirstByte 15ms, elementRenderDelay 139ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 243ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 95ms (tercero); www.googletagmanager.com/gtag/js 80ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2422, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (85) ya se había visto.
- articulo-presente-simple: LCP 1063ms en `body > main > article.article-body > p` (timeToFirstByte 65ms, elementRenderDelay 107ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (305ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 243ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 158ms (tercero); www.googletagmanager.com/gtag/js 82ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2374, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (88) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 2192ms en `body > main > article.article-body > p` (timeToFirstByte 14ms, elementRenderDelay 128ms)
  - Bloquean el render: inglesconleo.com/style.css (303ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 271ms (tercero); www.googletagmanager.com/gtag/js 78ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 76ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2314, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (87) ya se había visto.
- miembros: LCP 1443ms en `main > div#gate > div > h1` (timeToFirstByte 58ms, elementRenderDelay 203ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (152ms); inglesconleo.com/style.css (303ms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 221ms (tercero); accounts.google.com/gsi/button 127ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 91ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2354, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81.5); este valor (71) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
