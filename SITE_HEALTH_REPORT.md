# SITE HEALTH — 2026-11-29

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 0
🟢 Páginas sin problemas: 81 de 82

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 78/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 78/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

Ninguna.
</details>

## Lighthouse (páginas clave)

| Página | Performance | SEO | Accesibilidad | Best Practices | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 92/100 | 100/100 | 97/100 | 100/100 | 1295ms | 0.124 | 213ms |
| Práctica (gratis) | 94/100 | 100/100 | 90/100 | 100/100 | 1361ms | 0.002 | 289ms |
| Artículos (índice) | 94/100 | 100/100 | 92/100 | 100/100 | 1061ms | 0.003 | 275ms |
| Artículo: verbo to be | 87/100 | 100/100 | 97/100 | 96/100 | 2203ms | 0.004 | 394ms |
| Artículo: presente simple | 91/100 | 100/100 | 97/100 | 100/100 | 2189ms | 0.022 | 261ms |
| Artículo: cómo aprender desde cero | 92/100 | 100/100 | 97/100 | 100/100 | 2177ms | 0.002 | 243ms |
| Miembros (landing de pago) | 78/100 | 100/100 | 97/100 | 77/100 | 1212ms | 0.218 | 437ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1295ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 95ms, elementRenderDelay 242ms)
  - Bloquean el render: inglesconleo.com/style.css (151ms); inglesconleo.com/error-monitor.js (151ms); inglesconleo.com/inicio.css (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 271ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 210ms (tercero); connect.facebook.net/signals/config/2182739922655837 138ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2992, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 89); este valor (92) ya se había visto.
- practica: LCP 1361ms en `main#practicaMain > section.page-hero > div.wrap > p.lead` (timeToFirstByte 106ms, elementRenderDelay 217ms)
  - Bloquean el render: inglesconleo.com/v2/v3-ui.css (150ms); inglesconleo.com/v2/v2-gratis.css (150ms); inglesconleo.com/v2/v5-ui.css (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 270ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 205ms (tercero); www.google-analytics.com/g/collect 203ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3033, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 53 y 98 (mediana 88); este valor (94) ya se había visto.
- articulos: LCP 1061ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 18ms, elementRenderDelay 130ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (151ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 291ms (tercero); www.google-analytics.com/g/collect 214ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 210ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3040, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 54 y 98 (mediana 92); este valor (94) ya se había visto.
- articulo-verbo-to-be: LCP 2203ms en `body > main > article.article-body > p` (timeToFirstByte 16ms, elementRenderDelay 140ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 291ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 219ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 187ms (tercero)
  - Best Practices no pasa: Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2986, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 80 y 98 (mediana 89); este valor (87) ya se había visto.
- articulo-presente-simple: LCP 2189ms en `body > main > article.article-body > p` (timeToFirstByte 15ms, elementRenderDelay 105ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (302ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 289ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 199ms (tercero); connect.facebook.net/signals/config/2182739922655837 145ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3093, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 82 y 98 (mediana 89.5); este valor (91) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 2177ms en `body > main > article.article-body > p` (timeToFirstByte 104ms, elementRenderDelay 108ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 271ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 207ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 160ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2972, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (92) ya se había visto.
- miembros: LCP 1212ms en `main > div#gate > div > h1` (timeToFirstByte 161ms, elementRenderDelay 189ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 294ms (tercero); connect.facebook.net/en_US/fbevents.js 292ms (tercero); accounts.google.com/gsi/button 227ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3077, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 67 y 93 (mediana 81.5); este valor (78) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 82 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
