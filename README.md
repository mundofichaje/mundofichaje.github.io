# Mundo Fichaje — web del mercado

Web estática gratuita del canal **Mundo Fichaje**: rumores, oficiales, altas, bajas y cesiones del mercado de fichajes, cada movimiento con su estado y su fuente. Interfaz en 7 idiomas (español, inglés, francés, alemán, catalán, italiano y chino) y franja de escudos de ligas/equipos bajo la cabecera.

## Archivos

- `index.html` — estructura de la página.
- `styles.css` — tema claro en blanco tipo periódico deportivo (corrección de Jose 2026-12-29; el bloque final del archivo pisa el tema oscuro anterior), responsive para móvil.
- `app.js` — carga los datos, pinta tarjetas, filtros, buscador, cinta de última hora, cuenta atrás, selector de idiomas (7) y franja de escudos.
- `escudos.js` — escudos 2026-27 de las 5 ligas y sus 96 equipos (URLs de Wikipedia/Wikimedia, iniciales y colores de fallback, nombre de búsqueda en los datos).
- `consentimiento.js` — banner de consentimiento de cookies y carga de la publicidad: ningún script de Adsterra se inyecta hasta que el visitante acepta (elección en `localStorage`, cambiable desde «Configurar cookies» en el pie).
- `data/movimientos.json` — **los datos** del mercado. Cambia en cada ronda.
- `data/equipos.json` — equipaciones 2026-27 (primera/segunda/tercera: colores de camiseta, pantalón y medias) y lesionados con fuente de los 96 equipos (ver sección «Equipos»).
- `data/clasificaciones.json` — clasificación de cada liga (posición, PJ, G, E, P, GF, GC, DG, puntos, zona) con fecha y fuente.
- `data/calendarios.json` — mapeo ESPN de los 96 equipos y calendario completo 2026-27 (resultados y próximos); lo refresca `actualizar_calendarios.py`.
- `data/historial-equipos.json` — historial acumulado de noticias por equipo; lo alimenta `actualizar_historial.py` sin duplicar.
- `directo.js` — marcador en directo, retransmisión minuto a minuto y alineaciones en la ficha, consultando ESPN desde el navegador del visitante solo en ventana de partido.
- `actualizar_datos.py` — validador del JSON y de las páginas estáticas antes de publicar.
- `generar_paginas.py` — generador SEO: páginas estáticas por noticia y club en los 7 idiomas, `sitemap.xml` y `robots.txt` (ver sección SEO).
- `estatico.js` — script mínimo de las páginas estáticas (idioma + caducidad del cartel ÚLTIMA HORA); el texto no depende de JS.
- `noticia/`, `club/`, `clasificacion/`, `en/`, `fr/`, `de/`, `ca/`, `it/`, `zh/` — páginas generadas; no editar a mano, se regeneran desde los datos.

## Cómo se actualiza (automático)

La actualización la hace **Muse por cron** en las rondas automáticas diurnas: busca las novedades del mercado, verifica cada movimiento en su fuente y reescribe `data/movimientos.json` con el mismo formato, actualizando el campo `actualizado`. Después, **siempre en este orden**: `python3 generar_paginas.py` (regenera páginas estáticas SEO + sitemap + robots), `python3 actualizar_datos.py` (valida datos y que exista página por cada noticia/club; `--sin-paginas` valida solo los datos antes de generar) y publicación del snapshot de texto a GitHub; GitHub Pages republica solo en 1-2 minutos. Jose no tiene que tocar nada.

Reglas de datos:

- `estado` solo puede ser `Oficial` (anunciado por un club), `Muy cerca` (acuerdo cerrado a falta de reconocimiento/anuncio) o `Rumor` (publicado por un medio).
- Cada movimiento lleva `jugador`, `desde`, `hacia`, `tipo` (Fichaje, Cesión, Salida, Renovación), `liga`, `fecha` (AAAA-MM-DD), `detalle`, `fuente` y `url` de la noticia.
- **Multilingüe (obligatorio):** cada movimiento lleva además `detalle_i18n` con el `detalle` traducido a `en`, `fr`, `de`, `ca`, `it` y `zh` (nombres propios, clubes y cifras intactos). `app.js` usa `detalle_i18n[idioma]` y, si falta, el `detalle` en español. El validador rechaza movimientos sin las 6 traducciones: al añadir o editar un movimiento, traducir su detalle en el mismo cambio. La interfaz (filtros, estados, tipos, pie, banner de cookies…) se traduce desde el diccionario `I18N` de `app.js` y `TEXTOS` de `consentimiento.js`; el idioma elegido se guarda en `localStorage` (`mf-idioma`) y la primera visita se detecta del navegador.
- Nada de inventar: si no hay fuente enlazable, no entra.

## Desplegar en GitHub Pages (gratis)

Dirección pública: **https://mundofichaje.github.io/** (organización `mundofichaje`, repositorio público `mundofichaje.github.io`, rama `main`, raíz). La antigua `https://webchami-maker.github.io/mundo-fichaje/` queda como respaldo; no se actualiza ni se borra sin decisión expresa de Jose.

1. Subir todo el contenido de esta carpeta a la raíz del repositorio `mundofichaje/mundofichaje.github.io` (rama `main`). Los JPG binarios no viajan por el conector: las fotos se sirven incrustadas en `img-data.js` y los dípticos como SVG con JPEG incrustado en `img/jugadores/`.
2. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / (root)** y guardar.
3. En 1-2 minutos la web estará en `https://mundofichaje.github.io/`.
4. Cada actualización del JSON que se suba a `main` se publica sola. El `?v=timestamp` de `app.js` evita que el navegador sirva datos viejos de caché.
5. **Adsterra:** Jose actualizó el dominio a `mundofichaje.github.io` y pasó códigos nuevos para ese dominio (nativo + 728x90 + 320x50), ya instalados en `consentimiento.js` con el mismo sistema de consentimiento previo.

## Probar en local

```bash
cd mundo-fichaje-web
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Fotos de jugadores (regla obligatoria)

Cada noticia lleva la foto del jugador del que se habla. Regla para todas las actualizaciones automáticas:

- Solo fotos con **licencia libre verificable en Wikimedia Commons**: CC0, CC BY o CC BY-SA (cualquier versión). Nada NC, nada ND, nada de fotos de prensa, clubes, agencias o redes sociales, aunque salgan en Google Imágenes.
- Verificar identidad y licencia vía API de Commons (`imageinfo` + `extmetadata`: `LicenseShortName` y `Artist`) antes de descargar. Descargar a `img/jugadores/<jugador>.jpg` (máx. 640 px de ancho).
- En el JSON, cada movimiento lleva `foto`, `foto_autor`, `foto_licencia` y `foto_fuente` (URL de la ficha en Commons). La tarjeta muestra el crédito pequeño enlazado a la ficha.
   - Si no hay foto libre del jugador o del enfrentamiento exacto, usar un díptico de dos fotografías reales de partido con licencia libre: club de origen a la izquierda y club de destino a la derecha, equipaciones reconocibles y acción cuando sea posible. Guardar el JPEG en `img/jugadores/<slug>-partido.jpg` y servirlo como `<slug>-partido.svg` con el JPEG incrustado (el conector de GitHub solo sube texto). Rellenar `foto_autor` y `foto_licencia` con ambos créditos separados por ` / `, `foto_fuente` con la ficha de Commons de origen y `foto_fuente2` con la de destino. Nunca imagen generada, ilustración, foto de prensa/agencia ni espejo para evadir derechos.
- Preferir siempre foto **en partido/acción** frente a retrato de acto oficial o rueda de prensa, si existe en Commons con licencia libre e identidad clara. Al cambiar una foto, actualizar `foto_autor`, `foto_licencia` y `foto_fuente`, y regenerar `img-data.js` (base64 de las fotos con licencia; las composiciones SVG no van incrustadas).
- Cada tarjeta muestra la banda de traspaso con el **escudo real** del club de origen → flecha → escudo y nombre del destino (verde oficial, ámbar muy cerca, azul/gris rumor; corrección de Jose 2026-12-30). El círculo con iniciales y color aproximado queda solo como fallback si la imagen no carga o el club no tiene escudo en `escudos.js` (p. ej. «Destino por concretar»). Los clubes nuevos se añaden a `escudos.js` (equipos de las 5 ligas o clave `externos`, con `alias` si en los datos se nombra distinto, p. ej. Estrasburgo = RC Strasbourg) y, para el fallback, al mapa `CLUBES` de `app.js`; si no están, se genera un color automático.

## Escudos de ligas y equipos

El equipo se representa con su escudo en toda la web (Jose, 2026-12-30): banda origen→destino de tarjetas y artículos (SPA y estáticos, disco blanco consistente, escudo sin deformar con `object-fit:contain`, `alt` con el nombre del equipo) y escudo pequeño junto al nombre en clasificación, calendario, directo (marcador, próximo partido y alineaciones), historial, noticias/altas/bajas de la ficha y relacionadas. Los clubes de fuera de las 5 ligas que aparecen en noticias llevan su escudo en la clave `externos` de `escudos.js` (Corinthians, Trabzonspor, Benfica, Fenerbahçe, Oporto, Sporting CP, PSV, Al Hilal, River Plate, Real Oviedo, Eldense, Hertha, Saint-Étienne, Stade de Reims, Eibar, Córdoba, Cambuur, Dinamo de Moscú, Krasnodar, Burnley y West Ham, desde la ficha de Wikipedia de cada club); si un club nuevo no está, entra con iniciales hasta añadir su escudo a `externos`.

Bajo la cabecera hay una franja de escudos: con «Todas las ligas» muestra cinco botones grandes donde el logotipo de cada liga (LaLiga, Premier League, Serie A, Bundesliga, Ligue 1) llena el botón entero sobre fondo claro teñido con el color de la liga (clic = elegir esa liga; nombre accesible vía aria-label); al seleccionar una liga aparecen los escudos de todos sus equipos 2026-27 (20/20/20/18/18) y el clic en un escudo filtra por ese club (rellena el buscador con el nombre usado en los datos). Las imágenes salen de la ficha (infobox) de cada club/liga en Wikipedia vía API y se sirven desde `thumb.wikimedia.org`; están en `escudos.js` con nombre, liga, URL, término de búsqueda, iniciales y colores. Uso solo identificativo/editorial: los escudos pertenecen a sus clubes/ligas, sin afiliación, y nunca como logo propio de la web. Si una imagen no carga, se muestra un círculo con iniciales y colores del club. Al cambiar de temporada, actualizar la lista de equipos de `escudos.js` (y verificar por HTTP que las URLs responden).

## Publicidad (Adsterra, activa)

Tres huecos marcados «Publicidad»: cabecera y pie con banner responsive (728x90 en pantallas anchas, 320x50 en móvil; carga condicional por ancho e iframes `srcdoc` aislados para que `atOptions` no choque entre huecos) y banner nativo una sola vez entre las 6 primeras tarjetas y el resto (`app.js` pinta dos rejillas para no recrearlo al filtrar). **Consentimiento previo obligatorio:** ningún script de Adsterra está en el HTML ni se carga al abrir la web; `consentimiento.js` muestra un banner discreto abajo (Aceptar / Rechazar, enlace a `cookies.html`), guarda la elección en `localStorage` (`mf-consentimiento-cookies`) y solo inyecta el nativo y los banners si el visitante acepta. Si rechaza, no se carga publicidad y la web funciona igual. La elección se puede cambiar con «Configurar cookies» en el pie (pasar de aceptar a rechazar recarga la página sin anuncios). `privacidad.html` y `cookies.html` informan de ello.

## Fase 2: artículos propios, fichas de club y última hora (2026-12-29)

Cada noticia es un **artículo nuestro**: pinchar la imagen o el titular de una tarjeta abre la vista de artículo `#/noticia/<id>` (compartible, con botón volver, imagen grande con crédito, banda origen→destino, estado, fecha, cuerpo, fuente enlazada al final y hueco publicitario dentro del artículo reutilizando el consentimiento; por seguridad técnica ese hueco usa el banner responsive, porque el nativo de Adsterra admite un solo contenedor por página). Pinchar un escudo de equipo abre su **ficha** `#/club/<slug>`: escudo, liga, fundación, estadio, aforo, ciudad/país y secciones vivas (noticias, altas, bajas, lesionados) alimentadas por los movimientos que mencionan al club, con botón «Ver en el mercado» para volver a portada filtrando por ese club y vuelta a «Todas las ligas». Todo en los 7 idiomas.

Archivos nuevos: `clubes.js` (fichas históricas de los 96 equipos 2026-27 desde Wikipedia/Wikidata, con `fuente` por club; slug = nombre sin acentos en minúsculas con guiones).

### Esquema de datos (obligatorio, lo valida `actualizar_datos.py`)

Cada movimiento lleva, además de los campos de la fase 1:

- `id`: slug único y estable de la historia (p. ej. `ilias-akhomach-valencia`). Es la URL del artículo.
- `articulo`: `{titular, entradilla, cuerpo: [párrafos]}` redactado por nosotros a partir de los hechos conocidos, sin copiar texto de fuentes; la fuente va enlazada al final del artículo (`fuente`/`url`).
- `articulo_i18n`: el mismo artículo en `en`, `fr`, `de`, `ca`, `it` y `zh` (nombres propios y cifras intactos).
- `ultima_hora` (true/false) y `ultima_hora_en` (marca ISO con zona cuando es true): la web muestra el cartel rojo parpadeante «ÚLTIMA HORA» (traducido) en tarjeta y artículo solo si la marca tiene **menos de 3 horas**; pasado ese plazo caduca solo. Marcar solo cambios genuinamente recientes.
- `tipo` admite también `Lesión` para lesionados/problemas de plantilla relevantes con fuente (sección de la ficha de club).

### Regla: sustituir, no acumular

Cada historia/personaje/rumor vive **una sola vez** en los datos. Cuando se mueve (cambia estado, destino, cifra…), se **sustituye el item existente conservando su `id`** y se actualizan `fecha`, `detalle`, artículo, traducciones y `ultima_hora`. Nunca un segundo item para la misma historia: el validador rechaza ids duplicados y dos items con el mismo jugador y tipo.

### Popunder de Adsterra (instalado 2026-12-29)

Jose suministró el código Popunder de Adsterra para `mundofichaje.github.io` y quedó instalado en la constante `POPUNDER` de `consentimiento.js`. Se carga de forma diferida solo si el visitante aceptó las cookies, como máximo **una vez por sesión**, armado para que el clic que lo dispare sea el de la imagen/titular de la noticia en la medida de lo posible, sin bloquear la apertura del artículo.

### Imágenes y vídeos

Solo imágenes libres de derechos: foto del jugador de Wikimedia Commons (CC0/CC BY/CC BY-SA con crédito) o díptico de fotografías reales de partido origen/destino, como en la fase 1. Vídeos de entrenamientos solo si tienen licencia libre verificable con crédito; nada de vídeos de clubes, prensa o YouTube sin licencia clara. A 2026-12-29 no se encontró ninguno verificable, así que la web no lleva vídeos.

## Correcciones de Jose (2026-12-29, tras ver la fase 2)

### Artículos largos con chicha (mínimo obligatorio)

Los artículos de la fase 2 quedaron diminutos (media 161 palabras) y Jose ordenó expandirlos: con un párrafo la gente se va, y hay que retener también el tráfico que llegue desde YouTube. Norma para esta y futuras rondas:

- **Extensión: 600-900 palabras en español** por artículo (entradilla + cuerpo; más si la historia da de sí). `actualizar_datos.py` rechaza artículos de menos de 600 palabras o menos de 6 párrafos, traducciones de menos de 480 palabras (en/fr/de/ca/it) o menos de 900 caracteres (zh): las traducciones deben ser completas y equivalentes, nunca resúmenes.
- **Estructura de retención:** gancho deportivo de apertura → historia del jugador (de dónde viene, trayectoria, momento de forma con datos verificados de la temporada) → contexto de los clubes implicados (qué necesitan, situación deportiva/económica si consta) → la noticia con estado claro y fuente nombrada → qué puede pasar ahora (escenarios, fechas, cláusula/contrato si constan) → cierre con pregunta al lector. Ejemplo de Jose: Germán Valera, ex del Valencia, trayectoria cortada, recalando en el Elche, de los mejores de la temporada, interés del Atlético, y después la noticia.
- **Verificación:** trayectoria, cifras de temporada y contrato se comprueban en fuentes reales antes de escribir; nada inventado y nada copiado literal de la fuente. Si un dato no se puede verificar, se omite o se describe sin cifra. Redacción con la skill `escritura-anti-ia` y hooks deportivos.

### Botones de liga a logo completo y tema blanco

- El logotipo de cada liga **es** el botón entero: llena todo el botón (sin recorte) sobre fondo claro teñido con el color de la liga y franja de acento; en móvil los cinco botones van en una fila tocable. Los escudos de equipo siguen como antes, ajustados al fondo claro.
- **Tema claro:** fondo blanco/casi blanco, tarjetas claras, texto oscuro legible, cabecera clara con el toque rojo de marca. La banda origen→destino y el titular sobre la foto de tarjeta siguen en oscuro porque van encima de la imagen; en el artículo la banda va clara. Estados, cartel ÚLTIMA HORA parpadeante, fichas de club, banner de cookies y huecos publicitarios revisados en el nuevo tema. Sin imágenes generadas.

### Reutilizar al sustituir (última hora sobre artículo existente)

Cuando una noticia cambia y llega la última hora, la noticia nueva **se apoya en el artículo ya creado**: se conserva la historia del jugador, el contexto de clubes y la estructura, y solo se reescribe lo que ha cambiado (gancho de apertura, la novedad, escenarios, fecha/estado y marca de última hora), en español y en las 6 traducciones. Nada de reescribirlo todo desde cero en cada ronda: así el artículo crece con la historia y la ronda automática es rápida. Sigue valiendo sustituir-no-acumular: mismo `id`, un solo item por historia, y el artículo resultante mantiene el mínimo de 600 palabras.

### Imágenes nítidas y de buena calidad (obligatorio)

Jose exige imágenes completamente nítidas. Norma:

- Servir siempre la versión grande de Wikimedia Commons: `foto_url` (miniatura de 1280 px de ancho) y `foto_url_640` para `srcset` en tarjetas; en el artículo manda la de 1280. En dípticos, `foto_url` y `foto_url2` son las dos fotografías reales (origen/destino) en alta resolución, pintadas lado a lado.
- Comprobar las dimensiones reales del original en Commons (`foto_ancho`/`foto_alto`, y `foto_ancho2` en dípticos) antes de publicar. Objetivo: original de **1200 px o más** de ancho. Nada de escalar artificialmente una imagen pequeña para fingir calidad.
- Si no existe foto libre mayor, se usa la mayor disponible y se marca `foto_limitada: true` en el item para que conste; el validador rechaza originales de menos de 1000 px sin esa marca.
- La copia local (`foto`, en `img-data.js` o SVG díptico) queda solo como respaldo si Commons no responde.


## SEO: páginas estáticas por noticia y club (2026-12-29)

Jose preguntó si la web aparece en Google al buscar una noticia. No aparecía: `site:mundofichaje.github.io` sin resultados, sin `robots.txt` ni `sitemap.xml`, y los artículos vivían en hash routing (`#/noticia/<id>`), que Google no indexa como páginas separadas. Solución: `generar_paginas.py` convierte los datos existentes en HTML estático indexable, sin tocar la experiencia de la portada.

### Qué se genera

- **Noticia por idioma:** `/noticia/<id>.html` (español) y `/en/noticia/<id>.html`, `/fr/…`, `/de/…`, `/ca/…`, `/it/…`, `/zh/…` — 37 noticias × 7 = 259 páginas. Contenido completo en el HTML servido (titular, entradilla, cuerpo entero, foto nítida de Commons con alt y crédito, banda origen→destino con enlaces a las fichas de club, estado, fecha, fuente enlazada, noticias relacionadas), sin depender de JS para el texto. Title y meta description propios por noticia e idioma, canonical a sí misma, hreflang entre las 7 versiones + `x-default` al español, Open Graph/Twitter con la foto y JSON-LD `NewsArticle` (headline, datePublished/dateModified, image, author/publisher Mundo Fichaje).
- **Club por idioma:** `/club/<slug>.html` y equivalentes — 96 clubes × 7 = 672 páginas con ficha (fundación, estadio, aforo, ciudad, país), escudo, intro con esos datos y secciones vivas (noticias, altas, bajas, lesionados) enlazando a las noticias estáticas; JSON-LD `SportsTeam`.
- **`sitemap.xml`** con las 934 URLs (portada, privacidad, cookies, noticias y clubes) y `lastmod` desde los datos; **`robots.txt`** permitiendo todo y apuntando al sitemap; `logo.svg` para el publisher de los datos estructurados.
- **Enlaces internos reales:** imagen, titular, «Leer la noticia» y cinta de última hora de la portada enlazan a la página estática en el idioma elegido (el clic sigue abriendo el artículo y el Popunder sigue armado tras consentimiento, máximo una vez por sesión); el escudo de equipo enlaza a su ficha estática; las fichas (SPA y estáticas) enlazan a las noticias estáticas; la portada lleva además una lista `<noscript>` con todas las noticias y clubes para rastreadores sin JS. Las rutas hash `#/noticia/<id>` y `#/club/<slug>` siguen funcionando para enlaces antiguos ya compartidos.
- Las páginas estáticas llevan cabecera con vuelta a portada, selector de idioma (enlaces a las 7 versiones; guardan `mf-idioma`), tema claro, cartel ÚLTIMA HORA parpadeante que caduca a las 3 horas también en estático (`estatico.js`) y los mismos huecos Adsterra con consentimiento previo (banner cabecera/pie + nativo dentro del artículo/ficha; ningún script se carga sin aceptar).

### Flujo obligatorio tras cambiar datos

1. Editar `data/movimientos.json` (sustituir, no acumular; mismo `id` = misma URL).
2. `python3 generar_paginas.py` — regenera páginas, sitemap, robots y la lista noscript; borra en local las páginas de historias/clubes que ya no estén.
3. `python3 actualizar_datos.py` — rechaza publicar si falta la página de alguna noticia/club en algún idioma o si el sitemap no la lista.
4. Publicar el snapshot de texto a `mundofichaje/mundofichaje.github.io` (sin workflows ni JPG binarios). El snapshot completo ronda los 14,2 MiB / 956 archivos: por debajo del límite documentado del conector (2.000 archivos / 16 MiB), pero el intento de subirlo de una vez el 2026-12-29 devolvió `HTTP 413 request body too large` (el cuerpo JSON escapa el contenido y engorda), así que hay que publicarlo en varios snapshots de ~3 MiB: primero las páginas generadas por idiomas (es+en, fr+de, ca+it, zh) y al final el núcleo (index/app/styles/datos/sitemap/robots/google8fe4ec5fbe8e148d.html), para que la web en vivo nunca enlace a un 404. Cada snapshot pide su tarjeta de aprobación a Jose. En rondas normales basta subir los archivos cambiados (datos, páginas afectadas, sitemap, index). Ojo: el snapshot no puede borrar archivos remotos; si una historia se retira, su página deja de estar en el sitemap pero hay que borrarla a mano en GitHub para que desaparezca del todo.

Para añadir un idioma en el futuro: añadirlo a `IDIOMAS`/`UI`/`MESES`/`PAISES` de `generar_paginas.py`, traducir `articulo_i18n`/`detalle_i18n` y el diccionario `I18N` de `app.js`. Si se compra dominio propio, cambiar `BASE` en `generar_paginas.py` (y canonical/sitemap de `index.html`) y regenerar.

### Google Search Console

El archivo de verificación `google8fe4ec5fbe8e148d.html` (contenido exacto `google-site-verification: google8fe4ec5fbe8e148d.html`) está publicado en la raíz desde el 2026-12-29 (commit `59a317c36352f41496bb8246cf1d9ac5c5c2f64f`). **Forma parte del núcleo y nunca debe borrarse ni modificarse en futuras publicaciones** (si desaparece, Google puede retirar la verificación); el generador no lo toca (su limpieza solo borra páginas obsoletas en `noticia/` y `club/`) y el validador no lo exige, así que al publicar snapshots del núcleo hay que incluirlo siempre. Pendiente de Jose: pulsar **Verificar** en Search Console y enviar el sitemap `https://mundofichaje.github.io/sitemap.xml` (Muse no entra en su cuenta ni pide contraseñas). Aun así, la indexación tarda días y competir con medios grandes por búsquedas tipo «fichaje X» es difícil al principio: el tráfico inicial vendrá de YouTube y de búsquedas de marca y long-tail (jugador + club destino), que es justo lo que estas páginas capturan.

## Equipos: equipaciones, lesionados, clasificación y noticias (2026-12-30)

Jose pidió llevar cada ficha de equipo a nivel profesional. La ficha de club (estática y vista `#/club/<slug>`) lleva ahora, en los 7 idiomas:

- **Equipaciones 2026-27**: primera, segunda y tercera con muestras de color y detalle (camiseta con sus colores principales/secundarios, pantalón y medias). Fuente: ficha (infobox) de cada club en Wikipedia en inglés, patrones de equipación de la temporada; cuando el infobox deja el color vacío, se muestrea el color dominante del patrón gráfico de Wikipedia. Cobertura al estrenarlo: 92 equipos con las 3 equipaciones y 4 con 2 (Levante UD, Angers SCO, OGC Nice y Toulouse FC no tienen tercera registrada en la ficha; la web lo dice, no se inventa). Los colores se guardan como código (`rojo`, `azul_marino`…) + hex en `data/equipos.json` y la interfaz los traduce.
- **Lesionados**: bajas por lesión de cada equipo con jugador, lesión, desde cuándo, vuelta estimada si consta y fuente enlazable por jugador. Fuentes por liga al estrenarlo (30-12-2026): SoccerNews (LaLiga, Premier League y Ligue 1) e Injury Wire contrastado con SoccerNews (Serie A y Bundesliga); la fuente general de cada liga va en `fuentes_lesionados` de `data/equipos.json`. 335 lesionados en 94 equipos; CA Osasuna y Frosinone sin bajas confirmadas («Sin bajas confirmadas», nunca relleno). No entran sancionados ni dudas sin confirmar.
- **Clasificación de su liga** con el equipo resaltado (posición, PJ, G, E, P, GF, GC, DG, puntos y zona Champions/Europa/Conference/descenso/playoff), fecha y fuente, más página propia por liga `/clasificacion/<liga>.html` en los 7 idiomas, enlazada desde la franja de ligas de la portada y desde cada ficha. Fuente: tablas de la temporada 2026-27 de Wikipedia (que citan a cada liga), leídas el 2026-12-30; `data/clasificaciones.json` guarda `actualizado` y `fuente`/`url` por liga. Ojo a los casos reales: posición compartida si hay empate total (Bundesliga) y sanción de puntos con `nota` (Marsella, −1).
- **Noticias del equipo**: todos los movimientos que lo mencionan (origen, destino o mención en titular/detalle; «como» se excluye del texto libre por ser palabra común), además de Altas y Bajas.

### Cómo se actualizan en las rondas automáticas

En cada ronda, además del mercado:

1. **Clasificación**: refrescar las ligas que hayan jugado desde la última ronda (en la práctica, las cinco si hubo jornada) desde las tablas 2026-27 de Wikipedia — `Template:2026–27 La Liga table`, `Template:2026–27 Bundesliga table`, `Template:2026–27 Ligue 1 table` y la sección «League table» de `2026–27 Premier League` / `2026–27 Serie A` en en.wikipedia.org vía API — y reescribir `data/clasificaciones.json` con la fecha de hoy. Los scripts usados al estrenarlo quedan en `~/workspace/mundo-fichaje-rondas/2026-12-30-equipos/` (`recoger_wikipedia.py` recoge equipaciones y tablas, `muestrear_patrones.py` los colores de los patrones, `construir_datos.py` monta los dos JSON desde esos datos y los `lesionados-<liga>.json`).
2. **Lesionados**: refrescar las ligas que toque la ronda desde su fuente de lesionados (SoccerNews / Injury Wire u otra estructurada y enlazable), contrastando altas médicas y novedades; sustituir la lista del equipo, no acumular, y quitar al que ya volvió. Sin fuente enlazable no entra nadie; equipo sin bajas confirmadas = lista vacía.
3. **Equipaciones**: solo al cambiar de temporada o si un club presenta una equipación nueva; misma fuente (infobox + patrón de Wikipedia).
4. Después, el flujo de siempre: `python3 generar_paginas.py` → `python3 actualizar_datos.py` (valida también equipos y clasificaciones: 96 equipos, colores válidos, lesionado sin fuente = rechazo, filas/aritmética/zonas de cada tabla, páginas de clasificación en los 7 idiomas y en el sitemap) → snapshot de texto a GitHub en partes de ~3 MiB, páginas antes que el núcleo, incluyendo siempre `google8fe4ec5fbe8e148d.html` en el núcleo.

## Calendario, directo, retransmisión, alineaciones e historial (2026-12-30)

Jose pidió que cada ficha de club acumule las noticias del equipo día a día,
lleve el calendario completo de liga (jugados con resultado y próximos con
fecha/hora) y, durante el partido, el marcador en directo empezando 0-0 y
actualizándose cada pocos minutos, con retransmisión en texto estilo locutor
y alineaciones con suplentes y anotaciones por jugador (gol con minuto,
amarilla, roja, lesión, entrada/salida en cambios). Ejemplo suyo: el
Levante-Valencia del 2 de enero de 2027, 16:15, en la ficha de ambos.

### Fuente: ESPN pública, consultada por el navegador del visitante

Publicar snapshots cada pocos minutos pediría una tarjeta de aprobación a
Jose en cada publicación, así que el directo NO pasa por GitHub: el
navegador del visitante consulta directamente los endpoints públicos de
ESPN (`site.api.espn.com/apis/site/v2/sports/soccer/<liga>/…`, sin clave,
con CORS abierto `Access-Control-Allow-Origin: *` comprobado con curl el
2026-12-30 en las cinco ligas: scoreboard, summary, teams y schedule).
Códigos de liga: LaLiga `esp.1`, Premier `eng.1`, Serie A `ita.1`,
Bundesliga `ger.1`, Ligue 1 `fra.1`. Atribución visible en la ficha:
«Datos en directo: ESPN» enlazado. Uso razonable: solo se consulta en
ventana de partido (desde 90 minutos antes del saque hasta 5 horas
después), marcador y acontecimientos cada 60 segundos en juego,
alineaciones cada 5 minutos antes del inicio, pausa con la pestaña oculta
y parada al pintar el final. Fuera de ventana, cero peticiones.

- **Marcador**: `scoreboard?dates=<fecha costa este EE. UU.>` (ESPN indexa
  por esa fecha; el rango de fechas devuelve vacío, comprobado).
- **Alineaciones, acontecimientos y retransmisión**: `summary?event=<id>`
  (`rosters` con once, suplentes, dorsal, posición y formación;
  `keyEvents` estructurados). La retransmisión se genera con frases
  nuestras en los 7 idiomas desde esos eventos; nunca se reproduce el
  comentario textual de ESPN. Cobertura comprobada el 2026-12-30 en las
  cinco ligas (muestra de 12 partidos recientes por liga): saque inicial,
  goles (de cabeza, de falta, de volea, de penalti y en propia puerta),
  penalti parado/fallado, amarillas, rojas (incluida segunda amarilla),
  cambios (con marca de lesión cuando la fuente lo indica), paradas por
  lesión, descanso, segunda parte y final. Desde el 2026-12-30 también
  entran, desde `commentary.play` estructurado (nunca su texto), las
  **faltas ordinarias, manos, tiros a puerta/fuera/bloqueados y
  córners** con frases nuestras en los 7 idiomas, deduplicados. **No
  vienen** el VAR ni el penalti señalado antes de lanzarse: no se
  inventan. Las alineaciones salen cuando la fuente las publica,
  normalmente ~1 hora antes; antes de eso la ficha lo dice.
- **Anotaciones por jugador** en titulares y suplentes, desde los mismos
  eventos por id de jugador: ⚽ minuto, amarilla/roja con minuto, ✚ lesión
  al salir, ↑ entrada y ↓ salida en cambios.

### Archivos y flujo de ronda

- `data/calendarios.json` — mapeo explícito slug → id ESPN de los 96
  equipos y los 1.752 partidos únicos de liga 2026-27 (380/380/380/306/306;
  jugados con marcador, próximos con fecha/hora UTC y estadio). Lo
  refresca `actualizar_calendarios.py` (verifica el mapeo contra la lista
  de equipos de ESPN y que cada equipo tenga 2×(n−1) partidos; acepta
  `--liga <liga>`). **Cada ronda lo ejecuta** para que resultados y
  horarios queden al día en el calendario estático; el directo no depende
  de la ronda.
- `data/historial-equipos.json` — historial acumulado de noticias por
  equipo: una entrada fechada por historia, fecha y estado, con los
  equipos implicados (origen, destino o mención, como «Noticias del
  equipo») y titular en los 7 idiomas, enlazando a la noticia si sigue
  viva. Lo alimenta `actualizar_historial.py`, idempotente y sin duplicar
  (clave id+fecha+estado): **cada ronda lo ejecuta tras editar
  `data/movimientos.json`** y antes de generar páginas. Siembra del
  2026-12-30: 45 de las 48 historias vigentes (Cullen, Lukébakio y Adu
  Ares no implican a ningún equipo de las 5 ligas), fechadas con la fecha
  de cada item.
- `directo.js` — motor del directo en ficha estática y vista SPA
  (`#/club/<slug>`); la sección lleva en `data-*` el próximo y el último
  partido desde el calendario.
- La ficha (estática SEO y SPA) muestra, en los 7 idiomas: partido en
  directo/próximo, equipaciones, lesionados, clasificación, calendario
  completo (horas en horario peninsular español, resultado con color
  ganado/empatado/perdido y próximo resaltado), noticias vigentes,
  historial acumulado, altas y bajas.
- `actualizar_datos.py` valida también calendarios (96 mapeos sin
  duplicar, partidos por equipo, jugados con marcador y programados sin
  él) e historial (sin claves duplicadas, equipos y titulares válidos) y
  que las fichas lleven directo/calendario/historial.

Orden de ronda actualizado: editar movimientos → `actualizar_historial.py`
→ `actualizar_calendarios.py` → refrescar clasificación/lesionados si toca
→ `generar_paginas.py` → `actualizar_datos.py` → snapshot de texto en
partes de ~3 MiB (las fichas de club de cada idioma rondan 2,7 MB: un
idioma por snapshot; el núcleo puede ir primero cuando solo añade archivos
que las páginas nuevas necesitan, como `directo.js`, porque la portada no
enlaza ninguna URL estática nueva).

## Mejoras de Jose tras revisar la web (2026-12-30 18:20)

- **Cuenta atrás viva:** la cabecera muestra un reloj `días hh:mm:ss` hasta el **cierre** del mercado, bajando cada segundo (antes «abre en 3 días»); antes de la apertura indica también la fecha de apertura. En los 7 idiomas.
- **Cinta de última hora con titular completo:** pasa «Estado · titular completo del artículo» (con su traducción), lo más reciente primero; nunca el resumen críptico jugador/origen/destino.
- **Ligas y clasificación juntas:** el apartado dice «Elige una liga para ver sus equipos y clasificación»; los logos de liga son los botones, sin ningún rótulo debajo (ver tanda 2027-01-01), y al elegir una liga su clasificación se ve dentro de su pestaña y en el enlace «Clasificación — <liga>» junto al título. No hay fila separada de clasificaciones. Las páginas `/clasificacion/<liga>.html` siguen igual.
- **Sin barra contador:** retirada la fila «N movimientos · oficiales · muy cerca · rumores» (menos es más). Los filtros por estado siguen.
- **Renovaciones sin flecha:** si origen y destino son el mismo club, la banda muestra un solo escudo y nombre con la etiqueta del tipo (p. ej. «Renovación»), sin flecha ni repetición, en tarjetas, artículos SPA y estáticos y listas. «Agente libre» y «Destino por concretar» se traducen en los 7 idiomas.
- **ÚLTIMA HORA caduca a las 3 horas:** solo parpadea lo colgado en la ronda actual (las rondas van cada 3 horas); lo de la ronda anterior ya no es última hora. Las rondas marcan `ultima_hora` solo en lo nuevo o cambiado en esa ronda, con `ultima_hora_en` de esa ronda.

## Segunda tanda de Jose (2026-12-30 18:26)

- **Ficha sin duplicidades:** una sola sección «Noticias del equipo» con noticias actuales + historial acumulado + novedades de plantilla integrados por fecha, sin repetir la misma historia. **Altas y Bajas solo oficiales del todo** (nada de muy cerca ni rumores), como resumen breve de plantilla (jugador, origen/destino, fecha).
- **Novedades de plantilla:** recuperados, vuelta a entrenar con el grupo, sanciones y convocatorias relevantes verificadas entran en el historial del equipo como entrada `tipo: "Plantilla"` (id propio, titular en 7 idiomas, `desde`=`hacia`=club, `url` de la fuente obligatoria). Las rondas las buscan también, no solo mercado.
- **Voz propia profesional (obligatorio):** somos periodistas deportivos. Cada noticia se contrasta en varios periódicos/fuentes cuando existan, se registran internamente en los datos (`fuente`/`url` y, si hay varias, en el detalle de trabajo de la ronda) y se redacta la nuestra: **nunca** «según AS/Marca/Cadena SER» ni «basado en el artículo de…» en titular, entradilla ni cuerpo, en ningún idioma. Estado claro sin afirmar lo no confirmado (oficial = hecho; muy cerca/rumor = cautela en voz propia). Solo se atribuye en el cuerpo una declaración directa entrecomillada de protagonista o club. Al final del artículo queda un enlace discreto «Fuentes» por prudencia legal y credibilidad.
- **Lesionados auditados:** revisión completa con fuentes; quien falta entra con parte/fuente y quien ya volvió sale. Fecha de revisión en `data/equipos.json`.

## Jornada actual junto a la clasificación (2026-12-30 noche)

Jose pidió, en la pantalla de cada liga junto a la clasificación, la
jornada actual («Jornada 18») con todos sus resultados. Está en las
páginas estáticas `/clasificacion/<liga>.html` (7 idiomas) y en la
portada SPA al elegir una liga, con escudos, fecha/hora peninsular,
resultado final, marcador en directo y próximos partidos.

- ESPN no marca el número de jornada: se deriva de
  `data/calendarios.json` como el bloque completo de 10/9 partidos sin
  repetir equipo alrededor del próximo partido (o del último si acabó
  hace menos de 36 h), con el menor span de fechas; el número es
  partidos anteriores al bloque / partidos por jornada. Con aplazados
  puede desviarse en casos raros; es la mejor derivación sin fuente.
- Los marcadores se refrescan en el navegador cada 60 segundos desde
  el scoreboard de ESPN solo si algún partido de la jornada está en
  ventana (-90 min a +5 h), igual que el directo de ficha: sin
  snapshots ni tarjetas. Al acabar, queda el resultado final.
- Cada ronda ya refresca calendarios y regenera páginas, así que la
  jornada estática se actualiza sola en cada ronda.

## Sin rótulo bajo los logos de liga (2027-01-01)

Jose pidió quitar el texto «Clasificación» (y su traducción en los demás
idiomas) que salía DEBAJO de cada logotipo de liga en la franja de la
portada. Hecho: `botonEscudo` en `app.js` ya no pinta el enlace
`.clasificacion-liga` bajo el botón y `styles.css` ya no lleva esa clase
ni los radios inferiores a cero del botón. **Checklist de regresión:**
antes de publicar, comprobar que bajo los cinco logos de liga no aparece
ningún rótulo, que los logos siguen siendo los botones que llenan la
celda y que al pinchar una liga se siguen viendo sus equipos y su
clasificación (integrada en la pestaña y en el enlace «Clasificación —
<liga>» de la cabecera, que NO se toca, igual que las páginas
`/clasificacion/<liga>.html`).

## Crecimiento: tráfico, compartir y monetización (2026-12-31)

Jose pidió dirigir todo el tráfico posible a la web y ganar algún euro sin
spam ni tácticas de riesgo. Auditoría de esa noche: SEO estático ya sólido
(canonical, hreflang, JSON-LD, OG/Twitter, sitemap 1.179 URLs), pero
`site:mundofichaje.github.io` aún sin resultados en buscador (indexación en
curso desde el 29; Search Console verificado y sitemap enviado). Lo añadido:

- **Compartir en cada artículo/ficha/clasificación/liga** (estáticos y vista
  artículo de la portada): WhatsApp, X, Facebook, Telegram y copiar enlace.
  El enlace compartido es siempre la página estática (indexable, con foto).
- **YouTube @FichajesdeInvierno enlazado** en cabecera y pie de portada y
  páginas estáticas, bloque «Sigue el mercado en directo» al final de
  artículo/ficha/clasificación/liga con enlaces a liga, clasificación,
  YouTube y RSS. JSON-LD publisher con `sameAs` al canal.
- **Hubs de liga** `/liga/<liga>.html` en 7 idiomas: noticias de la liga,
  clasificación, jornada actual y equipos con enlace a cada ficha. Migas de
  noticia/club/clasificación enlazan al hub. En sitemap y validador.
- **RSS por idioma** (`/rss.xml`, `/en/rss.xml`, …): 50 últimas historias
  con titular, enlace, fecha, categoría y foto. Para agregadores y lectores.
- **Sitemap de noticias** `sitemap-noticias.xml` (historias de 48 h, formato
  Google News) y `robots.txt` apuntando a ambos sitemaps. Estar en Google
  News/Discover no está garantizado: depende de Google y de la indexación.
- **Manifest PWA** `manifest.webmanifest` + theme-color + icono logo.svg:
  la web se puede guardar en pantalla de inicio.
- **Velocidad:** scripts de portada con `defer` (img-data.js pesa ~3,6 MB;
  sigue siendo el mayor coste de la portada, las páginas estáticas no lo
  cargan y son las que reciben tráfico de Google/YouTube).
- **Publicidad menos agresiva:** el Popunder ya NO se inyecta solo tras
  1,5 s; solo se arma con el clic real en imagen/titular de una noticia,
  máximo una vez por sesión y tras aceptar cookies. Banners/nativo igual:
  solo tras consentimiento, etiquetados «Publicidad». Relleno e ingresos
  sin confirmar hasta verlos en el panel de Adsterra.
- **Medición preparada, sin rastreadores:** `GA_ID` vacío en
  `consentimiento.js`. Cuando Jose dé el ID de medición (G-...) de Google
  Analytics, se rellena esa constante y solo carga tras aceptar cookies.
  Search Console ya está verificado; ahí se mira indexación y consultas.

Norma de ronda: cada ronda regenera hubs/RSS/sitemaps con
`generar_paginas.py` (sale solo de los datos) y el validador exige páginas
de liga, RSS por idioma, manifest y sitemap de noticias. En el pack del
vídeo diario: descripción y comentario fijado enlazan la noticia y la ficha
del club con UTM (`?utm_source=youtube&utm_medium=video&utm_campaign=mercado-enero`)
para saber qué tráfico trae YouTube cuando haya medición.

**Distribución legítima (2027-01-01):** prohibido generar tráfico con bots,
visitas automáticas, clics en anuncios o interacción con pop-ups: es tráfico
inválido para Adsterra y Google y puede cerrar la cuenta publicitaria. El
equipo de distribución trabaja así: cada ronda genera
`textos-redes.md` en su carpeta con un texto listo por red (X, Facebook,
Instagram, Telegram, WhatsApp) y por historia con última hora, con UTM
propio por red (`utm_medium=social`, `utm_campaign=mercado-enero`). Los
textos se publican desde las cuentas de Jose cuando existan; sin cuenta
conectada quedan listos en la carpeta de la ronda. Detalle y lista de
agregadores/comunidades en
`~/workspace/your_files/mundo-fichaje-crecimiento/distribucion-legitima-asistentes.md`.
