# SITE HEALTH — 2026-12-13

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 4
🟢 Páginas sin problemas: 88 de 92

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 69/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 69/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 97 a 82 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (82) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/articulos.html 🆕 NUEVO
Lighthouse Performance bajó de 98 a 84 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 87 y 98 (mediana 93); este valor (84) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance bajó de 83 a 69 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81.5); este valor (69) ya se había visto.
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
| Home | 89/100 | 100/100 | 100/100 | 100/100 | 1437ms | 0.008 | 413ms |
| Práctica (gratis) | 82/100 | 100/100 | 99/100 | 100/100 | 2202ms | 0.000 | 567ms |
| Artículos (índice) | 84/100 | 100/100 | 96/100 | 100/100 | 2404ms | 0.000 | 439ms |
| Artículo: verbo to be | 82/100 | 100/100 | 100/100 | 95/100 | 1140ms | 0.001 | 737ms |
| Artículo: presente simple | 86/100 | 100/100 | 100/100 | 100/100 | 1081ms | 0.009 | 541ms |
| Artículo: cómo aprender desde cero | 87/100 | 100/100 | 100/100 | 100/100 | 1081ms | 0.000 | 508ms |
| Miembros (landing de pago) | 69/100 | 100/100 | 100/100 | 77/100 | 1484ms | 0.192 | 972ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1437ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 29ms, elementRenderDelay 204ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (155ms); inglesconleo.com/inicio.css (nullms); inglesconleo.com/style.css (311ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 276ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 202ms (tercero); connect.facebook.net/signals/config/2182739922655837 138ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2400, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 90); este valor (89) ya se había visto.
- practica: LCP 2202ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 129ms, elementRenderDelay 280ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v3-ui.css (306ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 251ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 199ms (tercero); inglesconleo.com/data.js 152ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2462, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (82) ya se había visto.
- articulos: LCP 2404ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 27ms, elementRenderDelay 250ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 253ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 231ms (tercero); www.facebook.com/tr/ 132ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2466, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 87 y 98 (mediana 93); este valor (84) ya se había visto.
- articulo-verbo-to-be: LCP 1140ms en `body > main > article.article-body > p` (timeToFirstByte 129ms, elementRenderDelay 234ms)
  - Bloquean el render: inglesconleo.com/video-guia.css (nullms); inglesconleo.com/style.css (311ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 662ms (tercero); connect.facebook.net/en_US/fbevents.js 293ms (tercero); googleads.g.doubleclick.net/pagead/id 220ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2464, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (82) ya se había visto.
- articulo-presente-simple: LCP 1081ms en `body > main > article.article-body > p` (timeToFirstByte 50ms, elementRenderDelay 125ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (310ms)
  - Peticiones más lentas: xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 285ms (tercero); connect.facebook.net/en_US/fbevents.js 251ms (tercero); connect.facebook.net/signals/config/2182739922655837 128ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2460, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92); este valor (86) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1081ms en `body > main > article.article-body > p` (timeToFirstByte 28ms, elementRenderDelay 140ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (311ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 253ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 200ms (tercero); connect.facebook.net/signals/config/2182739922655837 125ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2462, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (87) ya se había visto.
- miembros: LCP 1484ms en `main > div#gate > div > h1` (timeToFirstByte 27ms, elementRenderDelay 197ms)
  - Bloquean el render: inglesconleo.com/style.css (308ms); inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 253ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 198ms (tercero); accounts.google.com/gsi/button 149ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2482, Lighthouse 13.8.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 71 y 93 (mediana 81.5); este valor (69) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 92 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
