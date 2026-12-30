#!/usr/bin/env python3
"""Alimenta data/historial-equipos.json: el historial día a día de noticias
de cada equipo (Jose, 2026-12-30).

data/movimientos.json sustituye cada historia cuando se mueve (un solo item
por historia); el historial, en cambio, ACUMULA: cada historia nueva o
actualizada deja una entrada fechada en los equipos implicados (origen,
destino o mención en titular/detalle, el mismo criterio de «Noticias del
equipo» de la ficha), enlazando a la noticia.

Uso en cada ronda, después de editar data/movimientos.json y antes de
generar_paginas.py:
    python3 actualizar_historial.py

Es idempotente y no duplica: la clave de una entrada es (id, fecha, estado).
Si la misma historia se corrige el mismo día con el mismo estado, su entrada
se actualiza en el sitio; si cambia de fecha o de estado (p. ej. Rumor ->
Muy cerca -> Oficial), deja una entrada nueva y la anterior queda como
historia del equipo. Las entradas de historias ya retiradas del mercado se
conservan (la ficha las muestra sin enlace si la noticia ya no existe).

Siembra inicial (2026-12-30): las 48 historias vigentes, fechadas con la
fecha de cada item (su última actualización registrada).
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).parent
sys.path.insert(0, str(RAIZ))
from generar_paginas import Clubes, cargar_js_json  # noqa: E402


def entrada_de(m, equipos):
    titular = {"es": (m.get("articulo") or {}).get("titular", "")}
    for idioma, articulo in (m.get("articulo_i18n") or {}).items():
        titular[idioma] = (articulo or {}).get("titular", "")
    return {
        "fecha": m["fecha"],
        "id": m["id"],
        "jugador": m["jugador"],
        "tipo": m["tipo"],
        "estado": m["estado"],
        "desde": m["desde"],
        "hacia": m["hacia"],
        "equipos": sorted(equipos),
        "titular": titular,
    }


def main():
    datos = json.loads((RAIZ / "data" / "movimientos.json").read_text(encoding="utf-8"))
    movimientos = datos["movimientos"]
    clubes = Clubes(cargar_js_json("clubes.js"), cargar_js_json("escudos.js"))
    equipos_por_historia = {}
    for slug in clubes.fichas:
        noticias, *_ = clubes.movimientos_de(slug, movimientos)
        for m in noticias:
            equipos_por_historia.setdefault(m["id"], set()).add(slug)

    ruta = RAIZ / "data" / "historial-equipos.json"
    anterior = json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else {}
    entradas = {}
    for e in anterior.get("entradas") or []:
        entradas[(e["id"], e["fecha"], e["estado"])] = e
    nuevas = actualizadas = 0
    for m in movimientos:
        equipos = equipos_por_historia.get(m["id"]) or set()
        if not equipos:
            continue  # historia sin equipo de las 5 ligas: no va a ninguna ficha
        clave = (m["id"], m["fecha"], m["estado"])
        entrada = entrada_de(m, equipos)
        if clave not in entradas:
            nuevas += 1
        elif entradas[clave] != entrada:
            actualizadas += 1
        entradas[clave] = entrada
    lista = sorted(entradas.values(),
                   key=lambda e: (e["fecha"], e["id"]), reverse=True)
    salida = {
        "actualizado": str(datos.get("actualizado", ""))[:10],
        "nota": ("Historial acumulado de noticias por equipo: una entrada por "
                 "historia, fecha y estado; lo alimenta actualizar_historial.py "
                 "en cada ronda sin duplicar."),
        "entradas": lista,
    }
    lineas = ["{",
              f' "actualizado": {json.dumps(salida["actualizado"])},',
              f' "nota": {json.dumps(salida["nota"], ensure_ascii=False)},',
              ' "entradas": [']
    lineas += ["  " + json.dumps(e, ensure_ascii=False) + "," for e in lista]
    if lista:
        lineas[-1] = lineas[-1].rstrip(",")
    lineas += [" ]", "}"]
    ruta.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    por_equipo = {}
    for e in lista:
        for slug in e["equipos"]:
            por_equipo[slug] = por_equipo.get(slug, 0) + 1
    print(f"data/historial-equipos.json: {len(lista)} entradas "
          f"({nuevas} nuevas, {actualizadas} actualizadas) en "
          f"{len(por_equipo)} equipos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
