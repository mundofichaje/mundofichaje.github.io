# Mundo Fichaje — web del mercado

Web estática gratuita del canal **Mundo Fichaje**: rumores, oficiales, altas, bajas y cesiones del mercado de fichajes, cada movimiento con su estado y su fuente. Interfaz en 7 idiomas (español, inglés, francés, alemán, catalán, italiano y chino) y franja de escudos de ligas/equipos bajo la cabecera.

## Archivos

- `index.html` — estructura de la página.
- `styles.css` — diseño rojo/negro del canal, responsive para móvil.
- `app.js` — carga los datos, pinta tarjetas, filtros, buscador, cinta de última hora, cuenta atrás, selector de idiomas (7) y franja de escudos.
- `escudos.js` — escudos 2026-27 de las 5 ligas y sus 96 equipos (URLs de Wikipedia/Wikimedia, iniciales y colores de fallback, nombre de búsqueda en los datos).
- `consentimiento.js` — banner de consentimiento de cookies y carga de la publicidad: ningún script de Adsterra se inyecta hasta que el visitante acepta (elección en `localStorage`, cambiable desde «Configurar cookies» en el pie).
- `data/movimientos.json` — **los datos**. Es el único archivo que cambia en cada actualización.
- `actualizar_datos.py` — validador del JSON antes de publicar.

## Cómo se actualiza (automático)

La actualización la hace **Muse por cron** (mañana y tarde): busca las novedades del mercado, verifica cada movimiento en su fuente y reescribe `data/movimientos.json` con el mismo formato, actualizando el campo `actualizado`. Después valida con `python3 actualizar_datos.py` y sube el cambio al repositorio; GitHub Pages republica solo en 1-2 minutos. Jose no tiene que tocar nada.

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
- Cada tarjeta muestra la banda de traspaso: círculo genérico con iniciales y color aproximado del club de origen → flecha → círculo y nombre del destino (verde oficial, ámbar muy cerca, azul/gris rumor). Los clubes nuevos se añaden al mapa `CLUBES` de `app.js`; si no están, se genera un color automático.

## Escudos de ligas y equipos

Bajo la cabecera hay una franja de escudos: con «Todas las ligas» muestra los logos de LaLiga, Premier League, Serie A, Bundesliga y Ligue 1 (clic = elegir esa liga); al seleccionar una liga aparecen los escudos de todos sus equipos 2026-27 (20/20/20/18/18) y el clic en un escudo filtra por ese club (rellena el buscador con el nombre usado en los datos). Las imágenes salen de la ficha (infobox) de cada club/liga en Wikipedia vía API y se sirven desde `thumb.wikimedia.org`; están en `escudos.js` con nombre, liga, URL, término de búsqueda, iniciales y colores. Uso solo identificativo/editorial: los escudos pertenecen a sus clubes/ligas, sin afiliación, y nunca como logo propio de la web. Si una imagen no carga, se muestra un círculo con iniciales y colores del club. Al cambiar de temporada, actualizar la lista de equipos de `escudos.js` (y verificar por HTTP que las URLs responden).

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
- `ultima_hora` (true/false) y `ultima_hora_en` (marca ISO con zona cuando es true): la web muestra el cartel rojo parpadeante «ÚLTIMA HORA» (traducido) en tarjeta y artículo solo si la marca tiene **menos de 6 horas**; pasado ese plazo caduca solo. Marcar solo cambios genuinamente recientes.
- `tipo` admite también `Lesión` para lesionados/problemas de plantilla relevantes con fuente (sección de la ficha de club).

### Regla: sustituir, no acumular

Cada historia/personaje/rumor vive **una sola vez** en los datos. Cuando se mueve (cambia estado, destino, cifra…), se **sustituye el item existente conservando su `id`** y se actualizan `fecha`, `detalle`, artículo, traducciones y `ultima_hora`. Nunca un segundo item para la misma historia: el validador rechaza ids duplicados y dos items con el mismo jugador y tipo.

### Popunder de Adsterra (pendiente del código de Jose)

El gancho está preparado en `consentimiento.js`: constante `POPUNDER` con `codigo: ""` marcado «PEGAR AQUÍ». Cuando Jose pase el código Popunder de Adsterra, se pega ahí (vale el snippet `<script>` completo o solo la URL). Solo se inyecta si el visitante aceptó las cookies, como máximo **una vez por sesión**, al primer clic en imagen/titular de una tarjeta, sin bloquear la apertura del artículo. Sin código, no hace nada.

### Imágenes y vídeos

Solo imágenes libres de derechos: foto del jugador de Wikimedia Commons (CC0/CC BY/CC BY-SA con crédito) o díptico de fotografías reales de partido origen/destino, como en la fase 1. Vídeos de entrenamientos solo si tienen licencia libre verificable con crédito; nada de vídeos de clubes, prensa o YouTube sin licencia clara. A 2026-12-29 no se encontró ninguno verificable, así que la web no lleva vídeos.
