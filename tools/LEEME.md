# Herramientas del repositorio
Se corren en la copia de la nube, nunca en la carpeta de Leo. Las pruebas con navegador necesitan `NODE_PATH` con Playwright (`tools/publicar.js` lo busca solo en `/tmp/pw/node_modules`).

| Para | Comando |
|---|---|
| Encontrar dónde está algo sin leer `app.js` entero | `node tools/mapa/mapa.js buscar "texto"` · `ver función` · `archivo app.js` · `usa función`; resumen en `tools/mapa/MAPA_CODIGO.md` |
| Revisar y simular una publicación | `node tools/publicar.js` |
| Publicar | `node tools/publicar.js publicar "qué cambia"` (`--nuevos a.js,b.html` para archivos nuevos) |
| Deshacer una publicación | `node tools/publicar.js revertir <commit>` simula; con `publicar` al final, la deshace |
| Saber si ya se desplegó | `node tools/publicar.js estado` |
| Pruebas por área | `node tools/tests/correr.js riso` (o academia, articulos, practica, seguridad, pagos) |
| Cifras del negocio | `tools/metricas/consultas.sql`, por bloques; experimentos en `tools/experimentos/lecturas.sql` |
| Riso | `tools/riso/RISO_MOTOR.md` |
| Artículo nuevo | `tools/articulos/nuevo_articulo.py` y sus `fuentes/` |

`publicar.js` se detiene ante archivos de pagos, precios, claves, `private/`, errores o pruebas con fallos, y pide autorización escrita de Leo para cambios de SEO en páginas existentes, borrados, archivos de Supabase y el interruptor de la academia. No despliega funciones ni aplica migraciones. Si se detiene, no se busca otro camino: se le dice a Leo qué falta autorizar.
