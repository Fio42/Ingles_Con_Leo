# SITE HEALTH — 2026-12-25

🔴 Críticos: 0
🟠 Importantes: 2
🟡 Mejoras: 3
🟢 Páginas sin problemas: 99 de 102

## Las 3 cosas que más conviene revisar

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 73/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🟠 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance = 73/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

🟡 https://inglesconleo.com/articulo-verbo-to-be.html 🆕 NUEVO
Lighthouse Performance bajó de 91 a 80 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (80) ya se había visto.
Acción: No tocar nada todavía: esperar la siguiente corrida (mañana).

🟡 https://inglesconleo.com/miembros.html 🆕 NUEVO
Lighthouse Performance bajó de 86 a 73 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (73) ya se había visto.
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
| Home | 91/100 | 100/100 | 100/100 | 100/100 | 1405ms | 0.008 | 372ms |
| Práctica (gratis) | 84/100 | 100/100 | 99/100 | 100/100 | 2106ms | 0.000 | 508ms |
| Artículos (índice) | 91/100 | 100/100 | 96/100 | 100/100 | 1410ms | 0.000 | 381ms |
| Artículo: verbo to be | 80/100 | 100/100 | 100/100 | 95/100 | 1928ms | 0.001 | 761ms |
| Artículo: presente simple | 87/100 | 100/100 | 100/100 | 100/100 | 1929ms | 0.009 | 449ms |
| Artículo: cómo aprender desde cero | 87/100 | 100/100 | 100/100 | 100/100 | 1256ms | 0.000 | 495ms |
| Miembros (landing de pago) | 73/100 | 100/100 | 100/100 | 77/100 | 1453ms | 0.173 | 772ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1405ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 14ms, elementRenderDelay 184ms)
  - Bloquean el render: inglesconleo.com/style.css (303ms); inglesconleo.com/inicio.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 106ms (tercero); connect.facebook.net/en_US/fbevents.js 102ms (tercero); www.facebook.com/tr/ 77ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2313, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92); este valor (91) ya se había visto.
- practica: LCP 2106ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 109ms, elementRenderDelay 229ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/v2/v3-ui.css (304ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: inglesconleo.com/data.js 233ms; inglesconleo.com/assets/libro/libro-ejemplo-error.webp 147ms; inglesconleo.com/v2/v2-init.js 133ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2267, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88); este valor (84) ya se había visto.
- articulos: LCP 1410ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 133ms, elementRenderDelay 127ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (152ms); inglesconleo.com/style.css (303ms)
  - Peticiones más lentas: inglesconleo.com/articulos.html 132ms; img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 122ms (tercero); img.youtube.com/vi/IyPbbyuz1ho/hqdefault.jpg 122ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2482, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 98 (mediana 92.5); este valor (91) ya se había visto.
- articulo-verbo-to-be: LCP 1928ms en `body > main > article.article-body > p` (timeToFirstByte 17ms, elementRenderDelay 262ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 233ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 109ms (tercero); inglesconleo.com/meta-pixel.js 98ms
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2468, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 88); este valor (80) ya se había visto.
- articulo-presente-simple: LCP 1929ms en `body > main > article.article-body > p` (timeToFirstByte 15ms, elementRenderDelay 203ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (315ms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 294ms (tercero); connect.facebook.net/signals/config/2182739922655837 129ms (tercero); inglesconleo.com/meta-pixel.js 105ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2461, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 92); este valor (87) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1256ms en `body > main > article.article-body > p` (timeToFirstByte 65ms, elementRenderDelay 161ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 192ms (tercero); inglesconleo.com/article-quiz.js 157ms; connect.facebook.net/en_US/fbevents.js 97ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2455, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (87) ya se había visto.
- miembros: LCP 1453ms en `main > div#gate > div > h1` (timeToFirstByte 16ms, elementRenderDelay 184ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/v2/v2-init.js (152ms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: m.stripe.com/6 203ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 128ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 124ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 2447, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (73) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
