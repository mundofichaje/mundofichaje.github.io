#!/usr/bin/env python3
"""Refresca data/calendarios.json (calendario completo 2026-27 de los 96
equipos: partidos jugados con resultado y próximos con fecha/hora) desde
los endpoints públicos de ESPN (site.api.espn.com), los mismos que usa
directo.js en el navegador del visitante para el marcador en directo y las
alineaciones. Sin clave, con CORS abierto (Access-Control-Allow-Origin: *)
comprobado el 2026-12-30 en las cinco ligas.

Uso en cada ronda (ver README, sección «Calendario, directo y alineaciones»):
    python3 actualizar_calendarios.py            # las cinco ligas
    python3 actualizar_calendarios.py --liga LaLiga

Por equipo se piden dos cosas: schedule?season=2026 (jugados) y
schedule?fixture=true (próximos). El mapeo slug -> id de ESPN es explícito
(abajo) y se verifica contra la lista de equipos de cada liga: si ESPN
renombra un equipo o cambia un id, el script avisa y no escribe nada.
Nada se inventa: partido sin jugar = goles null; aplazado = estado
«aplazado» tal como lo marca la fuente.
"""
import argparse
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).parent
BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
TEMPORADA = "2026-27"
ANO_TEMPORADA = 2026  # ESPN nombra la temporada por el año de inicio

# slug de la web -> (liga, código ESPN de la liga, id ESPN del equipo).
# Verificado el 2026-12-30 contra /teams de cada liga (20/20/20/18/18).
MAPEO = {
    # LaLiga (esp.1)
    "deportivo-alaves": ("LaLiga", "esp.1", "96"),
    "athletic-club": ("LaLiga", "esp.1", "93"),
    "atletico-de-madrid": ("LaLiga", "esp.1", "1068"),
    "fc-barcelona": ("LaLiga", "esp.1", "83"),
    "celta-de-vigo": ("LaLiga", "esp.1", "85"),
    "deportivo-de-la-coruna": ("LaLiga", "esp.1", "90"),
    "elche-cf": ("LaLiga", "esp.1", "3751"),
    "rcd-espanyol": ("LaLiga", "esp.1", "88"),
    "getafe-cf": ("LaLiga", "esp.1", "2922"),
    "levante-ud": ("LaLiga", "esp.1", "1538"),
    "malaga-cf": ("LaLiga", "esp.1", "99"),
    "ca-osasuna": ("LaLiga", "esp.1", "97"),
    "racing-de-santander": ("LaLiga", "esp.1", "87"),
    "rayo-vallecano": ("LaLiga", "esp.1", "101"),
    "real-betis": ("LaLiga", "esp.1", "244"),
    "real-madrid": ("LaLiga", "esp.1", "86"),
    "real-sociedad": ("LaLiga", "esp.1", "89"),
    "sevilla-fc": ("LaLiga", "esp.1", "243"),
    "valencia-cf": ("LaLiga", "esp.1", "94"),
    "villarreal-cf": ("LaLiga", "esp.1", "102"),
    # Premier League (eng.1)
    "afc-bournemouth": ("Premier League", "eng.1", "349"),
    "arsenal": ("Premier League", "eng.1", "359"),
    "aston-villa": ("Premier League", "eng.1", "362"),
    "brentford": ("Premier League", "eng.1", "337"),
    "brighton-hove-albion": ("Premier League", "eng.1", "331"),
    "chelsea": ("Premier League", "eng.1", "363"),
    "coventry-city": ("Premier League", "eng.1", "388"),
    "crystal-palace": ("Premier League", "eng.1", "384"),
    "everton": ("Premier League", "eng.1", "368"),
    "fulham": ("Premier League", "eng.1", "370"),
    "hull-city": ("Premier League", "eng.1", "306"),
    "ipswich-town": ("Premier League", "eng.1", "373"),
    "leeds-united": ("Premier League", "eng.1", "357"),
    "liverpool": ("Premier League", "eng.1", "364"),
    "manchester-city": ("Premier League", "eng.1", "382"),
    "manchester-united": ("Premier League", "eng.1", "360"),
    "newcastle-united": ("Premier League", "eng.1", "361"),
    "nottingham-forest": ("Premier League", "eng.1", "393"),
    "sunderland": ("Premier League", "eng.1", "366"),
    "tottenham-hotspur": ("Premier League", "eng.1", "367"),
    # Serie A (ita.1)
    "atalanta": ("Serie A", "ita.1", "105"),
    "bologna": ("Serie A", "ita.1", "107"),
    "cagliari": ("Serie A", "ita.1", "2925"),
    "como": ("Serie A", "ita.1", "2572"),
    "fiorentina": ("Serie A", "ita.1", "109"),
    "frosinone": ("Serie A", "ita.1", "4057"),
    "genoa": ("Serie A", "ita.1", "3263"),
    "inter": ("Serie A", "ita.1", "110"),
    "juventus": ("Serie A", "ita.1", "111"),
    "lazio": ("Serie A", "ita.1", "112"),
    "lecce": ("Serie A", "ita.1", "113"),
    "ac-milan": ("Serie A", "ita.1", "103"),
    "monza": ("Serie A", "ita.1", "4007"),
    "napoli": ("Serie A", "ita.1", "114"),
    "parma": ("Serie A", "ita.1", "115"),
    "roma": ("Serie A", "ita.1", "104"),
    "sassuolo": ("Serie A", "ita.1", "3997"),
    "torino": ("Serie A", "ita.1", "239"),
    "udinese": ("Serie A", "ita.1", "118"),
    "venezia": ("Serie A", "ita.1", "17530"),
    # Bundesliga (ger.1)
    "fc-augsburg": ("Bundesliga", "ger.1", "3841"),
    "bayer-leverkusen": ("Bundesliga", "ger.1", "131"),
    "bayern-munich": ("Bundesliga", "ger.1", "132"),
    "borussia-dortmund": ("Bundesliga", "ger.1", "124"),
    "eintracht-frankfurt": ("Bundesliga", "ger.1", "125"),
    "sc-freiburg": ("Bundesliga", "ger.1", "126"),
    "hamburger-sv": ("Bundesliga", "ger.1", "127"),
    "tsg-hoffenheim": ("Bundesliga", "ger.1", "7911"),
    "1-fc-koln": ("Bundesliga", "ger.1", "122"),
    "rb-leipzig": ("Bundesliga", "ger.1", "11420"),
    "1-fsv-mainz-05": ("Bundesliga", "ger.1", "2950"),
    "borussia-monchengladbach": ("Bundesliga", "ger.1", "268"),
    "sc-paderborn": ("Bundesliga", "ger.1", "3307"),
    "fc-schalke-04": ("Bundesliga", "ger.1", "133"),
    "sv-elversberg": ("Bundesliga", "ger.1", "10388"),
    "vfb-stuttgart": ("Bundesliga", "ger.1", "134"),
    "1-fc-union-berlin": ("Bundesliga", "ger.1", "598"),
    "werder-bremen": ("Bundesliga", "ger.1", "137"),
    # Ligue 1 (fra.1)
    "angers-sco": ("Ligue 1", "fra.1", "7868"),
    "aj-auxerre": ("Ligue 1", "fra.1", "172"),
    "stade-brestois": ("Ligue 1", "fra.1", "6997"),
    "le-havre-ac": ("Ligue 1", "fra.1", "3236"),
    "le-mans-fc": ("Ligue 1", "fra.1", "2697"),
    "rc-lens": ("Ligue 1", "fra.1", "175"),
    "losc-lille": ("Ligue 1", "fra.1", "166"),
    "fc-lorient": ("Ligue 1", "fra.1", "273"),
    "olympique-lyonnais": ("Ligue 1", "fra.1", "167"),
    "olympique-de-marseille": ("Ligue 1", "fra.1", "176"),
    "as-monaco": ("Ligue 1", "fra.1", "174"),
    "ogc-nice": ("Ligue 1", "fra.1", "2502"),
    "paris-fc": ("Ligue 1", "fra.1", "6851"),
    "paris-saint-germain": ("Ligue 1", "fra.1", "160"),
    "stade-rennais": ("Ligue 1", "fra.1", "169"),
    "rc-strasbourg": ("Ligue 1", "fra.1", "180"),
    "toulouse-fc": ("Ligue 1", "fra.1", "179"),
    "estac-troyes": ("Ligue 1", "fra.1", "170"),
}
CODIGO_LIGA = {"LaLiga": "esp.1", "Premier League": "eng.1", "Serie A": "ita.1",
               "Bundesliga": "ger.1", "Ligue 1": "fra.1"}
SLUG_POR_ID = {(codigo, espn_id): slug
               for slug, (_liga, codigo, espn_id) in MAPEO.items()}


def pedir_json(url):
    peticion = urllib.request.Request(
        url, headers={"User-Agent": "MundoFichaje/1.0 (+https://mundofichaje.github.io/)"})
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        return json.loads(respuesta.read().decode("utf-8"))


def goles(comp):
    marcador = comp.get("score")
    if isinstance(marcador, dict):
        valor = marcador.get("value")
        return int(valor) if valor is not None else None
    if marcador in (None, ""):
        return None
    try:
        return int(marcador)
    except (TypeError, ValueError):
        return None


def estado_de(tipo):
    descripcion = (tipo.get("description") or "").lower()
    if "postpon" in descripcion:
        return "aplazado"
    if "cancel" in descripcion or "abandon" in descripcion:
        return "suspendido"
    estado = tipo.get("state")
    if estado == "post":
        return "jugado"
    if estado == "in":
        return "en_juego"
    return "programado"


def partido_de(evento, liga):
    comp = evento["competitions"][0]
    codigo = CODIGO_LIGA[liga]
    lados = {}
    for c in comp["competitors"]:
        slug = SLUG_POR_ID.get((codigo, str(c["team"]["id"])))
        if not slug:
            raise ValueError(f"Equipo ESPN sin mapeo en {liga}: "
                             f"{c['team'].get('id')} {c['team'].get('displayName')}")
        lados[c.get("homeAway")] = (slug, goles(c))
    estado = estado_de(comp["status"]["type"])
    jugado = estado in ("jugado", "en_juego")
    return {
        "id": str(evento["id"]),
        "liga": liga,
        "fecha": evento["date"],  # ISO en UTC, p. ej. 2027-01-02T15:15Z
        "local": lados["home"][0],
        "visitante": lados["away"][0],
        "estado": estado,
        "goles_local": lados["home"][1] if jugado else None,
        "goles_visitante": lados["away"][1] if jugado else None,
        "estadio": (comp.get("venue") or {}).get("fullName"),
    }


def calendario_equipo(slug):
    liga, codigo, espn_id = MAPEO[slug]
    partidos = {}
    for consulta in (f"season={ANO_TEMPORADA}", "fixture=true"):
        datos = pedir_json(f"{BASE}/{codigo}/teams/{espn_id}/schedule?{consulta}")
        for evento in datos.get("events") or []:
            partido = partido_de(evento, liga)
            partidos[partido["id"]] = partido
    return slug, partidos


def verificar_mapeo(ligas):
    """La lista oficial de equipos de ESPN debe contener cada id mapeado."""
    nombres = {}
    for liga in ligas:
        codigo = CODIGO_LIGA[liga]
        datos = pedir_json(f"{BASE}/{codigo}/teams?limit=100")
        equipos = datos["sports"][0]["leagues"][0]["teams"]
        por_id = {str(e["team"]["id"]): e["team"]["displayName"] for e in equipos}
        esperados = {espn_id: slug for slug, (l, _c, espn_id) in MAPEO.items()
                     if l == liga}
        if set(por_id) != set(esperados):
            raise ValueError(
                f"{liga}: ESPN lista {sorted(por_id)} y el mapeo espera "
                f"{sorted(esperados)}; revisar MAPEO antes de publicar")
        for espn_id, slug in esperados.items():
            nombres[slug] = por_id[espn_id]
    return nombres


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--liga", choices=sorted(CODIGO_LIGA),
                        help="refrescar solo esta liga (conserva las demás)")
    args = parser.parse_args()
    ligas = [args.liga] if args.liga else list(CODIGO_LIGA)

    ruta = RAIZ / "data" / "calendarios.json"
    anterior = json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else {}
    nombres = dict((anterior.get("equipos") or {}))
    nombres_espn = verificar_mapeo(ligas)
    slugs = [s for s, (l, _c, _i) in MAPEO.items() if l in ligas]
    partidos = {}
    if args.liga:  # conservar los partidos de las ligas no refrescadas
        for p in anterior.get("partidos") or []:
            if p["liga"] not in ligas:
                partidos[p["id"]] = p
    with ThreadPoolExecutor(max_workers=8) as pool:
        for _slug, suyos in pool.map(calendario_equipo, slugs):
            partidos.update(suyos)

    equipos = {}
    for slug, (liga, codigo, espn_id) in MAPEO.items():
        previo = nombres.get(slug) or {}
        equipos[slug] = {
            "liga": liga,
            "codigo": codigo,
            "espn_id": espn_id,
            "espn_nombre": nombres_espn.get(slug) or previo.get("espn_nombre"),
        }
    lista = sorted(partidos.values(), key=lambda p: (p["fecha"], p["id"]))
    # Control de cordura: cada equipo, 2 x (equipos de su liga - 1) partidos.
    por_equipo = {slug: 0 for slug in MAPEO}
    for p in lista:
        por_equipo[p["local"]] += 1
        por_equipo[p["visitante"]] += 1
    for slug, (liga, _c, _i) in MAPEO.items():
        n = sum(1 for l, _c2, _i2 in MAPEO.values() if l == liga)
        if por_equipo[slug] != 2 * (n - 1):
            raise ValueError(f"{slug}: {por_equipo[slug]} partidos, "
                             f"esperados {2 * (n - 1)} en {liga}")
    datos = {
        "actualizado": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "temporada": TEMPORADA,
        "fuente": "ESPN (site.api.espn.com)",
        "fuente_url": "https://www.espn.com/soccer/",
        "equipos": equipos,
        "partidos": lista,
    }
    # Un partido por línea: diff legible entre rondas y archivo compacto.
    lineas = ["{",
              f' "actualizado": {json.dumps(datos["actualizado"])},',
              f' "temporada": {json.dumps(TEMPORADA)},',
              f' "fuente": {json.dumps(datos["fuente"], ensure_ascii=False)},',
              f' "fuente_url": {json.dumps(datos["fuente_url"])},',
              ' "equipos": {']
    lineas += [f'  {json.dumps(s)}: {json.dumps(e, ensure_ascii=False)},'
               for s, e in equipos.items()]
    lineas[-1] = lineas[-1].rstrip(",")
    lineas += [' },', ' "partidos": [']
    lineas += ["  " + json.dumps(p, ensure_ascii=False) + "," for p in lista]
    lineas[-1] = lineas[-1].rstrip(",")
    lineas += [" ]", "}"]
    ruta.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    jugados = sum(1 for p in lista if p["estado"] == "jugado")
    print(f"data/calendarios.json: {len(lista)} partidos de {len(equipos)} "
          f"equipos ({jugados} jugados, {len(lista) - jugados} por jugar) "
          f"de {', '.join(ligas)}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
