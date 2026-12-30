#!/usr/bin/env python3
"""Valida data/movimientos.json antes de publicar.

Procedimiento de actualización (rondas automáticas de Muse, ver README):
1. Buscar novedades del mercado (oficiales, muy cerca, rumores, lesiones
   relevantes) en medios deportivos y anuncios de clubes.
2. Reescribir data/movimientos.json manteniendo el formato y actualizando
   el campo "actualizado". Cada movimiento con fuente y URL verificadas,
   artículo propio (titular, entradilla, cuerpo) y sus traducciones.
   (Opcional, para comprobar solo los datos antes de generar:
   python3 actualizar_datos.py --sin-paginas)
3. Ejecutar python3 generar_paginas.py: regenera las páginas estáticas
   SEO (noticia/<id>.html y club/<slug>.html en los 7 idiomas),
   sitemap.xml y robots.txt. SIN este paso, una noticia nueva no tiene
   página propia y Google no puede indexarla.
4. Ejecutar este script (sin --sin-paginas): valida los datos Y que exista
   página estática por cada noticia y club, y que el sitemap las liste.
   Si pasa, publicar el snapshot de texto a GitHub (rama main); GitHub
   Pages republica la web automáticamente.

Regla SUSTITUIR, NO ACUMULAR: cada historia/personaje/rumor vive una sola
vez en los datos. Cuando una historia se mueve (cambia el estado, el club
de destino, la cifra...), se SUSTITUYE el item existente conservando su
"id", y se actualizan fecha, detalle, artículo y ultima_hora. Nunca se
añade un segundo item para la misma historia. El validador rechaza ids
duplicados y dos items con el mismo jugador y tipo.
"""
import json
import re
import sys
from datetime import datetime
from pathlib import Path

RUTA = Path(__file__).parent / "data" / "movimientos.json"
ESTADOS = {"Oficial", "Muy cerca", "Rumor"}
TIPOS = {"Fichaje", "Cesión", "Salida", "Renovación", "Lesión"}
CAMPOS = ["id", "jugador", "desde", "hacia", "tipo", "estado", "liga",
          "fecha", "detalle", "fuente", "url",
          "foto", "foto_autor", "foto_licencia"]
# La web es multilingue (es/en/fr/de/ca/it/zh): cada movimiento lleva
# detalle_i18n y articulo_i18n con las 6 traducciones no espanolas.
IDIOMAS = {"en", "fr", "de", "ca", "it", "zh"}
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
# Extension minima de articulo (correccion de Jose 2026-12-29: nada de
# articulos diminutos de un parrafo; objetivo 600-900 palabras en
# espanol). Se cuentan entradilla + cuerpo. Las traducciones deben ser
# completas y equivalentes: minimo algo menor por compresion natural
# de cada idioma (el aleman junta palabras); el chino se mide en
# caracteres sin espacios.
MIN_PALABRAS_ES = 600
MIN_PALABRAS_I18N = 480
MIN_CARACTERES_ZH = 900
MIN_PARRAFOS = 6
# Equipos y clasificaciones (2026-12-30): data/equipos.json (equipaciones
# 2026-27 + lesionados con fuente por equipo) y data/clasificaciones.json
# (tabla de cada liga con fecha y fuente). Sin fuente no entra ningún dato.
LIGAS = {"LaLiga": "laliga", "Premier League": "premier-league",
         "Serie A": "serie-a", "Bundesliga": "bundesliga", "Ligue 1": "ligue-1"}
EQUIPOS_POR_LIGA = {"LaLiga": 20, "Premier League": 20, "Serie A": 20,
                    "Bundesliga": 18, "Ligue 1": 18}
COLORES = {"blanco", "negro", "gris", "rojo", "granate", "rosa", "naranja",
           "amarillo", "dorado", "verde", "azul", "azul_marino", "celeste",
           "turquesa", "morado", "marron", "crema"}
ZONAS = {"champions", "europa", "conference", "descenso", "playoff_descenso"}
HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")
FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def articulo_valido(a) -> bool:
    return (isinstance(a, dict)
            and bool(str(a.get("titular", "")).strip())
            and bool(str(a.get("entradilla", "")).strip())
            and isinstance(a.get("cuerpo"), list)
            and len(a["cuerpo"]) >= MIN_PARRAFOS
            and all(str(p).strip() for p in a["cuerpo"]))


def palabras_articulo(a) -> int:
    texto = str(a.get("entradilla", "")) + " " + " ".join(a.get("cuerpo", []))
    return len(texto.split())


def caracteres_articulo(a) -> int:
    texto = str(a.get("entradilla", "")) + "".join(a.get("cuerpo", []))
    return len(re.sub(r"\s+", "", texto))


def main() -> int:
    datos = json.loads(RUTA.read_text(encoding="utf-8"))
    errores = []
    if not datos.get("actualizado"):
        errores.append("Falta el campo 'actualizado'")
    movimientos = datos.get("movimientos", [])
    if not movimientos:
        errores.append("No hay movimientos")
    ids_vistos = {}
    historias_vistas = {}
    for i, m in enumerate(movimientos):
        quien = m.get("jugador", "?")
        for campo in CAMPOS:
            if not str(m.get(campo, "")).strip():
                errores.append(f"Movimiento {i} ({quien}): falta '{campo}'")
        # Sustituir, no acumular: un solo item por historia.
        if m.get("id") in ids_vistos:
            errores.append(f"Movimiento {i} ({quien}): id duplicado '{m.get('id')}' "
                           f"(ya en {ids_vistos[m.get('id')]}) — sustituir, no acumular")
        ids_vistos[m.get("id")] = i
        if m.get("id") and not SLUG.match(str(m["id"])):
            errores.append(f"Movimiento {i} ({quien}): id no es slug válido '{m['id']}'")
        historia = (str(m.get("jugador", "")).strip().lower(), m.get("tipo"))
        if historia in historias_vistas:
            errores.append(f"Movimiento {i} ({quien}): historia duplicada "
                           f"(mismo jugador y tipo que {historias_vistas[historia]}) "
                           "— sustituir el item, no acumular")
        historias_vistas[historia] = i
        if m.get("estado") not in ESTADOS:
            errores.append(f"Movimiento {i}: estado no válido '{m.get('estado')}'")
        if m.get("tipo") not in TIPOS:
            errores.append(f"Movimiento {i}: tipo no válido '{m.get('tipo')}'")
        i18n = m.get("detalle_i18n") or {}
        if set(i18n) != IDIOMAS or not all(str(v).strip() for v in i18n.values()):
            errores.append(f"Movimiento {i} ({quien}): detalle_i18n debe "
                           "traer en/fr/de/ca/it/zh no vacios")
        # Artículo propio obligatorio, en español y en los 6 idiomas.
        if not articulo_valido(m.get("articulo")):
            errores.append(f"Movimiento {i} ({quien}): articulo debe traer titular, "
                           f"entradilla y cuerpo de {MIN_PARRAFOS}+ párrafos")
        elif palabras_articulo(m["articulo"]) < MIN_PALABRAS_ES:
            errores.append(f"Movimiento {i} ({quien}): articulo de "
                           f"{palabras_articulo(m['articulo'])} palabras, minimo "
                           f"{MIN_PALABRAS_ES} (objetivo 600-900)")
        ai18n = m.get("articulo_i18n") or {}
        if set(ai18n) != IDIOMAS or not all(articulo_valido(ai18n.get(k)) for k in IDIOMAS):
            errores.append(f"Movimiento {i} ({quien}): articulo_i18n debe traer "
                           "en/fr/de/ca/it/zh con titular, entradilla y cuerpo")
        else:
            for idioma in sorted(IDIOMAS):
                if idioma == "zh":
                    if caracteres_articulo(ai18n[idioma]) < MIN_CARACTERES_ZH:
                        errores.append(f"Movimiento {i} ({quien}): articulo_i18n.zh de "
                                       f"{caracteres_articulo(ai18n[idioma])} caracteres, "
                                       f"minimo {MIN_CARACTERES_ZH}")
                elif palabras_articulo(ai18n[idioma]) < MIN_PALABRAS_I18N:
                    errores.append(f"Movimiento {i} ({quien}): articulo_i18n.{idioma} de "
                                   f"{palabras_articulo(ai18n[idioma])} palabras, minimo "
                                   f"{MIN_PALABRAS_I18N} (traduccion completa)")
        # Última hora: booleano + marca temporal ISO cuando es true.
        # La web solo muestra el cartel si la marca tiene menos de 3 horas.
        if not isinstance(m.get("ultima_hora"), bool):
            errores.append(f"Movimiento {i} ({quien}): ultima_hora debe ser true/false")
        elif m["ultima_hora"]:
            try:
                datetime.fromisoformat(str(m.get("ultima_hora_en", "")))
            except ValueError:
                errores.append(f"Movimiento {i} ({quien}): ultima_hora_en debe ser "
                               "una marca ISO válida cuando ultima_hora es true")
        if not str(m.get("url", "")).startswith("http"):
            errores.append(f"Movimiento {i}: URL no válida")
        # Foto real con licencia libre de Commons. En dípticos origen/destino,
        # foto_fuente y foto_fuente2 enlazan las fichas de ambas fotografías.
        lic = str(m.get("foto_licencia", ""))
        if lic.startswith(("CC0", "CC BY")) and "NC" not in lic and "ND" not in lic:
            if not str(m.get("foto_fuente", "")).startswith("https://commons.wikimedia.org/"):
                errores.append(f"Movimiento {i}: falta ficha de Commons en foto_fuente")
            if m.get("foto_fuente2") and not str(m["foto_fuente2"]).startswith("https://commons.wikimedia.org/"):
                errores.append(f"Movimiento {i}: foto_fuente2 no es una ficha de Commons")
        else:
            errores.append(f"Movimiento {i}: licencia de foto no permitida '{lic}'")
        # Imagenes nitidas: URL grande de Commons + dimensiones reales.
        # Original <1000px solo si consta foto_limitada (no hay libre mayor).
        for campo_url, campo_ancho in (("foto_url", "foto_ancho"),
                                       ("foto_url2", "foto_ancho2")):
            if campo_url == "foto_url2" and not m.get("foto_fuente2"):
                continue
            url_foto = str(m.get(campo_url, ""))
            if not (url_foto.startswith("https://thumb.wikimedia.org/")
                    or url_foto.startswith("https://upload.wikimedia.org/")):
                errores.append(f"Movimiento {i} ({quien}): {campo_url} debe ser "
                               "la miniatura grande de Wikimedia Commons")
            ancho = m.get(campo_ancho)
            if not isinstance(ancho, int) or ancho <= 0:
                errores.append(f"Movimiento {i} ({quien}): falta {campo_ancho} "
                               "(ancho real del original en Commons)")
            elif ancho < 1000 and not m.get("foto_limitada"):
                errores.append(f"Movimiento {i} ({quien}): original de {ancho}px "
                               "sin foto_limitada; buscar foto libre mayor "
                               "(objetivo 1200px+) o marcar la limitacion")
        if m.get("foto") and not (RUTA.parent.parent / m["foto"]).exists():
            errores.append(f"Movimiento {i}: no existe el archivo {m['foto']}")
    # Equipos: los 96 clubes con equipaciones y lesionados con fuente.
    raiz_datos = RUTA.parent.parent
    clubes_js = (raiz_datos / "clubes.js").read_text(encoding="utf-8")
    slugs_club = re.findall(r'"slug": "([^"]+)"', clubes_js)
    ruta_equipos = RUTA.parent / "equipos.json"
    if not ruta_equipos.exists():
        errores.append("Falta data/equipos.json (equipaciones y lesionados)")
        equipos = {}
    else:
        datos_equipos = json.loads(ruta_equipos.read_text(encoding="utf-8"))
        equipos = datos_equipos.get("equipos") or {}
        if not FECHA.match(str(datos_equipos.get("actualizado", ""))):
            errores.append("data/equipos.json: 'actualizado' debe ser AAAA-MM-DD")
        for slug_club in slugs_club:
            equipo = equipos.get(slug_club)
            if equipo is None:
                errores.append(f"data/equipos.json: falta el equipo {slug_club}")
                continue
            eqs = equipo.get("equipaciones") or {}
            if not eqs.get("primera") or not eqs.get("segunda"):
                errores.append(f"Equipo {slug_club}: faltan primera/segunda equipación")
            for clave, eq in eqs.items():
                if clave not in ("primera", "segunda", "tercera"):
                    errores.append(f"Equipo {slug_club}: equipación desconocida '{clave}'")
                colores = eq.get("colores") or []
                if not colores:
                    errores.append(f"Equipo {slug_club} {clave}: sin colores de camiseta")
                for c in colores:
                    if not HEX.match(str(c.get("hex", ""))) or c.get("color") not in COLORES:
                        errores.append(f"Equipo {slug_club} {clave}: color no válido {c}")
                for pieza in ("pantalon", "medias"):
                    valor = eq.get(pieza)
                    if valor is not None and (not HEX.match(str(valor.get("hex", "")))
                                              or valor.get("color") not in COLORES):
                        errores.append(f"Equipo {slug_club} {clave}: {pieza} no válido {valor}")
            for les in equipo.get("lesionados") or []:
                if not str(les.get("jugador", "")).strip():
                    errores.append(f"Equipo {slug_club}: lesionado sin jugador")
                if not str(les.get("url", "")).startswith("http") or not les.get("fuente"):
                    errores.append(f"Equipo {slug_club}: lesionado {les.get('jugador')} "
                                   "sin fuente enlazable (nada inventado)")
                if les.get("desde") and not FECHA.match(str(les["desde"])):
                    errores.append(f"Equipo {slug_club}: 'desde' no es fecha en {les.get('jugador')}")
    # Clasificaciones: 5 ligas, filas completas y aritmética coherente.
    ruta_clasif = RUTA.parent / "clasificaciones.json"
    if not ruta_clasif.exists():
        errores.append("Falta data/clasificaciones.json (clasificación de cada liga)")
    else:
        clasificaciones = json.loads(ruta_clasif.read_text(encoding="utf-8"))
        ligas = clasificaciones.get("ligas") or {}
        for liga, slug_liga in LIGAS.items():
            datos_liga = ligas.get(liga)
            if not datos_liga:
                errores.append(f"data/clasificaciones.json: falta {liga}")
                continue
            if not datos_liga.get("fuente") or not str(datos_liga.get("url", "")).startswith("http"):
                errores.append(f"Clasificación {liga}: falta fuente enlazable")
            if not FECHA.match(str(datos_liga.get("actualizado", ""))):
                errores.append(f"Clasificación {liga}: 'actualizado' debe ser AAAA-MM-DD")
            filas = datos_liga.get("filas") or []
            if len(filas) != EQUIPOS_POR_LIGA[liga]:
                errores.append(f"Clasificación {liga}: {len(filas)} filas, "
                               f"deben ser {EQUIPOS_POR_LIGA[liga]}")
            posiciones = [f.get("posicion") for f in filas]
            # Puede haber posición compartida (empate total, p. ej. Bundesliga).
            if posiciones != sorted(posiciones) or any(
                    not isinstance(pos, int) or pos < 1 or pos > i + 1
                    for i, pos in enumerate(posiciones)):
                errores.append(f"Clasificación {liga}: posiciones no válidas")
            for f in filas:
                if f.get("slug") not in slugs_club:
                    errores.append(f"Clasificación {liga}: slug desconocido {f.get('slug')}")
                if f.get("pj") != f.get("g", 0) + f.get("e", 0) + f.get("p", 0):
                    errores.append(f"Clasificación {liga} {f.get('nombre')}: PJ != G+E+P")
                if f.get("puntos", 0) > 3 * f.get("g", 0) + f.get("e", 0):
                    errores.append(f"Clasificación {liga} {f.get('nombre')}: puntos > 3G+E")
                if f.get("puntos", 0) < 3 * f.get("g", 0) + f.get("e", 0) and not f.get("nota"):
                    errores.append(f"Clasificación {liga} {f.get('nombre')}: "
                                   "puntos < 3G+E sin nota de sanción")
                if f.get("dg") != f.get("gf", 0) - f.get("gc", 0):
                    errores.append(f"Clasificación {liga} {f.get('nombre')}: DG != GF-GC")
                if f.get("zona") is not None and f.get("zona") not in ZONAS:
                    errores.append(f"Clasificación {liga} {f.get('nombre')}: zona no válida")

    # Calendarios (2026-12-30): mapeo ESPN de los 96 equipos y calendario
    # completo por liga; jugados con marcador, próximos sin marcador.
    ruta_cal = RUTA.parent / "calendarios.json"
    partidos_cal = []
    if not ruta_cal.exists():
        errores.append("Falta data/calendarios.json (calendario y resultados)")
    else:
        calendarios = json.loads(ruta_cal.read_text(encoding="utf-8"))
        equipos_cal = calendarios.get("equipos") or {}
        partidos_cal = calendarios.get("partidos") or []
        if set(equipos_cal) != set(slugs_club):
            errores.append("data/calendarios.json: el mapeo no cubre los 96 equipos")
        ids_espn = [(e.get("codigo"), e.get("espn_id")) for e in equipos_cal.values()]
        if len(set(ids_espn)) != len(ids_espn) or any(not i[1] for i in ids_espn):
            errores.append("data/calendarios.json: ids ESPN duplicados o vacíos")
        ids_partido = [p.get("id") for p in partidos_cal]
        if len(set(ids_partido)) != len(ids_partido):
            errores.append("data/calendarios.json: ids de partido duplicados")
        por_equipo_cal = {slug_club: 0 for slug_club in slugs_club}
        for partido in partidos_cal:
            if partido.get("liga") not in LIGAS:
                errores.append(f"Calendario: liga no válida {partido.get('liga')}")
            for lado in ("local", "visitante"):
                if partido.get(lado) not in por_equipo_cal:
                    errores.append(f"Calendario: slug desconocido {partido.get(lado)}")
                else:
                    por_equipo_cal[partido[lado]] += 1
            if partido.get("local") == partido.get("visitante"):
                errores.append(f"Calendario: equipo contra sí mismo {partido.get('id')}")
            if partido.get("estado") == "jugado" and (
                    not isinstance(partido.get("goles_local"), int)
                    or not isinstance(partido.get("goles_visitante"), int)):
                errores.append(f"Calendario: jugado sin marcador {partido.get('id')}")
            if partido.get("estado") == "programado" and (
                    partido.get("goles_local") is not None
                    or partido.get("goles_visitante") is not None):
                errores.append(f"Calendario: programado con marcador {partido.get('id')}")
            if not re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", str(partido.get("fecha", ""))):
                errores.append(f"Calendario: fecha no ISO {partido.get('id')}")
        for slug_club, n_partidos in por_equipo_cal.items():
            liga_club = (equipos_cal.get(slug_club) or {}).get("liga")
            esperados = 2 * (EQUIPOS_POR_LIGA.get(liga_club, 0) - 1)
            if esperados and n_partidos != esperados:
                errores.append(f"Calendario {slug_club}: {n_partidos} partidos, "
                               f"deben ser {esperados}")
    # Historial de noticias por equipo: acumulado, sin claves duplicadas.
    ruta_hist = RUTA.parent / "historial-equipos.json"
    entradas_hist = []
    if not ruta_hist.exists():
        errores.append("Falta data/historial-equipos.json (historial por equipo)")
    else:
        historial = json.loads(ruta_hist.read_text(encoding="utf-8"))
        entradas_hist = historial.get("entradas") or []
        claves_hist = [(e.get("id"), e.get("fecha"), e.get("estado"))
                       for e in entradas_hist]
        if len(set(claves_hist)) != len(claves_hist):
            errores.append("data/historial-equipos.json: entradas duplicadas "
                           "(id, fecha, estado)")
        for e in entradas_hist:
            if e.get("estado") not in ESTADOS or not FECHA.match(str(e.get("fecha", ""))):
                errores.append(f"Historial: entrada no válida {e.get('id')}")
            if not e.get("equipos") or any(slug_e not in slugs_club
                                           for slug_e in e["equipos"]):
                errores.append(f"Historial {e.get('id')}: equipos no válidos")
            if e.get("tipo") == "Plantilla" and not e.get("url"):
                errores.append(f"Historial {e.get('id')}: novedad de plantilla sin fuente")
            titular = e.get("titular") or {}
            if not titular.get("es"):
                errores.append(f"Historial {e.get('id')}: sin titular")
    # Páginas estáticas SEO: una por noticia y club en los 7 idiomas, todas
    # en el sitemap, y robots.txt apuntando al sitemap. Si falta alguna,
    # casi seguro que no se ejecutó generar_paginas.py tras tocar los datos.
    if "--sin-paginas" not in sys.argv:
        raiz = RUTA.parent.parent
        idiomas = ["es", "en", "fr", "de", "ca", "it", "zh"]
        sitemap = raiz / "sitemap.xml"
        texto_sitemap = sitemap.read_text(encoding="utf-8") if sitemap.exists() else ""
        if not texto_sitemap:
            errores.append("Falta sitemap.xml: ejecutar python3 generar_paginas.py")
        robots = raiz / "robots.txt"
        if not robots.exists() or "Sitemap: https://mundofichaje.github.io/sitemap.xml" \
                not in robots.read_text(encoding="utf-8"):
            errores.append("robots.txt debe permitir el rastreo y apuntar al sitemap "
                           "(lo genera generar_paginas.py)")
        for nombre in ("generar_paginas.py", "estatico.js", "logo.svg", "directo.js"):
            if not (raiz / nombre).exists():
                errores.append(f"Falta {nombre} (SEO estático)")
        faltan = []
        for m in movimientos:
            for idioma in idiomas:
                prefijo = "" if idioma == "es" else idioma + "/"
                ruta = raiz / prefijo / "noticia" / f"{m.get('id')}.html"
                url = f"https://mundofichaje.github.io/{prefijo}noticia/{m.get('id')}.html"
                if not ruta.exists() or ruta.stat().st_size == 0:
                    faltan.append(str(ruta.relative_to(raiz)))
                elif url not in texto_sitemap:
                    errores.append(f"sitemap.xml no lista {url}: regenerar páginas")
        for liga, slug_liga in LIGAS.items():
            for idioma in idiomas:
                prefijo = "" if idioma == "es" else idioma + "/"
                ruta = raiz / prefijo / "clasificacion" / f"{slug_liga}.html"
                url = f"https://mundofichaje.github.io/{prefijo}clasificacion/{slug_liga}.html"
                if not ruta.exists() or ruta.stat().st_size == 0:
                    faltan.append(str(ruta.relative_to(raiz)))
                elif url not in texto_sitemap:
                    errores.append(f"sitemap.xml no lista {url}: regenerar páginas")
        for liga, slug_liga in LIGAS.items():
            for idioma in idiomas:
                prefijo = "" if idioma == "es" else idioma + "/"
                ruta = raiz / prefijo / "liga" / f"{slug_liga}.html"
                url = f"https://mundofichaje.github.io/{prefijo}liga/{slug_liga}.html"
                if not ruta.exists() or ruta.stat().st_size == 0:
                    faltan.append(str(ruta.relative_to(raiz)))
                elif url not in texto_sitemap:
                    errores.append(f"sitemap.xml no lista {url}: regenerar páginas")
        for idioma in idiomas:
            prefijo = "" if idioma == "es" else idioma + "/"
            if not (raiz / prefijo / "rss.xml").exists():
                errores.append(f"Falta {prefijo}rss.xml: regenerar páginas")
        for nombre in ("manifest.webmanifest", "sitemap-noticias.xml"):
            if not (raiz / nombre).exists():
                errores.append(f"Falta {nombre}: regenerar páginas")
        for slug_club in slugs_club:
            for idioma in idiomas:
                prefijo = "" if idioma == "es" else idioma + "/"
                ruta = raiz / prefijo / "club" / f"{slug_club}.html"
                url = f"https://mundofichaje.github.io/{prefijo}club/{slug_club}.html"
                if not ruta.exists() or ruta.stat().st_size == 0:
                    faltan.append(str(ruta.relative_to(raiz)))
                elif url not in texto_sitemap:
                    errores.append(f"sitemap.xml no lista {url}: regenerar páginas")
        if faltan:
            errores.append(f"Faltan {len(faltan)} páginas estáticas (p. ej. {faltan[0]}): "
                           "ejecutar python3 generar_paginas.py antes de publicar")
        # Fichas con directo/calendario/historial (muestra: español).
        for slug_club in slugs_club:
            ruta = raiz / "club" / f"{slug_club}.html"
            if ruta.exists():
                texto_ficha = ruta.read_text(encoding="utf-8")
                for marcador in ("data-mf-directo", "calendario-lista",
                                 "Noticias del equipo"):
                    if marcador not in texto_ficha:
                        errores.append(f"Ficha {slug_club}: falta {marcador} "
                                       "(regenerar páginas)")
                        break
    if errores:
        print("JSON NO válido:")
        print("\n".join("- " + e for e in errores))
        return 1
    from collections import Counter
    print(f"JSON válido: {len(movimientos)} movimientos "
          f"{dict(Counter(m['estado'] for m in movimientos))}, "
          f"actualizado {datos['actualizado']}; "
          f"{len(equipos)} equipos con equipaciones, "
          f"{sum(len(e.get('lesionados') or []) for e in equipos.values())} lesionados, "
          f"clasificaciones de {len(LIGAS)} ligas, "
          f"{len(partidos_cal)} partidos en calendarios, "
          f"{len(entradas_hist)} entradas de historial")
    return 0


if __name__ == "__main__":
    sys.exit(main())
