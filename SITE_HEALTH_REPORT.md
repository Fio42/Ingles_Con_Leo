# SITE HEALTH — 2026-12-02

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 1
🟢 Páginas sin problemas: 81 de 83

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html
Lighthouse Performance = 74/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html
Lighthouse Performance = 74/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/app.html 🆕 NUEVO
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
| Home | 89/100 | 100/100 | 97/100 | 100/100 | 1277ms | 0.043 | 414ms |
| Práctica (gratis) | 83/100 | 100/100 | 91/100 | 100/100 | 2115ms | 0.002 | 540ms |
| Artículos (índice) | 87/100 | 100/100 | 92/100 | 100/100 | 2189ms | 0.003 | 399ms |
| Artículo: verbo to be | 82/100 | 100/100 | 97/100 | 95/100 | 1119ms | 0.004 | 715ms |
| Artículo: presente simple | 89/100 | 100/100 | 97/100 | 100/100 | 1079ms | 0.022 | 461ms |
| Artículo: cómo aprender desde cero | 87/100 | 100/100 | 97/100 | 100/100 | 1894ms | 0.002 | 498ms |
| Miembros (landing de pago) | 74/100 | 100/100 | 97/100 | 77/100 | 1259ms | 0.173 | 705ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1277ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 31ms, elementRenderDelay 211ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/error-monitor.js (155ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 247ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 199ms (tercero); connect.facebook.net/signals/config/2182739922655837 126ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2438, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 89); este valor (89) ya se había visto.
- practica: LCP 2115ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 30ms, elementRenderDelay 186ms)
  - Bloquean el render: inglesconleo.com/style.css (311ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (155ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 246ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 217ms (tercero); www.facebook.com/tr/ 133ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2557, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 60 y 98 (mediana 88); este valor (83) ya se había visto.
- articulos: LCP 2189ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 160ms, elementRenderDelay 230ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (155ms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 246ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 194ms (tercero); inglesconleo.com/articulos.html 160ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2560, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 65 y 98 (mediana 92); este valor (87) ya se había visto.
- articulo-verbo-to-be: LCP 1119ms en `body > main > article.article-body > p` (timeToFirstByte 27ms, elementRenderDelay 158ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/video-guia.css (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 257ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 238ms (tercero); connect.facebook.net/signals/config/2182739922655837 127ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2547, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89); este valor (82) ya se había visto.
- articulo-presente-simple: LCP 1079ms en `body > main > article.article-body > p` (timeToFirstByte 125ms, elementRenderDelay 107ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 245ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 198ms (tercero); connect.facebook.net/signals/config/2182739922655837 125ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2567, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 82 y 98 (mediana 90.5); este valor (89) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1894ms en `body > main > article.article-body > p` (timeToFirstByte 25ms, elementRenderDelay 111ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 248ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 195ms (tercero); connect.facebook.net/signals/config/2182739922655837 126ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2561, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 89.5); este valor (87) ya se había visto.
- miembros: LCP 1259ms en `main > div#gate > div > h1` (timeToFirstByte 132ms, elementRenderDelay 261ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 249ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 198ms (tercero); accounts.google.com/gsi/button 177ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2564, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 67 y 93 (mediana 81.5); este valor (74) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 83 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
