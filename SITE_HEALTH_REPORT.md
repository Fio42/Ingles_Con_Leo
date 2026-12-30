# SITE HEALTH — 2026-12-30

🔴 Críticos: 0
🟠 Importantes: 1
🟡 Mejoras: 2
🟢 Páginas sin problemas: 99 de 102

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

🟡 https://inglesconleo.com/practica.html 🆕 NUEVO
Lighthouse Performance bajó de 92 a 81 desde la última corrida.
Impacto: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (81) ya se había visto.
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
| Home | 93/100 | 100/100 | 100/100 | 100/100 | 1399ms | 0.136 | 125ms |
| Práctica (gratis) | 81/100 | 100/100 | 99/100 | 100/100 | 3462ms | 0.006 | 192ms |
| Artículos (índice) | 92/100 | 100/100 | 96/100 | 100/100 | 2354ms | 0.000 | 183ms |
| Artículo: verbo to be | 92/100 | 100/100 | 100/100 | 95/100 | 1064ms | 0.001 | 339ms |
| Artículo: presente simple | 93/100 | 100/100 | 100/100 | 100/100 | 2318ms | 0.009 | 180ms |
| Artículo: cómo aprender desde cero | 97/100 | 100/100 | 100/100 | 100/100 | 1074ms | 0.006 | 192ms |
| Miembros (landing de pago) | 86/100 | 100/100 | 100/100 | 77/100 | 2037ms | 0.167 | 232ms |

### Detalle de rendimiento (qué retrasa cada página)

- home: LCP 1399ms en `section.hm-hero > div.wrap > div.hm-hero-copy > h1` (timeToFirstByte 17ms, elementRenderDelay 135ms)
  - Bloquean el render: inglesconleo.com/tema.js (152ms); inglesconleo.com/academia-lanzamiento.js (nullms); inglesconleo.com/style.css (304ms)
  - Peticiones más lentas: connect.facebook.net/en_US/fbevents.js 150ms (tercero); www.googletagmanager.com/gtag/js 95ms (tercero); connect.facebook.net/signals/config/2182739922655837 74ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3370, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 93); este valor (93) ya se había visto.
- practica: LCP 3462ms en `main#practicaMain > section.page-hero > div.wrap > p#practicaLead` (timeToFirstByte 17ms, elementRenderDelay 171ms)
  - Bloquean el render: inglesconleo.com/v2/v2-gratis.css (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: inglesconleo.com/site.webmanifest 373ms; inglesconleo.com/assets/libro/libro-portada.webp 133ms; inglesconleo.com/chatbot.css 92ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3523, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 77 y 98 (mediana 88.5); este valor (81) ya se había visto.
- articulos: LCP 2354ms en `div.wrap > a.article-featured > div.article-featured-body > p` (timeToFirstByte 26ms, elementRenderDelay 202ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (306ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: inglesconleo.com/chatbot.js 182ms; inglesconleo.com/site.webmanifest 99ms; inglesconleo.com/riso/img/riso-neutro.webp 95ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3360, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 83 y 98 (mediana 92.5); este valor (92) ya se había visto.
- articulo-verbo-to-be: LCP 1064ms en `body > main > article.article-body > p` (timeToFirstByte 17ms, elementRenderDelay 102ms)
  - Bloquean el render: inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/video-guia.css (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 339ms (tercero); www.youtube.com/embed/HBq0uVtB4VA 89ms (tercero); www.googletagmanager.com/gtag/js 79ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (1); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3407, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 87); este valor (92) ya se había visto.
- articulo-presente-simple: LCP 2318ms en `body > main > article.article-body > p` (timeToFirstByte 24ms, elementRenderDelay 118ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/error-monitor.js (nullms); inglesconleo.com/style.css (305ms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 312ms (tercero); www.googletagmanager.com/gtag/js 83ms (tercero); fonts.googleapis.com/css2 54ms (tercero)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3340, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 84 y 97 (mediana 93); este valor (93) ya se había visto.
- articulo-como-aprender-desde-cero: LCP 1074ms en `body > main > article.article-body > p` (timeToFirstByte 106ms, elementRenderDelay 87ms)
  - Bloquean el render: inglesconleo.com/meta-pixel.js (nullms); inglesconleo.com/style.css (307ms); inglesconleo.com/error-monitor.js (nullms)
  - Peticiones más lentas: iviksyhzhiygkuaojply.supabase.co/rest/v1/article_comments 308ms (tercero); www.facebook.com/tr/ 153ms (tercero); inglesconleo.com/articulo-como-aprender-ingles-desde-cero.html 105ms
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3367, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 79 y 98 (mediana 92.5); este valor (97) ya se había visto.
- miembros: LCP 2037ms en `main > div#gate > div > h1` (timeToFirstByte 51ms, elementRenderDelay 173ms)
  - Bloquean el render: inglesconleo.com/v2/v2-init.js (152ms); inglesconleo.com/style.css (304ms); inglesconleo.com/meta-pixel.js (nullms)
  - Peticiones más lentas: m.stripe.com/6 261ms (tercero); iviksyhzhiygkuaojply.supabase.co/functions/v1/stripe-checkout 153ms (tercero); accounts.google.com/gsi/button 114ms (tercero)
  - Best Practices no pasa: Uses third-party cookies (2); Missing source maps for large first-party JavaScript (1); Issues were logged in the `Issues` panel in Chrome Devtools (1)
  - Condiciones: mobile, simulate, CPU x4, RTT 150ms, benchmark 3484, Lighthouse 13.9.1
  - Variación: Probable ruido de medición: en las últimas 40 corridas osciló entre 69 y 91 (mediana 82); este valor (86) ya se había visto.

El historial completo está en tools/site-health/lighthouse-history.json.

---
Auditado: 160 URLs visitadas, 102 páginas públicas conocidas. Generado automáticamente por tools/site-health/audit.js, no editar a mano (se sobreescribe en cada corrida).
