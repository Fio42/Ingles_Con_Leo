# SITE HEALTH — 2026-11-28

🔴 Críticos: 2
🟠 Importantes: 1
🟡 Mejoras: 0
🟢 Páginas sin problemas: 80 de 82

## Las 3 cosas que más conviene revisar

🔴 https://inglesconleo.com/glosario/was-vs-were/ 🆕 NUEVO
Responde HTTP 503.
Impacto: Visitantes y Google encuentran un error en vez de contenido.
Acción: Arreglar o quitar los enlaces hacia esta URL.

🔴 https://inglesconleo.com/glosario/was-vs-were/ 🆕 NUEVO
Está en sitemap.xml pero responde HTTP 503.
Impacto: Google gasta rastreo en una URL rota que además está "recomendada" por ti mismo.
Acción: Quitarla del sitemap o arreglar la página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.

## Críticos + Importantes (todos)

🔴 https://inglesconleo.com/glosario/was-vs-were/ 🆕 NUEVO
Responde HTTP 503.
Impacto: Visitantes y Google encuentran un error en vez de contenido.
Acción: Arreglar o quitar los enlaces hacia esta URL.

🔴 https://inglesconleo.com/glosario/was-vs-were/ 🆕 NUEVO
Está en sitemap.xml pero responde HTTP 503.
Impacto: Google gasta rastreo en una URL rota que además está "recomendada" por ti mismo.
Acción: Quitarla del sitemap o arreglar la página.

🟠 https://inglesconleo.com/miembros.html
Lighthouse Best Practices = 77/100.
Impacto: Hay margen claro de mejora.
Acción: Revisar el detalle del reporte de Lighthouse para esta página.


<details>
<summary>🟡 Mejoras recomendables (click para expandir)</summary>

Ninguna.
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
| Home | 95/100 | 100/100 | 97/100 | 100/100 | 1337ms | 0.039 | 263ms |
| Práctica (gratis) | 83/100 | 100/100 | 90/100 | 100/100 | 1277ms | 0.235 | 247ms |
| Artículos (índice) | 96/100 | 100/100 | 92/100 | 100/100 | 1130ms | 0.003 | 229ms |
| Artículo: verbo to be | 89/100 | 100/100 | 97/100 | 95/100 | 1148ms | 0.004 | 429ms |
| Artículo: presente simple | 87/100 | 100/100 | 97/100 | 100/100 | 2722ms | 0.022 | 257ms |
| Artículo: cómo aprender desde cero | 94/100 | 100/100 | 97/100 | 100/100 | 1126ms | 0.002 | 290ms |
| Miembros (landing de pago) | 82/100 | 100/100 | 96/100 | 77/100 | 2128ms | 0.151 | 352ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1337ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 48ms, elementRenderDelay 131ms)
  - Bloquean el render: inglesconleo.com/tema.js (nullms); inglesconleo.com/style.css (326ms); inglesconleo.com/inicio.css (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 165ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 94ms (tercero); fonts.googleapis.com/css2 92ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3883, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 46 y 98 (mediana 88.5); este valor (95) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- practica: LCP 1277ms en `main#practicaMain > section.page-hero > div.wrap > h1` (timeToFirstByte 48ms, elementRenderDelay 153ms)
  - Bloquean el render: inglesconleo.com/style.css (324ms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 167ms (tercero); fonts.googleapis.com/css2 106ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 98ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3863, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 53 y 98 (mediana 88); este valor (83) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulos: LCP 1130ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 56ms, elementRenderDelay 131ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (166ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 185ms (tercero); img.youtube.com/vi/fhbmGfsFAwY/hqdefault.jpg 128ms (tercero); img.youtube.com/vi/JPq1KBBsbtI/hqdefault.jpg 126ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 4004, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 54 y 98 (mediana 92); este valor (96) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-verbo-to-be: LCP 1148ms en `body > main > article.article-body > p` (timeToFirstByte 108ms, elementRenderDelay 169ms)
  - Bloquean el render: inglesconleo.com/video-guia.css (nullms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/tema.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 368ms (tercero); www.googletagmanager.com/gtag/js 182ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 148ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3976, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 78 y 98 (mediana 89); este valor (89) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-presente-simple: LCP 2722ms en `body > main > article.article-body > p` (timeToFirstByte 38ms, elementRenderDelay 152ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (160ms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/academia-lanzamiento.js (nullms)
  - Peticiones más lentas: www.googletagmanager.com/gtag/js 174ms (tercero); iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 131ms (tercero); fonts.googleapis.com/css2 98ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3666, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 82 y 98 (mediana 89.5); este valor (87) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- articulo-como-aprender-desde-cero: LCP 1126ms en `body > main > article.article-body > p` (timeToFirstByte 101ms, elementRenderDelay 121ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (330ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 190ms (tercero); www.googletagmanager.com/gtag/js 155ms (tercero); xd-f1cf3d4fdb19408ea770fc6f80817dcb.ecs.us-east-1.on.aws/events 126ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3900, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 76 y 98 (mediana 89); este valor (94) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).
- miembros: LCP 2128ms en `main > div#gate > div > h1` (timeToFirstByte 119ms, elementRenderDelay 180ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (nullms); inglesconleo.com/error-monitor.js (167ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: accounts.google.com/gsi/button 179ms (tercero); m.stripe.com/6 176ms (tercero); www.googletagmanager.com/gtag/js 169ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (2); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3800, Lighthouse 13.6.0
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 67 y 93 (mediana 80.5); este valor (82) ya se había visto. La máquina de medición fue distinta a la habitual (benchmarkIndex).

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 82 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
