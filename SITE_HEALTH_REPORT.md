# SITE HEALTH — 2027-01-01

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 2
🟢 Páginas sin problemas: 100 de 103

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

🟡 https://inglesconleo.com/ingles-para-camioneros.html 🆕 NUEVO
No se encontró ningún enlace interno hacia esta página durante el rastreo.
Impacto: Si nada del sitio la enlaza, ni Google ni las personas la encuentran fácil (dependen 100% del sitemap).
Acción: Enlazarla desde alguna página relacionada (por ejemplo articulos.html u otro artículo).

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
| Home | 99/100 | 100/100 | 100/100 | 100/100 | 1428ms | 0.008 | 91ms |
| Práctica (gratis) | 89/100 | 100/100 | 99/100 | 100/100 | 2901ms | 0.000 | 115ms |
| Artículos (índice) | 94/100 | 100/100 | 96/100 | 100/100 | 2376ms | 0.006 | 129ms |
| Artículo: verbo to be | 97/100 | 100/100 | 100/100 | 95/100 | 1086ms | 0.007 | 196ms |
| Artículo: presente simple | 93/100 | 100/100 | 100/100 | 100/100 | 2371ms | 0.009 | 172ms |
| Artículo: cómo aprender desde cero | 98/100 | 100/100 | 100/100 | 100/100 | 1091ms | 0.000 | 166ms |
| Miembros (landing de pago) | 86/100 | 100/100 | 100/100 | 77/100 | 2074ms | 0.168 | 222ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1428ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 33ms, elementRenderDelay 134ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (158ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (315ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 265ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 200ms (tercero); connect.facebook.net/signals/config/2182739922655837 190ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4209, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 99 (mediana 93); este valor (99) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 2901ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 53ms, elementRenderDelay 127ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (319ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 247ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 194ms (tercero); www.facebook.com/tr/ 127ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4219, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (89) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 2376ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 33ms, elementRenderDelay 106ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (312ms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 254ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 193ms (tercero); www.facebook.com/tr/ 137ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4405, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 83 y 99 (mediana 92); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 1086ms en `body > main > article.article-body > p` (timeToFirstByte 29ms, elementRenderDelay 101ms)
  - Bloquean el render: inglesconleo.com/style.css (313ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 264ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 206ms (tercero); connect.facebook.net/signals/config/2182739922655837 172ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4497, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 95 (mediana 87); este valor (97) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 2371ms en `body > main > article.article-body > p` (timeToFirstByte 33ms, elementRenderDelay 73ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 267ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 195ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 193ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4386, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 93); este valor (93) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1091ms en `body > main > article.article-body > p` (timeToFirstByte 30ms, elementRenderDelay 96ms)
  - Bloquean el render: inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 253ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 209ms (tercero); www.facebook.com/tr/ 202ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4073, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 97 (mediana 93); este valor (98) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 2074ms en `main > div#gate > div > h1` (timeToFirstByte 129ms, elementRenderDelay 211ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (312ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 255ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 215ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 143ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4237, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 90 (mediana 82); este valor (86) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 103 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
