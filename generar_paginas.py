#!/usr/bin/env python3
"""Genera las páginas estáticas SEO de Mundo Fichaje.

Por qué existe: la portada es una SPA con hash routing (#/noticia/<id>) y
Google no indexa cada noticia como página propia. Este script convierte los
datos que ya tenemos (data/movimientos.json con articulo + articulo_i18n en
7 idiomas, clubes.js con las 96 fichas y escudos.js) en HTML estático con
URL limpia y estable, para que cada noticia y cada club puedan aparecer en
Google como página propia:

  es:  /noticia/<id>.html          /club/<slug>.html
  en:  /en/noticia/<id>.html       /en/club/<slug>.html   (fr/de/ca/it/zh igual)

Cada página lleva el contenido completo en el HTML servido (sin depender de
JS para el texto), title/meta description propios, canonical a sí misma,
hreflang entre las 7 versiones + x-default al español, Open Graph/Twitter
con la foto y JSON-LD (NewsArticle en noticias, SportsTeam en clubes).
También genera sitemap.xml, robots.txt y la lista <noscript> de enlaces de
la portada (entre los marcadores MF-ENLACES-SEO de index.html).

Flujo de cada ronda (ver README):
  1. Editar data/movimientos.json (sustituir, no acumular; mismo id).
  2. python3 generar_paginas.py     <- regenera páginas + sitemap + robots
  3. python3 actualizar_datos.py    <- valida datos Y que exista página
                                       estática por cada noticia/club
  4. Publicar el snapshot de texto completo a GitHub Pages.

Sin dependencias: solo la librería estándar. Determinista: no incrusta la
hora de generación, así regenerar sin cambios de datos no ensucia el repo.
Las páginas de historias/clubes que ya no están en los datos se borran en
local; ojo, el snapshot de GitHub no puede borrar archivos remotos, así que
una página retirada deja de estar en el sitemap pero seguiría en el repo
hasta borrarla a mano en GitHub (documentado en el README).

Si algún día cambia el dominio (p. ej. dominio propio), cambiar BASE aquí y
regenerar: canonical, hreflang, sitemap y robots salen de esa constante.
Para añadir un idioma: añadirlo a IDIOMAS/UI/MESES/PAISES, traducir
articulo_i18n/detalle_i18n en los datos y el diccionario I18N de app.js.
"""
import html
import json
import re
import sys
import unicodedata
from datetime import date, datetime, timedelta, timezone
from email.utils import format_datetime
from urllib.parse import quote
from pathlib import Path

RAIZ = Path(__file__).parent
BASE = "https://mundofichaje.github.io"
IDIOMAS = ["es", "en", "fr", "de", "ca", "it", "zh"]
NOMBRES_IDIOMA = {"es": "Español", "en": "English", "fr": "Français",
                  "de": "Deutsch", "ca": "Català", "it": "Italiano", "zh": "中文"}
# Fecha en que se obtuvieron las fichas de clubes.js (consta en su cabecera);
# lastmod de reserva para clubes sin noticias todavía.
FECHA_FICHAS = "2026-12-29"

MESES = {
    "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
           "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    "en": ["January", "February", "March", "April", "May", "June", "July",
           "August", "September", "October", "November", "December"],
    "fr": ["janvier", "février", "mars", "avril", "mai", "juin", "juillet",
           "août", "septembre", "octobre", "novembre", "décembre"],
    "de": ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
           "August", "September", "Oktober", "November", "Dezember"],
    "ca": ["gener", "febrer", "març", "abril", "maig", "juny", "juliol",
           "agost", "setembre", "octubre", "novembre", "desembre"],
    "it": ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
           "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
    "zh": ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月",
           "10月", "11月", "12月"],
}
# Países tal como vienen en clubes.js (en español) -> cada idioma.
PAISES = {
    "España": {"es": "España", "en": "Spain", "fr": "Espagne", "de": "Spanien",
               "ca": "Espanya", "it": "Spagna", "zh": "西班牙"},
    "Reino Unido": {"es": "Reino Unido", "en": "United Kingdom", "fr": "Royaume-Uni",
                    "de": "Vereinigtes Königreich", "ca": "Regne Unit",
                    "it": "Regno Unito", "zh": "英国"},
    "Italia": {"es": "Italia", "en": "Italy", "fr": "Italie", "de": "Italien",
               "ca": "Itàlia", "it": "Italia", "zh": "意大利"},
    "Alemania": {"es": "Alemania", "en": "Germany", "fr": "Allemagne",
                 "de": "Deutschland", "ca": "Alemanya", "it": "Germania", "zh": "德国"},
    "Francia": {"es": "Francia", "en": "France", "fr": "France", "de": "Frankreich",
                "ca": "França", "it": "Francia", "zh": "法国"},
    "Mónaco": {"es": "Mónaco", "en": "Monaco", "fr": "Monaco", "de": "Monaco",
               "ca": "Mònaco", "it": "Monaco", "zh": "摩纳哥"},
}

# Textos de interfaz de las páginas estáticas. Los estados/tipos/etiquetas
# coinciden con el diccionario I18N de app.js (misma voz en toda la web).
UI = {
    "es": dict(lema="Rumores, oficiales y última hora del mercado", volver="← Volver a la portada",
               inicio="Inicio", ultimaHora="ÚLTIMA HORA", fuente="Fuentes", leerNoticia="Leer la noticia",
               foto="Foto", fotosReales="Fotos reales", origen="origen", destino="destino",
               publicidad="Publicidad", publicidadAria="Espacio publicitario",
               estados={"Oficial": "Oficial", "Muy cerca": "Muy cerca", "Rumor": "Rumor"},
               tipos={"Fichaje": "Fichaje", "Cesión": "Cesión", "Salida": "Salida",
                      "Renovación": "Renovación", "Lesión": "Lesión", "Plantilla": "Plantilla"},
               altPartido="{j} en un partido", altDiptico="Díptico de fotografías reales de partido: {a} y {b}",
               altFotoClub="{a}, club de origen", altFotoClub2="{a}, club de destino",
               deA="De {a} a {b}", relacionadas="Más noticias del mercado", agenteLibre="Agente libre", destinoConcretar="Destino por concretar",
               clubLiga="Liga", clubFundacion="Fundación", clubEstadio="Estadio", clubAforo="Aforo",
               clubCiudad="Ciudad", clubPais="País", datosFuente="Datos: Wikipedia",
               noticiasClub="Noticias del equipo", altas="Altas", bajas="Bajas", lesionados="Lesionados", sinAltasOficiales="Sin altas oficiales todavía", sinBajasOficiales="Sin bajas oficiales todavía",
               sinMovimientosClub="Sin movimientos registrados en la web todavía",
               equipaciones="Equipaciones 2026-27", primeraEquipacion="Primera equipación",
               segundaEquipacion="Segunda equipación", terceraEquipacion="Tercera equipación",
               sinTercera="Sin tercera equipación registrada esta temporada",
               camiseta="Camiseta", pantalon="Pantalón", medias="Medias",
               sinBajas="Sin bajas confirmadas", desdeFecha="desde el", vueltaEstimada="Vuelta estimada",
               clasificacion="Clasificación", clasificacionDe="Clasificación — {l}",
               verClasificacion="Ver la clasificación completa",
               tablaCabecera=["Pos", "Equipo", "PJ", "G", "E", "P", "GF", "GC", "DG", "Pts"],
               zonas={"champions": "Champions League", "europa": "Europa League",
                      "conference": "Conference League", "descenso": "Descenso",
                      "playoff_descenso": "Playoff de descenso"},
               posicionClub="Posición en la clasificación: {n}º",
               clasifTitulo="Clasificación {l} 2026-27: puntos y posiciones | Mundo Fichaje",
               clasifDesc="Clasificación de {l} 2026-27 actualizada: posición, partidos, victorias, goles y puntos de cada equipo, con las zonas de Champions, Europa y descenso.",
               clasifIntro="Así va {l} en la temporada 2026-27. Pincha un equipo para ver su ficha completa: equipaciones, lesionados, fichajes y todas sus noticias del mercado.",
               colores={"blanco": "blanco", "negro": "negro", "gris": "gris", "rojo": "rojo",
                        "granate": "granate", "rosa": "rosa", "naranja": "naranja", "amarillo": "amarillo",
                        "dorado": "dorado", "verde": "verde", "azul": "azul", "azul_marino": "azul marino",
                        "celeste": "celeste", "turquesa": "turquesa", "morado": "morado",
                        "marron": "marrón", "crema": "crema"},
               verEnMercado="Ver en el mercado",
               clubTitulo="Fichajes {n}: altas, bajas y rumores | Mundo Fichaje",
               clubIntro="{n} juega en {liga}. Fundado en {fundacion}, su estadio es {estadio} "
                         "({aforo} espectadores), en {ciudad}, {pais}. Aquí tienes sus fichajes, "
                         "rumores, altas, bajas y lesionados del mercado, cada noticia con su fuente.",
               clubDesc="Fichajes del {n}: altas, bajas, rumores y lesionados del mercado, con su fuente. "
                        "Fundado en {fundacion}, juega en {estadio} ({aforo} espectadores).",
               pie1="<strong>Mundo Fichaje</strong> · Mercado de invierno 2027 · Datos actualizados automáticamente con fuentes verificadas.",
               pieNota1="Web de aficionados sin afiliación con clubes ni ligas. Los escudos y nombres de clubes y ligas pertenecen a sus propietarios y se muestran solo para identificarlos.",
               privacidad="Política de privacidad", cookies="Política de cookies", configurar="Configurar cookies",
               pieNota2="Fotos de jugadores: Wikimedia Commons con licencia libre, autor y licencia en cada noticia. Cuando no hay foto libre, se usa un díptico de fotografías reales de partido."),
    "en": dict(lema="Transfer rumours, done deals and latest market news", volver="← Back to the front page",
               inicio="Home", ultimaHora="BREAKING", fuente="Sources", leerNoticia="Read the story",
               foto="Photo", fotosReales="Real photos", origen="origin", destino="destination",
               publicidad="Advertisement", publicidadAria="Advertising space",
               estados={"Oficial": "Official", "Muy cerca": "Very close", "Rumor": "Rumour"},
               tipos={"Fichaje": "Signing", "Cesión": "Loan", "Salida": "Departure",
                      "Renovación": "Renewal", "Lesión": "Injury", "Plantilla": "Squad news"},
               altPartido="{j} in a match", altDiptico="Diptych of real match photographs: {a} and {b}",
               altFotoClub="{a}, the club he is leaving", altFotoClub2="{a}, the destination club",
               deA="From {a} to {b}", relacionadas="More transfer news", agenteLibre="Free agent", destinoConcretar="Destination to be decided",
               clubLiga="League", clubFundacion="Founded", clubEstadio="Stadium", clubAforo="Capacity",
               clubCiudad="City", clubPais="Country", datosFuente="Data: Wikipedia",
               noticiasClub="Team news", altas="Arrivals", bajas="Departures", lesionados="Injured players", sinAltasOficiales="No official arrivals yet", sinBajasOficiales="No official departures yet",
               sinMovimientosClub="No moves registered on this site yet",
               equipaciones="Kits 2026-27", primeraEquipacion="Home kit",
               segundaEquipacion="Away kit", terceraEquipacion="Third kit",
               sinTercera="No third kit registered this season",
               camiseta="Shirt", pantalon="Shorts", medias="Socks",
               sinBajas="No confirmed absences", desdeFecha="since", vueltaEstimada="Expected return",
               clasificacion="League table", clasificacionDe="{l} table",
               verClasificacion="View the full table",
               tablaCabecera=["Pos", "Team", "P", "W", "D", "L", "GF", "GA", "GD", "Pts"],
               zonas={"champions": "Champions League", "europa": "Europa League",
                      "conference": "Conference League", "descenso": "Relegation",
                      "playoff_descenso": "Relegation play-off"},
               posicionClub="Table position: {n}",
               clasifTitulo="{l} table 2026-27: points and positions | Mundo Fichaje",
               clasifDesc="Updated {l} 2026-27 league table: position, played, wins, goals and points for every team, with Champions League, Europa League and relegation zones.",
               clasifIntro="This is how {l} stands in 2026-27. Click a team for its full file: kits, injured players, transfers and every market story about them.",
               colores={"blanco": "white", "negro": "black", "gris": "grey", "rojo": "red",
                        "granate": "maroon", "rosa": "pink", "naranja": "orange", "amarillo": "yellow",
                        "dorado": "gold", "verde": "green", "azul": "blue", "azul_marino": "navy blue",
                        "celeste": "sky blue", "turquesa": "turquoise", "morado": "purple",
                        "marron": "brown", "crema": "cream"},
               verEnMercado="See in the market",
               clubTitulo="{n} transfers: signings, departures and rumours | Mundo Fichaje",
               clubIntro="{n} play in {liga}. Founded in {fundacion}, their stadium is {estadio} "
                         "({aforo} seats), in {ciudad}, {pais}. Here are their transfers, rumours, "
                         "arrivals, departures and injuries this window, each story with its source.",
               clubDesc="{n} transfers: signings, departures, rumours and injuries this window, each with "
                        "its source. Founded in {fundacion}, they play at {estadio} ({aforo} seats).",
               pie1="<strong>Mundo Fichaje</strong> · Winter market 2027 · Data updated automatically from verified sources.",
               pieNota1="Fan site with no affiliation to clubs or leagues. Club and league crests and names belong to their owners and are shown only to identify them.",
               privacidad="Privacy policy", cookies="Cookie policy", configurar="Cookie settings",
               pieNota2="Player photos: Wikimedia Commons under a free licence, author and licence on each story. When no free photo exists, a diptych of real match photographs is used."),
    "fr": dict(lema="Rumeurs, officialisations et dernières nouvelles du mercato", volver="← Retour à la page d'accueil",
               inicio="Accueil", ultimaHora="DERNIÈRE MINUTE", fuente="Sources", leerNoticia="Lire l'article",
               foto="Photo", fotosReales="Photos réelles", origen="origine", destino="destination",
               publicidad="Publicité", publicidadAria="Espace publicitaire",
               estados={"Oficial": "Officiel", "Muy cerca": "Très proche", "Rumor": "Rumeur"},
               tipos={"Fichaje": "Recrutement", "Cesión": "Prêt", "Salida": "Départ",
                      "Renovación": "Prolongation", "Lesión": "Blessure", "Plantilla": "Effectif"},
               altPartido="{j} en match", altDiptico="Diptyque de photographies réelles de match : {a} et {b}",
               altFotoClub="{a}, club de départ", altFotoClub2="{a}, club de destination",
               deA="De {a} à {b}", relacionadas="Plus d'actualités du mercato", agenteLibre="Agent libre", destinoConcretar="Destination à déterminer",
               clubLiga="Championnat", clubFundacion="Fondation", clubEstadio="Stade", clubAforo="Capacité",
               clubCiudad="Ville", clubPais="Pays", datosFuente="Données : Wikipédia",
               noticiasClub="Actualités de l'équipe", altas="Arrivées", bajas="Départs", lesionados="Blessés", sinAltasOficiales="Aucune arrivée officielle pour le moment", sinBajasOficiales="Aucun départ officiel pour le moment",
               sinMovimientosClub="Aucun mouvement enregistré sur le site pour le moment",
               equipaciones="Tenues 2026-27", primeraEquipacion="Tenue domicile",
               segundaEquipacion="Tenue extérieur", terceraEquipacion="Troisième tenue",
               sinTercera="Pas de troisième tenue enregistrée cette saison",
               camiseta="Maillot", pantalon="Short", medias="Chaussettes",
               sinBajas="Aucune absence confirmée", desdeFecha="depuis le", vueltaEstimada="Retour estimé",
               clasificacion="Classement", clasificacionDe="Classement — {l}",
               verClasificacion="Voir le classement complet",
               tablaCabecera=["Pos", "Équipe", "J", "G", "N", "P", "BP", "BC", "Diff", "Pts"],
               zonas={"champions": "Ligue des champions", "europa": "Ligue Europa",
                      "conference": "Ligue Conférence", "descenso": "Relégation",
                      "playoff_descenso": "Barrage de relégation"},
               posicionClub="Position au classement : {n}",
               clasifTitulo="Classement {l} 2026-27 : points et positions | Mundo Fichaje",
               clasifDesc="Classement de {l} 2026-27 à jour : position, matchs, victoires, buts et points de chaque équipe, avec les zones Ligue des champions, Ligue Europa et relégation.",
               clasifIntro="Voici le classement de {l} en 2026-27. Cliquez sur une équipe pour sa fiche complète : tenues, blessés, transferts et toutes ses actualités du mercato.",
               colores={"blanco": "blanc", "negro": "noir", "gris": "gris", "rojo": "rouge",
                        "granate": "bordeaux", "rosa": "rose", "naranja": "orange", "amarillo": "jaune",
                        "dorado": "doré", "verde": "vert", "azul": "bleu", "azul_marino": "bleu marine",
                        "celeste": "bleu ciel", "turquesa": "turquoise", "morado": "violet",
                        "marron": "marron", "crema": "crème"},
               verEnMercado="Voir sur le mercato",
               clubTitulo="Mercato {n} : arrivées, départs et rumeurs | Mundo Fichaje",
               clubIntro="{n} joue en {liga}. Fondé en {fundacion}, son stade est {estadio} "
                         "({aforo} places), à {ciudad}, {pais}. Voici ses transferts, rumeurs, "
                         "arrivées, départs et blessés du mercato, chaque article avec sa source.",
               clubDesc="Mercato de {n} : arrivées, départs, rumeurs et blessés, avec leur source. "
                        "Fondé en {fundacion}, le club joue à {estadio} ({aforo} places).",
               pie1="<strong>Mundo Fichaje</strong> · Mercato d'hiver 2027 · Données mises à jour automatiquement à partir de sources vérifiées.",
               pieNota1="Site de supporters sans affiliation avec les clubs ni les ligues. Les écussons et noms des clubs et ligues appartiennent à leurs propriétaires et ne sont montrés que pour les identifier.",
               privacidad="Politique de confidentialité", cookies="Politique de cookies", configurar="Configurer les cookies",
               pieNota2="Photos des joueurs : Wikimedia Commons sous licence libre, auteur et licence sur chaque article. Quand il n'y a pas de photo libre, un diptyque de photographies réelles de match est utilisé."),
    "de": dict(lema="Gerüchte, offizielle Transfers und Aktuelles vom Markt", volver="← Zurück zur Startseite",
               inicio="Start", ultimaHora="EILMELDUNG", fuente="Quellen", leerNoticia="Artikel lesen",
               foto="Foto", fotosReales="Echte Fotos", origen="Herkunft", destino="Ziel",
               publicidad="Werbung", publicidadAria="Werbefläche",
               estados={"Oficial": "Offiziell", "Muy cerca": "Sehr nah", "Rumor": "Gerücht"},
               tipos={"Fichaje": "Verpflichtung", "Cesión": "Leihe", "Salida": "Abgang",
                      "Renovación": "Verlängerung", "Lesión": "Verletzung", "Plantilla": "Kader"},
               altPartido="{j} in einem Spiel", altDiptico="Diptychon echter Spielfotos: {a} und {b}",
               altFotoClub="{a}, abgebender Verein", altFotoClub2="{a}, Zielverein",
               deA="Von {a} zu {b}", relacionadas="Mehr vom Transfermarkt", agenteLibre="Vereinslos", destinoConcretar="Ziel noch offen",
               clubLiga="Liga", clubFundacion="Gründung", clubEstadio="Stadion", clubAforo="Kapazität",
               clubCiudad="Stadt", clubPais="Land", datosFuente="Daten: Wikipedia",
               noticiasClub="Teamnachrichten", altas="Zugänge", bajas="Abgänge", lesionados="Verletzte", sinAltasOficiales="Noch keine offiziellen Zugänge", sinBajasOficiales="Noch keine offiziellen Abgänge",
               sinMovimientosClub="Noch keine Transfers auf dieser Seite registriert",
               equipaciones="Trikots 2026-27", primeraEquipacion="Heimtrikot",
               segundaEquipacion="Auswärtstrikot", terceraEquipacion="Ausweichtrikot",
               sinTercera="Kein drittes Trikot in dieser Saison registriert",
               camiseta="Trikot", pantalon="Hose", medias="Stutzen",
               sinBajas="Keine bestätigten Ausfälle", desdeFecha="seit", vueltaEstimada="Erwartete Rückkehr",
               clasificacion="Tabelle", clasificacionDe="Tabelle — {l}",
               verClasificacion="Gesamte Tabelle ansehen",
               tablaCabecera=["Pos", "Team", "Sp", "S", "U", "N", "T", "GT", "Diff", "Pkt"],
               zonas={"champions": "Champions League", "europa": "Europa League",
                      "conference": "Conference League", "descenso": "Abstieg",
                      "playoff_descenso": "Relegationsplatz"},
               posicionClub="Tabellenplatz: {n}",
               clasifTitulo="Tabelle {l} 2026-27: Punkte und Plätze | Mundo Fichaje",
               clasifDesc="Aktuelle Tabelle der {l} 2026-27: Platz, Spiele, Siege, Tore und Punkte aller Teams, mit Champions-League-, Europa-League- und Abstiegszonen.",
               clasifIntro="So steht die {l} in der Saison 2026-27. Ein Klick auf ein Team öffnet seine komplette Akte: Trikots, Verletzte, Transfers und alle Marktgeschichten.",
               colores={"blanco": "Weiß", "negro": "Schwarz", "gris": "Grau", "rojo": "Rot",
                        "granate": "Weinrot", "rosa": "Rosa", "naranja": "Orange", "amarillo": "Gelb",
                        "dorado": "Gold", "verde": "Grün", "azul": "Blau", "azul_marino": "Dunkelblau",
                        "celeste": "Hellblau", "turquesa": "Türkis", "morado": "Lila",
                        "marron": "Braun", "crema": "Creme"},
               verEnMercado="Auf dem Markt ansehen",
               clubTitulo="{n} Transfers: Zugänge, Abgänge und Gerüchte | Mundo Fichaje",
               clubIntro="{n} spielt in der {liga}. Gegründet {fundacion}, Stadion {estadio} "
                         "({aforo} Plätze) in {ciudad}, {pais}. Hier stehen Transfers, Gerüchte, "
                         "Zugänge, Abgänge und Verletzte dieses Fensters, jede Nachricht mit Quelle.",
               clubDesc="Transfers von {n}: Zugänge, Abgänge, Gerüchte und Verletzte, jeweils mit Quelle. "
                        "Gegründet {fundacion}, Stadion {estadio} ({aforo} Plätze).",
               pie1="<strong>Mundo Fichaje</strong> · Wintermarkt 2027 · Daten automatisch aus geprüften Quellen aktualisiert.",
               pieNota1="Fanseite ohne Verbindung zu Vereinen oder Ligen. Wappen und Namen der Vereine und Ligen gehören ihren Eigentümern und werden nur zur Identifizierung gezeigt.",
               privacidad="Datenschutzerklärung", cookies="Cookie-Richtlinie", configurar="Cookies konfigurieren",
               pieNota2="Spielerfotos: Wikimedia Commons unter freier Lizenz, Autor und Lizenz in jedem Artikel. Gibt es kein freies Foto, wird ein Diptychon echter Spielfotos verwendet."),
    "ca": dict(lema="Rumors, oficials i última hora del mercat", volver="← Tornar a la portada",
               inicio="Inici", ultimaHora="ÚLTIMA HORA", fuente="Fonts", leerNoticia="Llegeix la notícia",
               foto="Foto", fotosReales="Fotos reals", origen="origen", destino="destinació",
               publicidad="Publicitat", publicidadAria="Espai publicitari",
               estados={"Oficial": "Oficial", "Muy cerca": "Molt a prop", "Rumor": "Rumor"},
               tipos={"Fichaje": "Fitxatge", "Cesión": "Cessió", "Salida": "Sortida",
                      "Renovación": "Renovació", "Lesión": "Lesió", "Plantilla": "Plantilla"},
               altPartido="{j} en un partit", altDiptico="Díptic de fotografies reals de partit: {a} i {b}",
               altFotoClub="{a}, club d'origen", altFotoClub2="{a}, club de destinació",
               deA="De {a} a {b}", relacionadas="Més notícies del mercat", agenteLibre="Agent lliure", destinoConcretar="Destinació per concretar",
               clubLiga="Lliga", clubFundacion="Fundació", clubEstadio="Estadi", clubAforo="Aforament",
               clubCiudad="Ciutat", clubPais="País", datosFuente="Dades: Viquipèdia",
               noticiasClub="Notícies de l'equip", altas="Altes", bajas="Baixes", lesionados="Lesionats", sinAltasOficiales="Encara no hi ha altes oficials", sinBajasOficiales="Encara no hi ha baixes oficials",
               sinMovimientosClub="Encara no hi ha moviments registrats a la web",
               equipaciones="Equipacions 2026-27", primeraEquipacion="Primera equipació",
               segundaEquipacion="Segona equipació", terceraEquipacion="Tercera equipació",
               sinTercera="Sense tercera equipació registrada aquesta temporada",
               camiseta="Samarreta", pantalon="Pantaló", medias="Mitges",
               sinBajas="Sense baixes confirmades", desdeFecha="des del", vueltaEstimada="Tornada estimada",
               clasificacion="Classificació", clasificacionDe="Classificació — {l}",
               verClasificacion="Veure la classificació completa",
               tablaCabecera=["Pos", "Equip", "PJ", "G", "E", "P", "GF", "GC", "DG", "Pts"],
               zonas={"champions": "Champions League", "europa": "Europa League",
                      "conference": "Conference League", "descenso": "Descens",
                      "playoff_descenso": "Playoff de descens"},
               posicionClub="Posició a la classificació: {n}",
               clasifTitulo="Classificació {l} 2026-27: punts i posicions | Mundo Fichaje",
               clasifDesc="Classificació de {l} 2026-27 actualitzada: posició, partits, victòries, gols i punts de cada equip, amb les zones de Champions, Europa i descens.",
               clasifIntro="Així va {l} la temporada 2026-27. Clica un equip per veure la seva fitxa completa: equipacions, lesionats, fitxatges i totes les seves notícies del mercat.",
               colores={"blanco": "blanc", "negro": "negre", "gris": "gris", "rojo": "vermell",
                        "granate": "granat", "rosa": "rosa", "naranja": "taronja", "amarillo": "groc",
                        "dorado": "daurat", "verde": "verd", "azul": "blau", "azul_marino": "blau marí",
                        "celeste": "celeste", "turquesa": "turquesa", "morado": "morat",
                        "marron": "marró", "crema": "crema"},
               verEnMercado="Veure al mercat",
               clubTitulo="Fitxatges {n}: altes, baixes i rumors | Mundo Fichaje",
               clubIntro="El {n} juga a {liga}. Fundat el {fundacion}, el seu estadi és {estadio} "
                         "({aforo} espectadors), a {ciudad}, {pais}. Aquí tens els seus fitxatges, "
                         "rumors, altes, baixes i lesionats del mercat, cada notícia amb la seva font.",
               clubDesc="Fitxatges del {n}: altes, baixes, rumors i lesionats del mercat, amb la seva font. "
                        "Fundat el {fundacion}, juga a {estadio} ({aforo} espectadors).",
               pie1="<strong>Mundo Fichaje</strong> · Mercat d'hivern 2027 · Dades actualitzades automàticament amb fonts verificades.",
               pieNota1="Web d'aficionats sense afiliació amb clubs ni lligues. Els escuts i noms de clubs i lligues pertanyen als seus propietaris i es mostren només per identificar-los.",
               privacidad="Política de privadesa", cookies="Política de galetes", configurar="Configura les galetes",
               pieNota2="Fotos de jugadors: Wikimedia Commons amb llicència lliure, autor i llicència a cada notícia. Quan no hi ha foto lliure, s'usa un díptic de fotografies reals de partit."),
    "it": dict(lema="Voci, ufficialità e ultime notizie di mercato", volver="← Torna alla home",
               inicio="Home", ultimaHora="ULTIM'ORA", fuente="Fonti", leerNoticia="Leggi la notizia",
               foto="Foto", fotosReales="Foto reali", origen="origine", destino="destinazione",
               publicidad="Pubblicità", publicidadAria="Spazio pubblicitario",
               estados={"Oficial": "Ufficiale", "Muy cerca": "Molto vicino", "Rumor": "Voce"},
               tipos={"Fichaje": "Acquisto", "Cesión": "Prestito", "Salida": "Cessione",
                      "Renovación": "Rinnovo", "Lesión": "Infortunio", "Plantilla": "Rosa"},
               altPartido="{j} in partita", altDiptico="Dittico di fotografie reali di partita: {a} e {b}",
               altFotoClub="{a}, club di partenza", altFotoClub2="{a}, club di destinazione",
               deA="Da {a} a {b}", relacionadas="Altre notizie di mercato", agenteLibre="Svincolato", destinoConcretar="Destinazione da definire",
               clubLiga="Campionato", clubFundacion="Fondazione", clubEstadio="Stadio", clubAforo="Capienza",
               clubCiudad="Città", clubPais="Paese", datosFuente="Dati: Wikipedia",
               noticiasClub="Notizie della squadra", altas="Acquisti", bajas="Cessioni", lesionados="Infortunati", sinAltasOficiales="Nessun acquisto ufficiale finora", sinBajasOficiales="Nessuna cessione ufficiale finora",
               sinMovimientosClub="Nessun movimento ancora registrato sul sito",
               equipaciones="Divise 2026-27", primeraEquipacion="Prima divisa",
               segundaEquipacion="Seconda divisa", terceraEquipacion="Terza divisa",
               sinTercera="Nessuna terza divisa registrata in questa stagione",
               camiseta="Maglia", pantalon="Pantaloncini", medias="Calzettoni",
               sinBajas="Nessuna assenza confermata", desdeFecha="dal", vueltaEstimada="Rientro stimato",
               clasificacion="Classifica", clasificacionDe="Classifica — {l}",
               verClasificacion="Vedi la classifica completa",
               tablaCabecera=["Pos", "Squadra", "PG", "V", "N", "P", "GF", "GS", "DR", "Pt"],
               zonas={"champions": "Champions League", "europa": "Europa League",
                      "conference": "Conference League", "descenso": "Retrocessione",
                      "playoff_descenso": "Playoff retrocessione"},
               posicionClub="Posizione in classifica: {n}",
               clasifTitulo="Classifica {l} 2026-27: punti e posizioni | Mundo Fichaje",
               clasifDesc="Classifica di {l} 2026-27 aggiornata: posizione, partite, vittorie, gol e punti di ogni squadra, con le zone Champions, Europa e retrocessione.",
               clasifIntro="Ecco la classifica di {l} nel 2026-27. Clicca una squadra per la sua scheda completa: divise, infortunati, trasferimenti e tutte le notizie di mercato.",
               colores={"blanco": "bianco", "negro": "nero", "gris": "grigio", "rojo": "rosso",
                        "granate": "granata", "rosa": "rosa", "naranja": "arancione", "amarillo": "giallo",
                        "dorado": "oro", "verde": "verde", "azul": "blu", "azul_marino": "blu navy",
                        "celeste": "celeste", "turquesa": "turchese", "morado": "viola",
                        "marron": "marrone", "crema": "crema"},
               verEnMercado="Vedi nel mercato",
               clubTitulo="Mercato {n}: acquisti, cessioni e voci | Mundo Fichaje",
               clubIntro="Il {n} gioca in {liga}. Fondato nel {fundacion}, il suo stadio è {estadio} "
                         "({aforo} spettatori), a {ciudad}, {pais}. Qui trovi i suoi trasferimenti, "
                         "voci, acquisti, cessioni e infortunati del mercato, ogni notizia con la sua fonte.",
               clubDesc="Mercato del {n}: acquisti, cessioni, voci e infortunati, con la loro fonte. "
                        "Fondato nel {fundacion}, gioca a {estadio} ({aforo} spettatori).",
               pie1="<strong>Mundo Fichaje</strong> · Mercato invernale 2027 · Dati aggiornati automaticamente da fonti verificate.",
               pieNota1="Sito di tifosi senza affiliazione con club o leghe. Stemmi e nomi di club e leghe appartengono ai rispettivi proprietari e sono mostrati solo per identificarli.",
               privacidad="Informativa sulla privacy", cookies="Informativa sui cookie", configurar="Configura i cookie",
               pieNota2="Foto dei giocatori: Wikimedia Commons con licenza libera, autore e licenza in ogni notizia. Quando non c'è una foto libera, si usa un dittico di fotografie reali di partita."),
    "zh": dict(lema="转会传闻、官宣与市场最新消息", volver="← 返回首页",
               inicio="首页", ultimaHora="最新消息", fuente="来源", leerNoticia="阅读新闻",
               foto="照片", fotosReales="真实照片", origen="原俱乐部", destino="目标俱乐部",
               publicidad="广告", publicidadAria="广告位",
               estados={"Oficial": "已官宣", "Muy cerca": "非常接近", "Rumor": "传闻"},
               tipos={"Fichaje": "引援", "Cesión": "租借", "Salida": "离队",
                      "Renovación": "续约", "Lesión": "伤病", "Plantilla": "球队动态"},
               altPartido="{j} 在比赛中", altDiptico="真实比赛照片双联图：{a} 与 {b}",
               altFotoClub="{a}，原俱乐部", altFotoClub2="{a}，目标俱乐部",
               deA="从 {a} 到 {b}", relacionadas="更多转会新闻", agenteLibre="自由球员", destinoConcretar="去向待定",
               clubLiga="联赛", clubFundacion="成立", clubEstadio="球场", clubAforo="容量",
               clubCiudad="城市", clubPais="国家", datosFuente="数据来源：维基百科",
               noticiasClub="球队新闻", altas="引援", bajas="离队", lesionados="伤员", sinAltasOficiales="暂无官宣引援", sinBajasOficiales="暂无官宣离队",
               sinMovimientosClub="本站暂无登记的转会动态",
               equipaciones="2026-27赛季球衣", primeraEquipacion="主场球衣",
               segundaEquipacion="客场球衣", terceraEquipacion="第三球衣",
               sinTercera="本赛季暂无第三球衣记录",
               camiseta="球衣", pantalon="短裤", medias="球袜",
               sinBajas="暂无确认缺阵", desdeFecha="自", vueltaEstimada="预计复出",
               clasificacion="积分榜", clasificacionDe="{l}积分榜",
               verClasificacion="查看完整积分榜",
               tablaCabecera=["排名", "球队", "场", "胜", "平", "负", "进球", "失球", "净胜球", "积分"],
               zonas={"champions": "欧冠", "europa": "欧联", "conference": "欧协联",
                      "descenso": "降级", "playoff_descenso": "降级附加赛"},
               posicionClub="积分榜排名：第{n}名",
               clasifTitulo="{l} 2026-27积分榜：积分与排名 | Mundo Fichaje",
               clasifDesc="{l} 2026-27赛季最新积分榜：每支球队的排名、场次、胜场、进球与积分，以及欧冠、欧联和降级区。",
               clasifIntro="这是{l} 2026-27赛季的积分榜。点击球队查看完整档案：球衣、伤员、转会和所有相关市场新闻。",
               colores={"blanco": "白色", "negro": "黑色", "gris": "灰色", "rojo": "红色",
                        "granate": "酒红色", "rosa": "粉色", "naranja": "橙色", "amarillo": "黄色",
                        "dorado": "金色", "verde": "绿色", "azul": "蓝色", "azul_marino": "藏青色",
                        "celeste": "天蓝色", "turquesa": "青绿色", "morado": "紫色",
                        "marron": "棕色", "crema": "米白色"},
               verEnMercado="在转会市场中查看",
               clubTitulo="{n} 转会：引援、离队与传闻 | Mundo Fichaje",
               clubIntro="{n} 征战{liga}，成立于{fundacion}年，主场为{estadio}（可容纳{aforo}人），"
                         "位于{pais}{ciudad}。这里汇总该队本转会窗的转会、传闻、引援、离队与伤病消息，每条都附来源。",
               clubDesc="{n} 转会动态：本转会窗的引援、离队、传闻与伤病，每条都附来源。"
                        "成立于{fundacion}年，主场{estadio}（可容纳{aforo}人）。",
               pie1="<strong>Mundo Fichaje</strong> · 2027年冬季市场 · 数据根据已核实来源自动更新。",
               pieNota1="球迷网站，与任何俱乐部或联赛均无隶属关系。俱乐部与联赛的队徽和名称归其所有者所有，仅用于识别。",
               privacidad="隐私政策", cookies="Cookie 政策", configurar="Cookie 设置",
               pieNota2="球员照片：来自 Wikimedia Commons 的自由许可图片，每条新闻均标注作者与许可。没有自由照片时，使用真实比赛照片双联图。"),
}

# Calendario, directo e historial (2026-12-30): etiquetas en los 7 idiomas.
UI_EXTRA = {
    "es": dict(directoTitulo="Partido en directo", jornada="Jornada {n}", jornadaNota="Todos los resultados de la jornada. Horas peninsulares. Marcadores en directo: ESPN, cada minuto.", proximoPartido="Próximo partido",
               ultimoPartido="Último partido",
               directoNota="Aquí aparecerán el marcador en directo (desde 0-0), la retransmisión minuto a minuto y las alineaciones con suplentes cuando se publiquen, normalmente una hora antes.",
               calendario="Calendario y resultados 2026-27",
               calendarioNota="Resultados y próximos partidos de liga. Horas en horario peninsular español. Datos: ESPN.",
               historial="Historial de noticias del equipo",
               sinHistorial="Todavía no hay noticias registradas de este equipo en el historial.",
               aplazado="Aplazado", suspendido="Suspendido",
               mesesCortos=["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]),
    "en": dict(directoTitulo="Live match", jornada="Matchday {n}", jornadaNota="All the matchday results. Spanish mainland times. Live scores: ESPN, every minute.", proximoPartido="Next match",
               ultimoPartido="Last match",
               directoNota="The live score (from 0-0), minute-by-minute commentary and line-ups with substitutes will appear here when published, usually an hour before kick-off.",
               calendario="Fixtures and results 2026-27",
               calendarioNota="League results and upcoming fixtures. Times in Spanish mainland time. Data: ESPN.",
               historial="Team news history",
               sinHistorial="No news recorded for this team in the history yet.",
               aplazado="Postponed", suspendido="Cancelled",
               mesesCortos=["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]),
    "fr": dict(directoTitulo="Match en direct", jornada="Journée {n}", jornadaNota="Tous les résultats de la journée. Heures de l'Espagne péninsulaire. Scores en direct : ESPN, chaque minute.", proximoPartido="Prochain match",
               ultimoPartido="Dernier match",
               directoNota="Le score en direct (dès 0-0), le commentaire minute par minute et les compositions avec remplaçants apparaîtront ici dès leur publication, en général une heure avant le match.",
               calendario="Calendrier et résultats 2026-27",
               calendarioNota="Résultats et prochains matchs de championnat. Heures de l'Espagne péninsulaire. Données : ESPN.",
               historial="Historique des nouvelles du club",
               sinHistorial="Aucune nouvelle enregistrée pour ce club dans l'historique pour le moment.",
               aplazado="Reporté", suspendido="Annulé",
               mesesCortos=["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]),
    "de": dict(directoTitulo="Live-Spiel", jornada="Spieltag {n}", jornadaNota="Alle Ergebnisse des Spieltags. Spanische Festlandzeit. Live-Ergebnisse: ESPN, jede Minute.", proximoPartido="Nächstes Spiel",
               ultimoPartido="Letztes Spiel",
               directoNota="Hier erscheinen der Live-Spielstand (ab 0-0), der Ticker Minute für Minute und die Aufstellungen mit Ersatzspielern, sobald sie veröffentlicht sind, meist eine Stunde vor Anpfiff.",
               calendario="Spielplan und Ergebnisse 2026-27",
               calendarioNota="Liga-Ergebnisse und kommende Spiele. Zeiten in spanischer Festlandzeit. Daten: ESPN.",
               historial="Nachrichtenverlauf des Teams",
               sinHistorial="Noch keine Nachrichten zu diesem Team im Verlauf.",
               aplazado="Verschoben", suspendido="Abgesagt",
               mesesCortos=["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]),
    "ca": dict(directoTitulo="Partit en directe", jornada="Jornada {n}", jornadaNota="Tots els resultats de la jornada. Hores peninsulars. Marcadors en directe: ESPN, cada minut.", proximoPartido="Proper partit",
               ultimoPartido="Últim partit",
               directoNota="Aquí apareixeran el marcador en directe (des de 0-0), la retransmissió minut a minut i les alineacions amb suplents quan es publiquin, normalment una hora abans.",
               calendario="Calendari i resultats 2026-27",
               calendarioNota="Resultats i propers partits de lliga. Hores en horari peninsular espanyol. Dades: ESPN.",
               historial="Historial de notícies de l'equip",
               sinHistorial="Encara no hi ha notícies registrades d'aquest equip a l'historial.",
               aplazado="Ajornat", suspendido="Suspes",
               mesesCortos=["gen", "feb", "mar", "abr", "mai", "jun", "jul", "ago", "set", "oct", "nov", "des"]),
    "it": dict(directoTitulo="Partita in diretta", jornada="Giornata {n}", jornadaNota="Tutti i risultati della giornata. Orari della Spagna peninsulare. Punteggi in diretta: ESPN, ogni minuto.", proximoPartido="Prossima partita",
               ultimoPartido="Ultima partita",
               directoNota="Qui appariranno il punteggio in diretta (da 0-0), la diretta minuto per minuto e le formazioni con la panchina appena pubblicate, di solito un'ora prima.",
               calendario="Calendario e risultati 2026-27",
               calendarioNota="Risultati e prossime partite di campionato. Orari della Spagna peninsulare. Dati: ESPN.",
               historial="Storico delle notizie della squadra",
               sinHistorial="Nessuna notizia registrata per questa squadra nello storico, per ora.",
               aplazado="Rinviata", suspendido="Annullata",
               mesesCortos=["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"]),
    "zh": dict(directoTitulo="比赛直播", jornada="第{n}轮", jornadaNota="本轮全部赛果，时间为西班牙本土时间。实时比分：ESPN，每分钟更新。", proximoPartido="下一场比赛",
               ultimoPartido="上一场比赛",
               directoNota="实时比分（从0-0开始）、逐分钟文字直播以及含替补的阵容公布后会出现在这里，通常在开球前一小时。",
               calendario="2026-27赛程与赛果",
               calendarioNota="联赛赛果与 后续赛程，时间为西班牙本土时间。数据：ESPN。",
               historial="球队新闻历史",
               sinHistorial="该球队在历史记录中尚无新闻。",
               aplazado="延期", suspendido="取消",
               mesesCortos=["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]),
}
for _idioma, _extra in UI_EXTRA.items():
    UI[_idioma].update(_extra)

# Crecimiento (2026-12-31): compartir, YouTube, hubs de liga, RSS.
YOUTUBE_URL = "https://www.youtube.com/@FichajesdeInvierno"
UI_CRECIMIENTO = {
 "es": dict(compartir="Compartir", copiar="Copiar enlace", copiado="¡Enlace copiado!",
   youtube="Mundo Fichaje en YouTube", youtubeCta="El mercado también en vídeo: síguenos en YouTube",
   sigueTitulo="Sigue el mercado en directo", sigueTexto="Última hora, clasificación, jornada y fichas de cada equipo, actualizados en cada ronda.",
   verLiga="Fichajes de {l}", ligaTitulo="Fichajes {l}: rumores, oficiales y última hora | Mundo Fichaje",
   ligaDesc="Todo el mercado de {l}: rumores, fichajes oficiales, altas, bajas, clasificación y resultados de la jornada, actualizado en cada ronda.",
   ligaIntro="El mercado de {l} en un solo sitio: las noticias más recientes, la clasificación con la jornada actual y la ficha de cada equipo con su calendario, lesionados y movimientos.",
   noticiasLiga="Últimas noticias de {l}", equiposLiga="Equipos de {l}", sinNoticiasLiga="Todavía no hay noticias de esta liga en la web."),
 "en": dict(compartir="Share", copiar="Copy link", copiado="Link copied!",
   youtube="Mundo Fichaje on YouTube", youtubeCta="The market on video too: follow us on YouTube",
   sigueTitulo="Follow the market live", sigueTexto="Breaking news, standings, matchday results and every club page, updated each round.",
   verLiga="{l} transfers", ligaTitulo="{l} transfers: rumours, done deals and breaking news | Mundo Fichaje",
   ligaDesc="The whole {l} market: rumours, done deals, ins, outs, standings and matchday results, updated each round.",
   ligaIntro="The {l} market in one place: the latest stories, the standings with the current matchday and every club page with fixtures, injuries and moves.",
   noticiasLiga="Latest {l} news", equiposLiga="{l} clubs", sinNoticiasLiga="No news from this league on the site yet."),
 "fr": dict(compartir="Partager", copiar="Copier le lien", copiado="Lien copié !",
   youtube="Mundo Fichaje sur YouTube", youtubeCta="Le mercato aussi en vidéo : suivez-nous sur YouTube",
   sigueTitulo="Suivez le mercato en direct", sigueTexto="Dernières infos, classement, journée et fiches de chaque club, mis à jour à chaque ronde.",
   verLiga="Mercato {l}", ligaTitulo="Mercato {l} : rumeurs, officiels et dernières infos | Mundo Fichaje",
   ligaDesc="Tout le mercato de {l} : rumeurs, transferts officiels, arrivées, départs, classement et résultats de la journée.",
   ligaIntro="Le mercato de {l} au même endroit : les dernières nouvelles, le classement avec la journée en cours et la fiche de chaque club.",
   noticiasLiga="Dernières nouvelles de {l}", equiposLiga="Clubs de {l}", sinNoticiasLiga="Pas encore de nouvelles de ce championnat sur le site."),
 "de": dict(compartir="Teilen", copiar="Link kopieren", copiado="Link kopiert!",
   youtube="Mundo Fichaje auf YouTube", youtubeCta="Der Markt auch als Video: Folge uns auf YouTube",
   sigueTitulo="Den Markt live verfolgen", sigueTexto="Eilmeldungen, Tabelle, Spieltag und jede Vereinsseite, bei jeder Runde aktualisiert.",
   verLiga="Transfers {l}", ligaTitulo="Transfers {l}: Gerüchte, fixierte Deals und Eilmeldungen | Mundo Fichaje",
   ligaDesc="Der ganze Markt der {l}: Gerüchte, fixierte Transfers, Zugänge, Abgänge, Tabelle und Spieltagsergebnisse.",
   ligaIntro="Der Markt der {l} an einem Ort: die neuesten Meldungen, die Tabelle mit dem aktuellen Spieltag und jede Vereinsseite.",
   noticiasLiga="Neueste Meldungen: {l}", equiposLiga="Vereine der {l}", sinNoticiasLiga="Noch keine Meldungen aus dieser Liga auf der Seite."),
 "ca": dict(compartir="Comparteix", copiar="Copia l'enllaç", copiado="Enllaç copiat!",
   youtube="Mundo Fichaje a YouTube", youtubeCta="El mercat també en vídeo: segueix-nos a YouTube",
   sigueTitulo="Segueix el mercat en directe", sigueTexto="Última hora, classificació, jornada i fitxes de cada equip, actualitzats a cada ronda.",
   verLiga="Fitxatges de {l}", ligaTitulo="Fitxatges {l}: rumors, oficials i última hora | Mundo Fichaje",
   ligaDesc="Tot el mercat de {l}: rumors, fitxatges oficials, altes, baixes, classificació i resultats de la jornada.",
   ligaIntro="El mercat de {l} en un sol lloc: les notícies més recents, la classificació amb la jornada actual i la fitxa de cada equip.",
   noticiasLiga="Últimes notícies de {l}", equiposLiga="Equips de {l}", sinNoticiasLiga="Encara no hi ha notícies d'aquesta lliga a la web."),
 "it": dict(compartir="Condividi", copiar="Copia il link", copiado="Link copiato!",
   youtube="Mundo Fichaje su YouTube", youtubeCta="Il mercato anche in video: seguici su YouTube",
   sigueTitulo="Segui il mercato in diretta", sigueTexto="Ultim'ora, classifica, giornata e schede di ogni squadra, aggiornate a ogni giro.",
   verLiga="Calciomercato {l}", ligaTitulo="Calciomercato {l}: voci, ufficiali e ultim'ora | Mundo Fichaje",
   ligaDesc="Tutto il mercato di {l}: voci, trasferimenti ufficiali, acquisti, cessioni, classifica e risultati della giornata.",
   ligaIntro="Il mercato di {l} in un unico posto: le notizie più recenti, la classifica con la giornata in corso e la scheda di ogni squadra.",
   noticiasLiga="Ultime notizie di {l}", equiposLiga="Squadre di {l}", sinNoticiasLiga="Ancora nessuna notizia di questo campionato sul sito."),
 "zh": dict(compartir="分享", copiar="复制链接", copiado="链接已复制！",
   youtube="YouTube 上的 Mundo Fichaje", youtubeCta="转会市场也有视频：在 YouTube 上关注我们",
   sigueTitulo="实时关注转会市场", sigueTexto="最新消息、积分榜、本轮赛果和每支球队的页面，每轮更新。",
   verLiga="{l}转会", ligaTitulo="{l}转会：传闻、官方与最新消息 | Mundo Fichaje",
   ligaDesc="{l}的全部转会动态：传闻、官方转会、引援、离队、积分榜和本轮赛果，每轮更新。",
   ligaIntro="{l}转会市场一站看全：最新新闻、含本轮赛果的积分榜，以及每支球队的赛程、伤病和动态页面。",
   noticiasLiga="{l}最新新闻", equiposLiga="{l}球队", sinNoticiasLiga="本站暂无该联赛新闻。"),
}
for _idioma, _extra in UI_CRECIMIENTO.items():
    UI[_idioma].update(_extra)

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E"
           "%3Crect width='100' height='100' rx='18' fill='%23ffffff'/%3E%3Ctext x='50' y='66' "
           "font-size='44' font-family='Arial Black,Arial' font-weight='900' fill='%23d90400' "
           "text-anchor='middle'%3EMF%3C/text%3E%3C/svg%3E")


def esc(s):
    return html.escape(str(s if s is not None else ""), quote=True)


def normalizar(s):
    s = unicodedata.normalize("NFD", str(s or ""))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.lower().strip()


def slug(nombre):
    return re.sub(r"[^a-z0-9]+", "-", normalizar(nombre)).strip("-")


def prefijo(idioma):
    return "" if idioma == "es" else idioma + "/"


def url_noticia(idioma, id_noticia):
    return f"{BASE}/{prefijo(idioma)}noticia/{id_noticia}.html"


def url_club(idioma, slug_club):
    return f"{BASE}/{prefijo(idioma)}club/{slug_club}.html"


def ruta_noticia(idioma, id_noticia):
    return RAIZ / prefijo(idioma) / "noticia" / f"{id_noticia}.html"


def ruta_club(idioma, slug_club):
    return RAIZ / prefijo(idioma) / "club" / f"{slug_club}.html"


SLUG_LIGA = {"LaLiga": "laliga", "Premier League": "premier-league",
             "Serie A": "serie-a", "Bundesliga": "bundesliga", "Ligue 1": "ligue-1"}


def url_clasificacion(idioma, liga):
    return f"{BASE}/{prefijo(idioma)}clasificacion/{SLUG_LIGA[liga]}.html"


def ruta_clasificacion(idioma, liga):
    return RAIZ / prefijo(idioma) / "clasificacion" / f"{SLUG_LIGA[liga]}.html"


def url_liga(idioma, liga):
    return f"{BASE}/{prefijo(idioma)}liga/{SLUG_LIGA[liga]}.html"


def ruta_liga(idioma, liga):
    return RAIZ / prefijo(idioma) / "liga" / f"{SLUG_LIGA[liga]}.html"


def url_rss(idioma):
    return f"{BASE}/{prefijo(idioma)}rss.xml"


def fecha_larga(iso, idioma):
    try:
        d = date.fromisoformat(str(iso)[:10])
    except ValueError:
        return str(iso)
    mes = MESES[idioma][d.month - 1]
    if idioma == "en":
        return f"{d.day} {mes} {d.year}"
    if idioma == "zh":
        return f"{d.year}年{mes}{d.day}日"
    if idioma == "de":
        return f"{d.day}. {mes} {d.year}"
    if idioma == "ca":
        return f"{d.day} de {mes} de {d.year}"
    if idioma == "fr":
        return f"{d.day} {mes} {d.year}"
    if idioma == "it":
        return f"{d.day} {mes} {d.year}"
    return f"{d.day} de {mes} de {d.year}"


def numero(n, idioma):
    if not isinstance(n, (int, float)):
        return str(n)
    s = f"{int(n):,}"
    if idioma in ("es", "de", "ca", "it"):
        return s.replace(",", ".")
    if idioma == "fr":
        return s.replace(",", " ")
    return s


def recortar(texto, limite):
    texto = re.sub(r"\s+", " ", str(texto or "")).strip()
    if len(texto) <= limite:
        return texto
    corte = texto[:limite].rsplit(" ", 1)[0].rstrip(" ,;:·-")
    return corte + "…"


def clase_estado(estado):
    return "estado-" + slug(estado)


def cargar_js_json(nombre):
    """clubes.js / escudos.js: window.X = { ...json... }; -> dict."""
    texto = (RAIZ / nombre).read_text(encoding="utf-8")
    inicio = texto.index("{")
    fin = texto.rindex("}") + 1
    return json.loads(texto[inicio:fin])


def menciona_club(texto, terminos):
    """Igual que mencionaClub() de app.js: término como palabra entera."""
    limpio = normalizar(texto)
    for termino in terminos:
        if termino and re.search(r"(^|[^a-z0-9])" + re.escape(termino) + r"([^a-z0-9]|$)", limpio):
            return True
    return False


class Clubes:
    def __init__(self, fichas, escudos):
        self.fichas = fichas
        self.escudo_por_slug = {}
        self.escudo_por_nombre = {}
        listas = list((escudos.get("equipos") or {}).values()) + [escudos.get("externos") or [], escudos.get("ligas") or []]
        for lista in listas:
            for e in lista:
                self.escudo_por_slug.setdefault(slug(e["nombre"]), e)
                self.escudo_por_slug.setdefault(slug(e["buscar"]), e)
                for clave in [e["nombre"], e["buscar"], *(e.get("alias") or [])]:
                    if clave:
                        self.escudo_por_nombre[normalizar(clave)] = e
        self.terminos = {}
        for s, f in fichas.items():
            e = self.escudo_de(s, f)
            nombres = [f.get("buscar"), f.get("nombre"),
                       e and e.get("buscar"), e and e.get("nombre")]
            self.terminos[s] = sorted({normalizar(n) for n in nombres if n and len(normalizar(n)) >= 3})

    def escudo_por_texto(self, nombre):
        """Escudo por nombre tal como aparece en los datos (incl. alias y
        clubes externos como Corinthians o Trabzonspor)."""
        return self.escudo_por_nombre.get(normalizar(nombre))

    def escudo_de(self, slug_club, ficha=None):
        if slug_club in self.escudo_por_slug:
            return self.escudo_por_slug[slug_club]
        if ficha:
            return (self.escudo_por_slug.get(slug(ficha.get("nombre", "")))
                    or self.escudo_por_slug.get(slug(ficha.get("buscar", ""))))
        return None

    def buscar_en_texto(self, texto):
        """Slug del club de las 5 ligas mencionado en un texto libre
        (p. ej. «Chelsea, Liverpool o Roma» -> el primero que encaje)."""
        limpio = normalizar(re.sub(r"\([^)]*\)", "", str(texto or "")))
        mejor = None
        for s, terminos in self.terminos.items():
            for termino in terminos:
                m = re.search(r"(^|[^a-z0-9])" + re.escape(termino) + r"([^a-z0-9]|$)", limpio)
                if m and (mejor is None or m.start() < mejor[0]
                          or (m.start() == mejor[0] and len(termino) > mejor[1])):
                    mejor = (m.start(), len(termino), s)
        return mejor[2] if mejor else None

    def movimientos_de(self, slug_club, movimientos):
        # Noticias del equipo: origen/destino y menciones en titular/detalle
        # («como» se excluye del texto libre: es palabra común en español).
        terminos = self.terminos[slug_club]
        desde = [m for m in movimientos if menciona_club(m["desde"], terminos)]
        hacia = [m for m in movimientos if menciona_club(m["hacia"], terminos)]
        noticias = [m for m in movimientos
                    if menciona_club(m["desde"], terminos) or menciona_club(m["hacia"], terminos)
                    or menciona_club((m.get("articulo") or {}).get("titular", ""),
                                     [t for t in terminos if t != "como"])
                    or menciona_club(m.get("detalle", ""),
                                     [t for t in terminos if t != "como"])]
        lesionados = [m for m in noticias if normalizar(m["tipo"]) == "lesion"]
        return noticias, hacia, desde, lesionados


def articulo_de(m, idioma):
    if idioma == "es":
        return m["articulo"]
    return m["articulo_i18n"][idioma]


def detalle_de(m, idioma):
    if idioma == "es":
        return m["detalle"]
    return (m.get("detalle_i18n") or {}).get(idioma) or m["detalle"]


def alternates(url_por_idioma):
    lineas = [f'<link rel="alternate" hreflang="{i}" href="{esc(url_por_idioma[i])}">'
              for i in IDIOMAS]
    lineas.append(f'<link rel="alternate" hreflang="x-default" href="{esc(url_por_idioma["es"])}">')
    return "\n".join(lineas)


def cabecera(idioma, url_por_idioma):
    u = UI[idioma]
    enlaces = "".join(
        f'<a href="{esc(url_por_idioma[i])}" hreflang="{i}" lang="{i}" data-mf-idioma="{i}"'
        f'{" aria-current=\"true\" class=\"idioma-activo\"" if i == idioma else ""}>{esc(NOMBRES_IDIOMA[i])}</a>'
        for i in IDIOMAS)
    return f"""<header class="cabecera">
  <div class="cabecera-barra">
    <a class="marca-mini" href="/" aria-label="Mundo Fichaje"><span class="marca-mf" aria-hidden="true">MF</span><span class="marca-nombre">MUNDO <b>FICHAJE</b></span></a>
    <nav class="idiomas-estaticos" aria-label="Idioma / Language">{enlaces}</nav>
    <a class="enlace-youtube" href="{YOUTUBE_URL}" target="_blank" rel="noopener" aria-label="{esc(u["youtube"])}">▶ YouTube</a>
  </div>
  <div class="cabecera-inner">
    <a class="logo" href="/"><span class="logo-mundo">MUNDO</span><span class="logo-fichaje">FICHAJE</span></a>
    <p class="lema">{esc(u["lema"])}</p>
  </div>
</header>"""


def pie(idioma):
    u = UI[idioma]
    return f"""<footer class="pie">
  <p>{u["pie1"]}</p>
  <p class="pie-nota">{esc(u["pieNota1"])}</p>
  <p class="pie-enlaces"><a href="{YOUTUBE_URL}" target="_blank" rel="noopener">{esc(u["youtube"])}</a> · <a href="/{prefijo(idioma)}rss.xml">RSS</a> · <a href="/privacidad.html">{esc(u["privacidad"])}</a> · <a href="/cookies.html">{esc(u["cookies"])}</a> · <button type="button" class="pie-cookies" data-abrir-consentimiento>{esc(u["configurar"])}</button></p>
  <p class="pie-nota">{esc(u["pieNota2"])}</p>
</footer>"""


def hueco_banner(idioma, clase=""):
    u = UI[idioma]
    return (f'<aside class="slot-publicidad {clase}" aria-label="{esc(u["publicidadAria"])}">'
            f'<span class="slot-etiqueta">{esc(u["publicidad"])}</span>'
            f'<div class="slot-banner" data-adsterra-banner></div></aside>')


def hueco_nativo(idioma):
    u = UI[idioma]
    return (f'<aside class="slot-publicidad slot-nativo" aria-label="{esc(u["publicidadAria"])}">'
            f'<span class="slot-etiqueta">{esc(u["publicidad"])}</span>'
            f'<div class="slot-nativo-inner" data-adsterra-nativo></div></aside>')


# El script mínimo compartido vive en estatico.js (idioma + caducidad
# del cartel ÚLTIMA HORA); el texto no depende de JS.
SCRIPT_ESTATICO = '<script src="/estatico.js"></script>'


def documento(idioma, titulo, descripcion, canonical, url_por_idioma, cuerpo,
              og_tipo="article", imagen=None, imagen_alt="", extra_head="",
              scripts_extra=""):
    og_imagen = ""
    if imagen:
        og_imagen = (f'\n<meta property="og:image" content="{esc(imagen)}">'
                     f'\n<meta property="og:image:alt" content="{esc(imagen_alt)}">'
                     f'\n<meta name="twitter:image" content="{esc(imagen)}">')
    return f"""<!DOCTYPE html>
<html lang="{idioma}" data-mf-static="1">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(titulo)}</title>
<meta name="description" content="{esc(descripcion)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{esc(canonical)}">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#d90400">
<link rel="alternate" type="application/rss+xml" title="Mundo Fichaje RSS" href="{esc(url_rss(idioma))}">
{alternates(url_por_idioma)}
<meta property="og:type" content="{og_tipo}">
<meta property="og:site_name" content="Mundo Fichaje">
<meta property="og:locale" content="{idioma}">
<meta property="og:title" content="{esc(titulo)}">
<meta property="og:description" content="{esc(descripcion)}">
<meta property="og:url" content="{esc(canonical)}">{og_imagen}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(titulo)}">
<meta name="twitter:description" content="{esc(descripcion)}">
{extra_head}<link rel="stylesheet" href="/styles.css">
<link rel="icon" href="{FAVICON}">
</head>
<body>
{cabecera(idioma, url_por_idioma)}
<main class="contenedor contenedor-estatico">
{cuerpo}
</main>
{pie(idioma)}
{SCRIPT_ESTATICO}
{scripts_extra}<script src="/consentimiento.js"></script>
</body>
</html>
"""


def credito_foto(m, idioma):
    u = UI[idioma]
    if not m.get("foto_fuente"):
        return ""
    if m.get("foto_fuente2"):
        return (f'{esc(u["fotosReales"])}: <a href="{esc(m["foto_fuente"])}" target="_blank" '
                f'rel="noopener noreferrer">{esc(u["origen"])}</a> · '
                f'<a href="{esc(m["foto_fuente2"])}" target="_blank" rel="noopener noreferrer">'
                f'{esc(u["destino"])}</a> · {esc(m["foto_autor"])} · {esc(m["foto_licencia"])} · Wikimedia Commons')
    return (f'<a href="{esc(m["foto_fuente"])}" target="_blank" rel="noopener noreferrer">'
            f'{esc(u["foto"])}: {esc(m["foto_autor"])} · {esc(m["foto_licencia"])} · Wikimedia Commons</a>')


def figura_foto(m, idioma):
    u = UI[idioma]
    if m.get("foto_url") and m.get("foto_url2"):
        alt = u["altDiptico"].format(a=m["desde"], b=m["hacia"])
        local = "/" + m["foto"] if str(m.get("foto", "")).endswith(".svg") else ""
        onerror = f' onerror="this.onerror=null;this.src=\'{esc(local)}\'"' if local else ""
        img = (f'<span class="diptico" role="img" aria-label="{esc(alt)}">'
               f'<img src="{esc(m["foto_url"])}" alt="{esc(u["altFotoClub"].format(a=m["desde"]))}" '
               f'fetchpriority="high" decoding="async" referrerpolicy="no-referrer"{onerror}>'
               f'<img src="{esc(m["foto_url2"])}" alt="{esc(u["altFotoClub2"].format(a=m["hacia"]))}" '
               f'fetchpriority="high" decoding="async" referrerpolicy="no-referrer"{onerror}></span>')
    else:
        alt = u["altPartido"].format(j=m["jugador"])
        srcset = ""
        if m.get("foto_url_640") and m["foto_url_640"] != m["foto_url"]:
            srcset = (f' srcset="{esc(m["foto_url_640"])} 640w, {esc(m["foto_url"])} 1280w"'
                      f' sizes="(max-width:860px) 100vw, 820px"')
        img = (f'<img src="{esc(m["foto_url"])}"{srcset} alt="{esc(alt)}" '
               f'fetchpriority="high" decoding="async" referrerpolicy="no-referrer">')
    return (f'<figure class="foto-articulo">{img}'
            f'<figcaption class="credito">{credito_foto(m, idioma)}</figcaption></figure>')


PALETA = [("#334155", "#94a3b8"), ("#7c2d12", "#fb923c"), ("#14532d", "#4ade80"),
          ("#1e3a8a", "#60a5fa"), ("#581c87", "#c084fc"), ("#831843", "#f472b6"),
          ("#991b1b", "#f87171"), ("#0f766e", "#2dd4bf")]


def circulo(nombre, clubes=None, mini=False):
    """Escudo real del equipo (Jose, 2026-12-30); el círculo con iniciales
    y colores queda detrás como fallback si la imagen no carga o el club
    no tiene escudo en escudos.js (p. ej. «Destino por concretar»)."""
    escudo = clubes.escudo_por_texto(nombre) if clubes else None
    limpio = re.sub(r"^(Real|Club|Deportivo|Atlético|Athletic)\s+", "", nombre, flags=re.I)
    ini = (escudo or {}).get("iniciales") or "".join(p[0] for p in limpio.split()[:3]).upper() or "?"
    if escudo:
        c1, c2 = escudo.get("color1") or "#334155", escudo.get("color2") or "#94a3b8"
    else:
        h = 0
        for ch in nombre:
            h = (h * 31 + ord(ch)) % 997
        c1, c2 = PALETA[h % len(PALETA)]
    inicial = (f'<span class="escudo-club-iniciales" '
               f'style="background:linear-gradient(135deg,{c1} 58%,{c2} 58%);color:#ffffff" '
               f'aria-hidden="true"><span>{esc(ini)}</span></span>')
    if not escudo:
        return (f'<span class="circulo-club{" circulo-mini" if mini else ""}" '
                f'title="{esc(nombre)}">{inicial}</span>')
    return (f'<span class="escudo-club{" escudo-club-mini" if mini else ""}" title="{esc(nombre)}">'
            f'{inicial}<img class="escudo-club-img" src="{esc(escudo["escudo"])}" '
            f'alt="{esc(nombre)}" loading="lazy" referrerpolicy="no-referrer" '
            f'onerror="this.remove()"></span>')


def escudo_mini(nombre, clubes):
    """Escudo pequeño junto al nombre (clasificación, calendario, listas)."""
    escudo = clubes.escudo_por_texto(nombre) if clubes else None
    if not escudo:
        return ""
    return (f'<span class="escudo-mini" title="{esc(nombre)}">'
            f'<img src="{esc(escudo["escudo"])}" alt="{esc(nombre)}" loading="lazy" '
            f'referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>')


def mismo_club(desde, hacia):
    limpio = lambda x: normalizar(re.sub(r"\([^)]+\)", "", str(x)))
    return limpio(desde) != "" and limpio(desde) == limpio(hacia)


def nombre_ruta(nombre, idioma):
    u = UI[idioma]
    return {"Agente libre": u["agenteLibre"],
            "Destino por concretar": u["destinoConcretar"]}.get(nombre, nombre)


def ruta_texto(desde, hacia, idioma):
    if mismo_club(desde, hacia):
        return nombre_ruta(re.sub(r"\s*\([^)]+\)", "", str(desde)).strip(), idioma)
    return UI[idioma]["deA"].format(a=nombre_ruta(desde, idioma),
                                     b=nombre_ruta(hacia, idioma))


def ruta_mini(desde, hacia, clubes):
    def lado(texto):
        limpio = re.sub(r"\(([^)]+)\)", "", str(texto)).strip()
        partes = [p.strip() for p in re.split(r"\s*,\s*|\s+o\s+", limpio) if p.strip()]
        return "".join(escudo_mini(p, clubes) for p in partes)
    if mismo_club(desde, hacia):
        return f'<span class="ruta-mini">{lado(desde)}</span>' if lado(desde) else ""
    if not (lado(desde) or lado(hacia)):
        return ""
    return (f'<span class="ruta-mini">{lado(desde)}'
            f'<span aria-hidden="true">→</span>{lado(hacia)}</span>')


def lado_ruta(texto, clase, idioma, clubes):
    nota = ""
    limpio = re.sub(r"\(([^)]+)\)", "", str(texto)).strip()
    m_nota = re.search(r"\(([^)]+)\)", str(texto))
    if m_nota:
        nota = m_nota.group(1)
    partes = [p.strip() for p in re.split(r"\s*,\s*|\s+o\s+", limpio) if p.strip()] or [limpio]
    circulos = "".join(circulo(p, clubes, mini=len(partes) > 1) for p in partes)
    nombres = []
    for p in partes:
        slug_club = clubes.buscar_en_texto(p)
        if slug_club:
            nombres.append(f'<a class="enlace-club" href="/{prefijo(idioma)}club/{slug_club}.html">{esc(p)}</a>')
        else:
            nombres.append(esc(nombre_ruta(p, idioma)))
    nota_html = f"<small>{esc(nota)}</small>" if nota else ""
    return (f'<div class="lado-ruta {clase}"><span class="circulos">{circulos}</span>'
            f'<span class="nombre-club">{" / ".join(nombres)}{nota_html}</span></div>')


def banda_ruta(m, idioma, clubes):
    u = UI[idioma]
    clases = f'banda-ruta banda-grande banda-estatica {clase_estado(m["estado"])}'
    if mismo_club(m["desde"], m["hacia"]):
        # Renovación / se queda: un solo escudo, sin flecha (Jose 2026-12-30).
        etiqueta = u["tipos"].get(m["tipo"], m["tipo"])
        return (f'<div class="{clases} banda-solo" '
                f'aria-label="{esc(ruta_texto(m["desde"], m["hacia"], idioma))} · {esc(etiqueta)}">'
                f'{lado_ruta(m["desde"], "lado-desde", idioma, clubes)}'
                f'<span class="banda-etiqueta">{esc(etiqueta)}</span></div>')
    return (f'<div class="{clases}" '
            f'aria-label="{esc(ruta_texto(m["desde"], m["hacia"], idioma))}">'
            f'{lado_ruta(m["desde"], "lado-desde", idioma, clubes)}'
            f'<span class="flecha-ruta" aria-hidden="true"><i>›</i><i>›</i><i>›</i></span>'
            f'{lado_ruta(m["hacia"], "lado-hacia", idioma, clubes)}</div>')


def fila_etiquetas(m, idioma):
    u = UI[idioma]
    return (f'<div class="fila-etiquetas-articulo">'
            f'<span class="etiqueta {clase_estado(m["estado"])}">{esc(u["estados"].get(m["estado"], m["estado"]))}</span>'
            f'<span class="etiqueta etiqueta-liga">{esc(m["liga"])}</span>'
            f'<span class="etiqueta etiqueta-tipo">{esc(u["tipos"].get(m["tipo"], m["tipo"]))}</span>'
            f'<time class="fecha-articulo" datetime="{esc(m["fecha"])}">{esc(fecha_larga(m["fecha"], idioma))}</time></div>')


def relacionadas(m, idioma, movimientos, clubes):
    u = UI[idioma]
    clubes_m = {normalizar(m["desde"]), normalizar(m["hacia"])}
    candidatas = [x for x in movimientos if x["id"] != m["id"] and (
        x["liga"] == m["liga"] or normalizar(x["desde"]) in clubes_m
        or normalizar(x["hacia"]) in clubes_m)]
    candidatas.sort(key=lambda x: x["fecha"], reverse=True)
    if not candidatas:
        return ""
    items = "".join(
        f'<li><a href="/{prefijo(idioma)}noticia/{x["id"]}.html">'
        f'{esc(articulo_de(x, idioma)["titular"])}</a>'
        f'<span class="club-lista-meta"><span class="etiqueta {clase_estado(x["estado"])}">'
        f'{esc(u["estados"].get(x["estado"], x["estado"]))}</span> '
        f'{ruta_mini(x["desde"], x["hacia"], clubes)}{esc(ruta_texto(x["desde"], x["hacia"], idioma))} · '
        f'<time datetime="{esc(x["fecha"])}">{esc(fecha_larga(x["fecha"], idioma))}</time></span></li>'
        for x in candidatas[:4])
    return (f'<section class="relacionadas"><h2>{esc(u["relacionadas"])}</h2>'
            f'<ul class="club-lista">{items}</ul></section>')



def botones_compartir(idioma, titulo, url):
    u = UI[idioma]
    texto = quote(titulo)
    enlace = quote(url, safe="")
    return (f'<nav class="compartir" aria-label="{esc(u["compartir"])}">'
            f'<span class="compartir-etiqueta">{esc(u["compartir"])}</span>'
            f'<a class="compartir-boton compartir-whatsapp" target="_blank" rel="noopener" '
            f'href="https://wa.me/?text={texto}%20{enlace}">WhatsApp</a>'
            f'<a class="compartir-boton compartir-x" target="_blank" rel="noopener" '
            f'href="https://twitter.com/intent/tweet?text={texto}&amp;url={enlace}">X</a>'
            f'<a class="compartir-boton compartir-facebook" target="_blank" rel="noopener" '
            f'href="https://www.facebook.com/sharer/sharer.php?u={enlace}">Facebook</a>'
            f'<a class="compartir-boton compartir-telegram" target="_blank" rel="noopener" '
            f'href="https://t.me/share/url?url={enlace}&amp;text={texto}">Telegram</a>'
            f'<button type="button" class="compartir-boton compartir-copiar" '
            f'data-copiar-enlace="{esc(url)}" data-copiado="{esc(u["copiado"])}">{esc(u["copiar"])}</button></nav>')


def bloque_sigue(idioma, liga=None):
    u = UI[idioma]
    enlaces = [f'<a href="/">{esc(u["inicio"])}</a>']
    if liga in SLUG_LIGA:
        enlaces.append(f'<a href="/{prefijo(idioma)}liga/{SLUG_LIGA[liga]}.html">{esc(u["verLiga"].format(l=liga))}</a>')
        enlaces.append(f'<a href="/{prefijo(idioma)}clasificacion/{SLUG_LIGA[liga]}.html">{esc(u["clasificacionDe"].format(l=liga))}</a>')
    enlaces.append(f'<a href="{YOUTUBE_URL}" target="_blank" rel="noopener">{esc(u["youtubeCta"])}</a>')
    enlaces.append(f'<a href="/{prefijo(idioma)}rss.xml">RSS</a>')
    return (f'<aside class="sigue-mercado"><h2>{esc(u["sigueTitulo"])}</h2>'
            f'<p>{esc(u["sigueTexto"])}</p><p class="sigue-enlaces">'
            + " · ".join(enlaces) + "</p></aside>")


def pagina_noticia(m, idioma, movimientos, clubes):
    u = UI[idioma]
    a = articulo_de(m, idioma)
    titular = a["titular"]
    descripcion = recortar(detalle_de(m, idioma), 90 if idioma == "zh" else 160)
    urls = {i: url_noticia(i, m["id"]) for i in IDIOMAS}
    imagenes = [m["foto_url"]] + ([m["foto_url2"]] if m.get("foto_url2") else [])
    alt = (u["altDiptico"].format(a=m["desde"], b=m["hacia"]) if m.get("foto_url2")
           else u["altPartido"].format(j=m["jugador"]))
    modificada = m.get("ultima_hora_en") or m["fecha"]
    jsonld = {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        "headline": titular,
        "description": descripcion,
        "image": imagenes,
        "datePublished": m["fecha"],
        "dateModified": modificada,
        "inLanguage": idioma,
        "articleSection": m["liga"],
        "keywords": ", ".join([m["jugador"], m["desde"], m["hacia"],
                               u["tipos"].get(m["tipo"], m["tipo"]),
                               u["estados"].get(m["estado"], m["estado"]), m["liga"]]),
        "author": {"@type": "Organization", "name": "Mundo Fichaje", "url": BASE + "/"},
        "publisher": {"@type": "Organization", "name": "Mundo Fichaje", "url": BASE + "/", "sameAs": [YOUTUBE_URL],
                      "logo": {"@type": "ImageObject", "url": BASE + "/logo.svg"}},
        "mainEntityOfPage": {"@type": "WebPage", "@id": urls[idioma]},
        "isAccessibleForFree": True,
    }
    extra = (f'<meta property="article:published_time" content="{esc(m["fecha"])}">\n'
             f'<meta property="article:modified_time" content="{esc(modificada)}">\n'
             f'<meta property="article:section" content="{esc(m["liga"])}">\n'
             f'<script type="application/ld+json">'
             f'{json.dumps(jsonld, ensure_ascii=False).replace("</", "<" + chr(92) + "/")}'
             f'</script>\n')
    cartel = ""
    if m.get("ultima_hora") and m.get("ultima_hora_en"):
        cartel = (f'<p class="cartel-ultima-hora cartel-articulo" role="status" hidden '
                  f'data-ultima-hora-en="{esc(m["ultima_hora_en"])}">{esc(u["ultimaHora"])}</p>')
    parrafos = [f"<p>{esc(p)}</p>" for p in a["cuerpo"] if str(p).strip()]
    corte = 2 if len(parrafos) >= 3 else 0
    cuerpo_html = "".join(parrafos[:corte]) + hueco_nativo(idioma) + "".join(parrafos[corte:])
    cuerpo = f"""{hueco_banner(idioma, "slot-cabecera")}
<nav class="migas" aria-label="Breadcrumb"><a href="/">{esc(u["inicio"])}</a> › <a href="/{prefijo(idioma)}liga/{SLUG_LIGA.get(m["liga"], "laliga")}.html">{esc(m["liga"])}</a> › <span aria-current="page">{esc(m["jugador"])}</span></nav>
<a class="boton-volver boton-volver-enlace" href="/">{esc(u["volver"])}</a>
<article class="articulo">
{cartel}
{figura_foto(m, idioma)}
{banda_ruta(m, idioma, clubes)}
{fila_etiquetas(m, idioma)}
<h1>{esc(titular)}</h1>
<p class="entradilla">{esc(a["entradilla"])}</p>
{botones_compartir(idioma, titular, urls[idioma])}
<div class="cuerpo-articulo">{cuerpo_html}</div>
<p class="fuente fuente-articulo">{esc(u["fuente"])}: {esc(m["fuente"])} · <a href="{esc(m["url"])}" target="_blank" rel="noopener noreferrer">{esc(u["leerNoticia"])} ↗</a></p>
{botones_compartir(idioma, titular, urls[idioma])}
</article>
{bloque_sigue(idioma, m["liga"])}
{relacionadas(m, idioma, movimientos, clubes)}
{hueco_banner(idioma, "slot-pie")}"""
    return documento(idioma, f"{titular} | Mundo Fichaje", descripcion, urls[idioma],
                     urls, cuerpo, og_tipo="article", imagen=imagenes[0],
                     imagen_alt=alt, extra_head=extra)


def lista_club(lista, idioma, clubes):
    u = UI[idioma]
    if not lista:
        return f'<p class="club-vacio">{esc(u["sinMovimientosClub"])}</p>'
    items = "".join(
        f'<li><a href="/{prefijo(idioma)}noticia/{m["id"]}.html">'
        f'{esc(articulo_de(m, idioma)["titular"])}</a>'
        f'<span class="club-lista-meta"><span class="etiqueta {clase_estado(m["estado"])}">'
        f'{esc(u["estados"].get(m["estado"], m["estado"]))}</span> '
        f'{ruta_mini(m["desde"], m["hacia"], clubes)}{esc(ruta_texto(m["desde"], m["hacia"], idioma))} · '
        f'<time datetime="{esc(m["fecha"])}">{esc(fecha_larga(m["fecha"], idioma))}</time></span></li>'
        for m in lista)
    return f'<ul class="club-lista">{items}</ul>'


# data/equipos.json, data/clasificaciones.json, data/calendarios.json
# y data/historial-equipos.json (los carga main()).
EQUIPOS = {}
CLASIFICACIONES = {}
CALENDARIOS = {}
HISTORIAL = {}


def cargar_json_datos(nombre):
    ruta = RAIZ / "data" / nombre
    if not ruta.exists():
        return {}
    return json.loads(ruta.read_text(encoding="utf-8"))


def nombre_color(u, codigo):
    return u["colores"].get(codigo, codigo or "")


def muestra_color(u, hexv, codigo):
    return (f'<span class="muestra-color" style="background:{esc(hexv)}" '
            f'title="{esc(nombre_color(u, codigo))}"></span>')


def seccion_equipaciones(slug_club, idioma):
    u = UI[idioma]
    equipo = (EQUIPOS.get("equipos") or {}).get(slug_club) or {}
    eqs = equipo.get("equipaciones") or {}
    if not eqs:
        return ""
    nombres = {"primera": u["primeraEquipacion"], "segunda": u["segundaEquipacion"],
               "tercera": u["terceraEquipacion"]}
    tarjetas = []
    for clave in ("primera", "segunda", "tercera"):
        eq = eqs.get(clave)
        if not eq:
            if clave == "tercera":
                tarjetas.append(f'<div class="equipacion equipacion-vacia"><h3>{esc(nombres[clave])}</h3>'
                                f'<p>{esc(u["sinTercera"])}</p></div>')
            continue
        colores = eq.get("colores") or []
        muestras = "".join(muestra_color(u, c["hex"], c["color"]) for c in colores)
        nombres_colores = " / ".join(nombre_color(u, c["color"]) for c in colores)
        piezas = [f'<li><span class="equipacion-camiseta">{esc(u["camiseta"])}: '
                  f'{esc(nombres_colores)}</span></li>']
        for etiqueta, pieza in ((u["pantalon"], eq.get("pantalon")),
                                (u["medias"], eq.get("medias"))):
            if pieza:
                piezas.append(f'<li>{muestra_color(u, pieza["hex"], pieza["color"])}'
                              f'<span>{esc(etiqueta)}: {esc(nombre_color(u, pieza["color"]))}</span></li>')
        tarjetas.append(f'<div class="equipacion"><h3>{esc(nombres[clave])}</h3>'
                        f'<div class="equipacion-muestras">{muestras}</div>'
                        f'<ul class="equipacion-detalle">{"".join(piezas)}</ul></div>')
    if not tarjetas:
        return ""
    return (f'<section class="club-seccion"><h2>{esc(u["equipaciones"])}</h2>'
            f'<div class="equipaciones-rejilla">{"".join(tarjetas)}</div></section>')


def seccion_lesionados(slug_club, idioma):
    u = UI[idioma]
    equipo = (EQUIPOS.get("equipos") or {}).get(slug_club) or {}
    lista = equipo.get("lesionados") or []
    if not lista:
        return (f'<section class="club-seccion"><h2>{esc(u["lesionados"])}</h2>'
                f'<p class="club-vacio">{esc(u["sinBajas"])}</p></section>')
    items = []
    for les in lista:
        meta = []
        if les.get("desde"):
            meta.append(f'{esc(u["desdeFecha"])} {esc(fecha_larga(les["desde"], idioma))}')
        if les.get("vuelta_estimada"):
            meta.append(f'{esc(u["vueltaEstimada"])}: {esc(les["vuelta_estimada"])}')
        if les.get("fuente"):
            meta.append(f'<a href="{esc(les["url"])}" target="_blank" rel="noopener noreferrer">'
                        f'{esc(les["fuente"])}</a>' if les.get("url") else esc(les["fuente"]))
        lesion = f' — {esc(les["lesion"])}' if les.get("lesion") else ""
        meta_html = (f'<span class="club-lista-meta">{" · ".join(meta)}</span>' if meta else "")
        items.append(f'<li><strong>{esc(les["jugador"])}</strong>{lesion}{meta_html}</li>')
    return (f'<section class="club-seccion"><h2>{esc(u["lesionados"])} ({len(lista)})</h2>'
            f'<ul class="club-lista lesionados-lista">{"".join(items)}</ul></section>')


def tabla_clasificacion(liga, idioma, slug_destacado=None, clubes=None):
    u = UI[idioma]
    datos = (CLASIFICACIONES.get("ligas") or {}).get(liga) or {}
    filas_datos = datos.get("filas") or []
    if not filas_datos:
        return ""
    cab = "".join(f'<th scope="col"{" class=\"tabla-equipo\"" if i == 1 else ""}>{esc(c)}</th>'
                  for i, c in enumerate(u["tablaCabecera"]))
    filas = []
    for f in filas_datos:
        zona = f' zona-{f["zona"]}' if f.get("zona") else ""
        propio = " fila-propia" if f["slug"] == slug_destacado else ""
        dg = f'+{f["dg"]}' if f["dg"] > 0 else str(f["dg"])
        filas.append(
            f'<tr class="fila-clasificacion{zona}{propio}"><td>{f["posicion"]}</td>'
            f'<th scope="row" class="tabla-equipo"><a href="/{prefijo(idioma)}club/{f["slug"]}.html">'
            f'{escudo_mini(nombre_corto(f["slug"], clubes), clubes) if clubes else ""}{esc(f["nombre"])}</a></th><td>{f["pj"]}</td><td>{f["g"]}</td><td>{f["e"]}</td>'
            f'<td>{f["p"]}</td><td>{f["gf"]}</td><td>{f["gc"]}</td><td>{dg}</td>'
            f'<td class="tabla-puntos">{f["puntos"]}'
            f'{"<sup title=\"" + esc(f["nota"]) + "\">*</sup>" if f.get("nota") else ""}</td></tr>')
    zonas = []
    for f in filas_datos:
        if f.get("zona") and f["zona"] not in zonas:
            zonas.append(f["zona"])
    leyenda = "".join(f'<span class="leyenda-zona zona-{z}">{esc(u["zonas"].get(z, z))}</span>'
                      for z in zonas)
    return (f'<div class="tabla-clasificacion-caja"><table class="tabla-clasificacion">'
            f'<thead><tr>{cab}</tr></thead><tbody>{"".join(filas)}</tbody></table></div>'
            + (f'<p class="leyenda-clasificacion">{leyenda}</p>' if leyenda else ""))


def fuente_clasificacion(liga, idioma):
    u = UI[idioma]
    datos = (CLASIFICACIONES.get("ligas") or {}).get(liga) or {}
    partes = []
    if datos.get("fuente"):
        partes.append(f'{esc(u["fuente"])}: <a href="{esc(datos["url"])}" target="_blank" '
                      f'rel="noopener noreferrer">{esc(datos["fuente"])}</a>'
                      if datos.get("url") else f'{esc(u["fuente"])}: {esc(datos["fuente"])}')
    if datos.get("actualizado"):
        partes.append(esc(fecha_larga(datos["actualizado"], idioma)))
    return " · ".join(partes)


def seccion_clasificacion_club(slug_club, ficha, idioma, clubes):
    u = UI[idioma]
    liga = ficha.get("liga")
    if not liga:
        return ""
    tabla = tabla_clasificacion(liga, idioma, slug_club, clubes)
    if not tabla:
        return ""
    datos = CLASIFICACIONES["ligas"][liga]
    fila = next((f for f in datos["filas"] if f["slug"] == slug_club), None)
    posicion = (f'<p class="posicion-club">{esc(u["posicionClub"].format(n=fila["posicion"]))}'
                f' · {fila["puntos"]} pts</p>' if fila else "")
    return (f'<section class="club-seccion"><h2>{esc(u["clasificacionDe"].format(l=liga))}</h2>'
            f'{posicion}{tabla}'
            f'<p class="club-fuente"><a href="/{prefijo(idioma)}clasificacion/{SLUG_LIGA[liga]}.html">'
            f'{esc(u["verClasificacion"])}</a> · {fuente_clasificacion(liga, idioma)}</p></section>')


CODIGO_LIGA_ESPN = {"LaLiga": "esp.1", "Premier League": "eng.1",
                    "Serie A": "ita.1", "Bundesliga": "ger.1", "Ligue 1": "fra.1"}


def jornada_actual(liga):
    """Jornada actual de la liga desde data/calendarios.json (Jose
    2026-12-30): el bloque de partidos sin repetir equipo alrededor del
    próximo partido (o del último si acabó hace <36 h y el siguiente
    tarda más), expandiendo ±6 días. El número sale de los partidos
    anteriores al bloque / partidos por jornada. ESPN no marca el
    número de jornada; con aplazados es la mejor derivación posible.
    Devuelve (numero, [partidos]) o (None, [])."""
    from datetime import datetime, timezone, timedelta
    partidos = sorted((p for p in CALENDARIOS.get("partidos") or []
                       if p["liga"] == liga), key=lambda p: p["fecha"])
    if not partidos:
        return None, []
    def momento(p):
        return datetime.fromisoformat(p["fecha"].replace("Z", "+00:00"))
    ahora = datetime.now(timezone.utc)
    por_jornada = max(1, len({t for p in partidos
                              for t in (p["local"], p["visitante"])}) // 2)
    def bloque(ancla):
        # Segmento completo de una jornada (10/9 partidos, sin repetir
        # equipo) que contiene el ancla, con el menor span de fechas:
        # así un partido de hoy no se mezcla con la jornada anterior.
        mejor = None
        for ini in range(max(0, ancla - por_jornada + 1),
                         min(ancla, len(partidos) - por_jornada) + 1):
            segmento = partidos[ini:ini + por_jornada]
            equipos = [t for p in segmento for t in (p["local"], p["visitante"])]
            if len(set(equipos)) != len(equipos):
                continue
            span = momento(segmento[-1]) - momento(segmento[0])
            if mejor is None or span < mejor[0]:
                mejor = (span, ini, ini + por_jornada - 1)
        if mejor:
            return mejor[1], mejor[2]
        return ancla, ancla
    ancla = next((i for i, p in enumerate(partidos)
                  if momento(p) > ahora - timedelta(hours=5)), len(partidos) - 1)
    ini, fin = bloque(ancla)
    if momento(partidos[ini]) - ahora > timedelta(hours=36) and ini > 0:
        ini2, fin2 = bloque(ini - 1)
        if ahora - momento(partidos[fin2]) < timedelta(hours=36):
            ini, fin = ini2, fin2
    return ini // por_jornada + 1, partidos[ini:fin + 1]


def seccion_jornada(liga, idioma, clubes):
    """Jornada actual con todos sus resultados junto a la clasificación
    (Jose 2026-12-30). directo.js refresca los marcadores cada minuto
    en ventana de partido desde ESPN, sin publicar snapshots."""
    u = UI[idioma]
    numero, partidos = jornada_actual(liga)
    if not partidos:
        return ""
    filas = []
    for partido in partidos:
        local = nombre_corto(partido["local"], clubes)
        visitante = nombre_corto(partido["visitante"], clubes)
        if partido["estado"] == "jugado":
            centro = (f'<b class="cal-marcador" data-jornada-marcador>'
                      f'{partido["goles_local"]}-{partido["goles_visitante"]}</b>')
        elif partido["estado"] in ("aplazado", "suspendido"):
            centro = f'<span class="cal-estado">{esc(u[partido["estado"]])}</span>'
        else:
            centro = '<b class="cal-marcador" data-jornada-marcador>-</b>'
        filas.append(
            f'<li class="cal-partido jornada-partido" data-jornada-evento="{esc(partido["id"])}" '
            f'data-jornada-fecha="{esc(partido["fecha"])}">'
            f'<time datetime="{esc(partido["fecha"])}">'
            f'{esc(fecha_hora_partido(partido["fecha"], idioma))}</time>'
            f'<span class="cal-equipos">'
            f'<a href="/{prefijo(idioma)}club/{partido["local"]}.html">'
            f'{escudo_mini(local, clubes)}{esc(local)}</a> {centro} '
            f'<a href="/{prefijo(idioma)}club/{partido["visitante"]}.html">'
            f'{escudo_mini(visitante, clubes)}{esc(visitante)}</a>'
            f' <span class="jornada-estado" data-jornada-estado></span></span></li>')
    return (f'<section class="club-seccion seccion-jornada" data-mf-jornada '
            f'data-codigo="{esc(CODIGO_LIGA_ESPN.get(liga, ""))}" data-idioma="{idioma}">'
            f'<h2>{esc(u["jornada"].format(n=numero))} · {esc(liga)}</h2>'
            f'<ol class="calendario-lista jornada-lista">{"".join(filas)}</ol>'
            f'<p class="club-fuente">{esc(u["jornadaNota"])}</p></section>')


def pagina_clasificacion(liga, idioma, clubes):
    u = UI[idioma]
    urls = {i: url_clasificacion(i, liga) for i in IDIOMAS}
    titulo = u["clasifTitulo"].format(l=liga)
    descripcion = recortar(u["clasifDesc"].format(l=liga), 90 if idioma == "zh" else 160)
    jsonld = {"@context": "https://schema.org", "@type": "SportsOrganization",
              "name": liga, "url": urls[idioma], "sport": "Football"}
    extra = (f'<script type="application/ld+json">'
             f'{json.dumps(jsonld, ensure_ascii=False).replace("</", "<" + chr(92) + "/")}'
             f'</script>\n')
    cuerpo = f"""{hueco_banner(idioma, "slot-cabecera")}
<nav class="migas" aria-label="Breadcrumb"><a href="/">{esc(u["inicio"])}</a> › <a href="/{prefijo(idioma)}liga/{SLUG_LIGA[liga]}.html">{esc(liga)}</a> › <span aria-current="page">{esc(u["clasificacion"])}</span></nav>
<a class="boton-volver boton-volver-enlace" href="/">{esc(u["volver"])}</a>
<article class="ficha-club">
<h1>{esc(u["clasificacionDe"].format(l=liga))}</h1>
<p class="club-intro">{esc(u["clasifIntro"].format(l=liga))}</p>
<section class="club-seccion">{tabla_clasificacion(liga, idioma, clubes=clubes)}
<p class="club-fuente">{fuente_clasificacion(liga, idioma)}</p></section>
{seccion_jornada(liga, idioma, clubes)}
{botones_compartir(idioma, titulo, urls[idioma])}
</article>
{bloque_sigue(idioma, liga)}
{hueco_banner(idioma, "slot-pie")}"""
    return documento(idioma, titulo, descripcion, urls[idioma], urls, cuerpo,
                     og_tipo="website", extra_head=extra,
                     scripts_extra='<script src="/directo.js" defer></script>\n')


# --- Calendario, directo e historial (2026-12-30) ---
# data/calendarios.json: partidos únicos de las 5 ligas (ESPN, ver
# actualizar_calendarios.py). data/historial-equipos.json: entradas
# acumuladas por equipo (ver actualizar_historial.py). La sección de
# directo lleva en data-* el próximo y el último partido: directo.js
# consulta ESPN desde el navegador solo en ventana de partido.

def partidos_de(slug_club):
    return [p for p in CALENDARIOS.get("partidos") or []
            if slug_club in (p["local"], p["visitante"])]


def nombre_corto(slug_club, clubes):
    ficha = clubes.fichas.get(slug_club) or {}
    return ficha.get("buscar") or ficha.get("nombre") or slug_club


def fecha_hora_partido(iso, idioma):
    """ISO en UTC -> «2 ene 2027 · 16:15» en horario peninsular español."""
    from datetime import datetime
    from zoneinfo import ZoneInfo
    try:
        momento = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
    except ValueError:
        return str(iso)
    local = momento.astimezone(ZoneInfo("Europe/Madrid"))
    mes = UI[idioma]["mesesCortos"][local.month - 1]
    if idioma == "zh":
        return f"{local.year}年{mes}{local.day}日 · {local:%H:%M}"
    return f"{local.day} {mes} {local.year} · {local:%H:%M}"


def seccion_directo(slug_club, idioma, clubes):
    u = UI[idioma]
    equipo = (CALENDARIOS.get("equipos") or {}).get(slug_club) or {}
    partidos = partidos_de(slug_club)
    if not equipo or not partidos:
        return ""
    from datetime import datetime, timezone
    ahora = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    proximos = [p for p in partidos if p["fecha"] >= ahora]
    jugados = [p for p in partidos if p["fecha"] < ahora]
    proximo = proximos[0] if proximos else None
    ultimo = jugados[-1] if jugados else None
    destacado = proximo or ultimo
    if not destacado:
        return ""
    etiqueta = u["proximoPartido"] if proximo else u["ultimoPartido"]
    local = nombre_corto(destacado["local"], clubes)
    visitante = nombre_corto(destacado["visitante"], clubes)
    marcador = ""
    if destacado["estado"] == "jugado":
        marcador = f' <strong>{destacado["goles_local"]}-{destacado["goles_visitante"]}</strong>'
    estadio = f' · {esc(destacado["estadio"])}' if destacado.get("estadio") else ""
    def url_escudo(slug_equipo):
        e = clubes.escudo_por_texto(nombre_corto(slug_equipo, clubes))
        return e["escudo"] if e else ""
    attrs = (f'data-mf-directo data-codigo="{esc(equipo["codigo"])}" '
             f'data-espn-id="{esc(equipo["espn_id"])}" data-idioma="{idioma}" '
             f'data-local="{esc(local)}" data-visitante="{esc(visitante)}" '
             f'data-escudo-local="{esc(url_escudo(destacado["local"]))}" '
             f'data-escudo-visitante="{esc(url_escudo(destacado["visitante"]))}"')
    # Cada candidato lleva sus propios nombres: directo.js elige el que
    # esté en ventana (próximo desde -90 min; último hasta +5 h del saque).
    if proximo:
        attrs += (f' data-evento="{esc(proximo["id"])}" '
                  f'data-fecha-evento="{esc(proximo["fecha"])}" '
                  f'data-escudo-local-proximo="{esc(url_escudo(proximo["local"]))}" '
                  f'data-escudo-visitante-proximo="{esc(url_escudo(proximo["visitante"]))}"')
    if ultimo:
        attrs += (f' data-evento-anterior="{esc(ultimo["id"])}" '
                  f'data-fecha-anterior="{esc(ultimo["fecha"])}" '
                  f'data-local-anterior="{esc(nombre_corto(ultimo["local"], clubes))}" '
                  f'data-visitante-anterior="{esc(nombre_corto(ultimo["visitante"], clubes))}" '
                  f'data-escudo-local-anterior="{esc(url_escudo(ultimo["local"]))}" '
                  f'data-escudo-visitante-anterior="{esc(url_escudo(ultimo["visitante"]))}"')
    return (f'<section class="club-seccion seccion-directo" {attrs}>'
            f'<h2>{esc(u["directoTitulo"])}</h2>'
            f'<div data-directo-cuerpo>'
            f'<p class="directo-proximo"><strong>{esc(etiqueta)}:</strong> '
            f'{escudo_mini(local, clubes)}{esc(local)} - '
            f'{escudo_mini(visitante, clubes)}{esc(visitante)}{marcador} · '
            f'{esc(fecha_hora_partido(destacado["fecha"], idioma))}{estadio}</p>'
            f'<p class="club-vacio">{esc(u["directoNota"])}</p>'
            f'</div></section>')


def seccion_calendario(slug_club, idioma, clubes):
    u = UI[idioma]
    partidos = partidos_de(slug_club)
    if not partidos:
        return ""
    from datetime import datetime, timezone
    ahora = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    filas = []
    proximo_marcado = False
    for partido in partidos:
        local = nombre_corto(partido["local"], clubes)
        visitante = nombre_corto(partido["visitante"], clubes)
        rival = partido["visitante"] if partido["local"] == slug_club else partido["local"]
        nombre_rival = visitante if partido["local"] == slug_club else local
        enlace_rival = (f'<a href="/{prefijo(idioma)}club/{rival}.html">'
                        f'{escudo_mini(nombre_rival, clubes)}{esc(nombre_rival)}</a>')
        texto_local = (enlace_rival if partido["local"] == rival
                       else escudo_mini(local, clubes) + esc(local))
        texto_visitante = (enlace_rival if partido["visitante"] == rival
                           else escudo_mini(visitante, clubes) + esc(visitante))
        if partido["estado"] == "jugado":
            gl, gv = partido["goles_local"], partido["goles_visitante"]
            propios = gl if partido["local"] == slug_club else gv
            ajenos = gv if partido["local"] == slug_club else gl
            clase = ("cal-ganado" if propios > ajenos else
                     "cal-perdido" if propios < ajenos else "cal-empatado")
            centro = f'<b class="cal-marcador">{gl}-{gv}</b>'
        elif partido["estado"] in ("aplazado", "suspendido"):
            clase = "cal-aplazado"
            centro = f'<span class="cal-estado">{esc(u[partido["estado"]])}</span>'
        else:
            clase = "cal-proximo" if not proximo_marcado and partido["fecha"] >= ahora else ""
            if clase:
                proximo_marcado = True
            centro = '<span class="cal-vs">-</span>'
        filas.append(
            f'<li class="cal-partido {clase}">'
            f'<time datetime="{esc(partido["fecha"])}">'
            f'{esc(fecha_hora_partido(partido["fecha"], idioma))}</time>'
            f'<span class="cal-equipos">{texto_local} {centro} {texto_visitante}</span></li>')
    return (f'<section class="club-seccion"><h2>{esc(u["calendario"])}</h2>'
            f'<ol class="calendario-lista">{"".join(filas)}</ol>'
            f'<p class="club-fuente">{esc(u["calendarioNota"])}</p></section>')


def seccion_noticias_club(slug_club, idioma, movimientos, clubes, noticias):
    """Una sola sección (Jose 2026-12-30): actuales + historial + plantilla,
    sin repetir la misma historia; orden cronológico descendente."""
    u = UI[idioma]
    ids_actuales = {m["id"] for m in noticias}
    items = []
    for m in noticias:
        items.append((m["fecha"],
            f'<li><a href="/{prefijo(idioma)}noticia/{m["id"]}.html">'
            f'{esc(articulo_de(m, idioma)["titular"])}</a>'
            f'<span class="club-lista-meta"><span class="etiqueta {clase_estado(m["estado"])}">'
            f'{esc(u["estados"].get(m["estado"], m["estado"]))}</span> '
            f'{ruta_mini(m["desde"], m["hacia"], clubes)}{esc(ruta_texto(m["desde"], m["hacia"], idioma))} · '
            f'<time datetime="{esc(m["fecha"])}">{esc(fecha_larga(m["fecha"], idioma))}</time></span></li>'))
    for e in HISTORIAL.get("entradas") or []:
        if slug_club not in (e.get("equipos") or []) or e["id"] in ids_actuales:
            continue
        titular = (e.get("titular") or {}).get(idioma) or \
            (e.get("titular") or {}).get("es") or e["jugador"]
        etiqueta = u["tipos"].get("Plantilla", "Plantilla") if e.get("tipo") == "Plantilla" \
            else u["estados"].get(e["estado"], e["estado"])
        cabecera = (f'<a href="{esc(e["url"])}" target="_blank" rel="noopener noreferrer">{esc(titular)}</a>'
                    if e.get("url") else f'<span>{esc(titular)}</span>')
        items.append((e["fecha"],
            f'<li>{cabecera}<span class="club-lista-meta">'
            f'<span class="etiqueta {clase_estado(e["estado"])}">{esc(etiqueta)}</span> '
            f'{ruta_mini(e["desde"], e["hacia"], clubes)}{esc(ruta_texto(e["desde"], e["hacia"], idioma))} · '
            f'<time datetime="{esc(e["fecha"])}">{esc(fecha_larga(e["fecha"], idioma))}</time></span></li>'))
    items.sort(key=lambda x: x[0], reverse=True)
    cuerpo = (f'<ul class="club-lista">{"".join(i[1] for i in items)}</ul>' if items
              else f'<p class="club-vacio">{esc(u["sinHistorial"])}</p>')
    return (f'<section class="club-seccion"><h2>{esc(u["noticiasClub"])}</h2>{cuerpo}</section>')


def seccion_resumen_plantilla(titulo, lista, vacio, idioma, clubes):
    """Altas/bajas: solo oficiales, resumen breve (Jose 2026-12-30)."""
    oficiales = [m for m in lista if m["estado"] == "Oficial"]
    if oficiales:
        cuerpo = '<ul class="club-lista lista-resumen">' + "".join(
            f'<li><a href="/{prefijo(idioma)}noticia/{m["id"]}.html">{esc(m["jugador"])}</a> '
            f'<span class="club-lista-meta">{ruta_mini(m["desde"], m["hacia"], clubes)}'
            f'{esc(ruta_texto(m["desde"], m["hacia"], idioma))} · '
            f'<time datetime="{esc(m["fecha"])}">{esc(fecha_larga(m["fecha"], idioma))}</time></span></li>'
            for m in oficiales) + '</ul>'
    else:
        cuerpo = f'<p class="club-vacio">{esc(vacio)}</p>'
    return f'<section class="club-seccion"><h2>{esc(titulo)}</h2>{cuerpo}</section>'

def pagina_club(slug_club, ficha, idioma, movimientos, clubes):
    u = UI[idioma]
    urls = {i: url_club(i, slug_club) for i in IDIOMAS}
    pais = PAISES.get(ficha.get("pais"), {}).get(idioma, ficha.get("pais") or "")
    aforo = numero(ficha["aforo"], idioma) if ficha.get("aforo") else ""
    datos_tpl = dict(n=ficha["nombre"], liga=ficha.get("liga") or "",
                     fundacion=ficha.get("fundacion") or "", estadio=ficha.get("estadio") or "",
                     aforo=aforo, ciudad=ficha.get("ciudad") or "", pais=pais)
    titulo = u["clubTitulo"].format(**datos_tpl)
    descripcion = recortar(u["clubDesc"].format(**datos_tpl), 90 if idioma == "zh" else 160)
    intro = u["clubIntro"].format(**datos_tpl)
    escudo = clubes.escudo_de(slug_club, ficha)
    if escudo:
        disco = (f'<span class="escudo-disco escudo-grande"><img class="club-escudo-img" '
                 f'src="{esc(escudo["escudo"])}" alt="{esc(ficha["nombre"])}" '
                 f'referrerpolicy="no-referrer"></span>')
        imagen = escudo["escudo"]
    else:
        disco = (f'<span class="escudo-disco escudo-grande">{circulo(ficha["nombre"], clubes)}</span>')
        imagen = None
    filas = [(u["clubLiga"], ficha.get("liga")), (u["clubFundacion"], ficha.get("fundacion")),
             (u["clubEstadio"], ficha.get("estadio")), (u["clubAforo"], aforo or None),
             (u["clubCiudad"], ficha.get("ciudad")), (u["clubPais"], pais or None)]
    datos_html = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>"
                         for k, v in filas if v not in (None, ""))
    noticias, altas, bajas, _lesionados_mov = clubes.movimientos_de(slug_club, movimientos)
    jsonld = {
        "@context": "https://schema.org",
        "@type": "SportsTeam",
        "name": ficha["nombre"],
        "url": urls[idioma],
        "sport": "Football",
        "memberOf": {"@type": "SportsOrganization", "name": ficha.get("liga")},
        "foundingDate": str(ficha.get("fundacion") or ""),
        "location": {"@type": "Place", "name": ficha.get("estadio"),
                     "address": {"@type": "PostalAddress",
                                 "addressLocality": ficha.get("ciudad"),
                                 "addressCountry": pais}},
    }
    if imagen:
        jsonld["logo"] = imagen
    extra = (f'<script type="application/ld+json">'
             f'{json.dumps(jsonld, ensure_ascii=False).replace("</", "<" + chr(92) + "/")}'
             f'</script>\n')
    seccion = lambda titulo_s, lista: (f'<section class="club-seccion"><h2>{esc(titulo_s)}</h2>'
                                       f'{lista_club(lista, idioma, clubes)}</section>')
    cuerpo = f"""{hueco_banner(idioma, "slot-cabecera")}
<nav class="migas" aria-label="Breadcrumb"><a href="/">{esc(u["inicio"])}</a> › <a href="/{prefijo(idioma)}liga/{SLUG_LIGA.get(ficha.get("liga"), "laliga")}.html">{esc(ficha.get("liga") or "")}</a> › <span aria-current="page">{esc(ficha["nombre"])}</span></nav>
<a class="boton-volver boton-volver-enlace" href="/">{esc(u["volver"])}</a>
<article class="ficha-club">
<header class="club-cabecera">
{disco}
<div>
<h1>{esc(ficha["nombre"])}</h1>
<p class="club-liga">{esc(ficha.get("liga") or "")}</p>
<a class="boton-mercado boton-mercado-enlace" href="/?buscar={esc(ficha.get("buscar") or ficha["nombre"])}">{esc(u["verEnMercado"])}</a>
</div>
</header>
<p class="club-intro">{esc(intro)}</p>
<dl class="club-datos">{datos_html}</dl>
{f'<p class="club-fuente"><a href="{esc(ficha["fuente"])}" target="_blank" rel="noopener noreferrer">{esc(u["datosFuente"])}</a></p>' if ficha.get("fuente") else ""}
{seccion_directo(slug_club, idioma, clubes)}
{seccion_equipaciones(slug_club, idioma)}
{seccion_lesionados(slug_club, idioma)}
{seccion_clasificacion_club(slug_club, ficha, idioma, clubes)}
{seccion_calendario(slug_club, idioma, clubes)}
{seccion_noticias_club(slug_club, idioma, movimientos, clubes, noticias)}
{hueco_nativo(idioma)}
{seccion_resumen_plantilla(u["altas"], altas, u["sinAltasOficiales"], idioma, clubes)}
{seccion_resumen_plantilla(u["bajas"], bajas, u["sinBajasOficiales"], idioma, clubes)}
{botones_compartir(idioma, titulo, urls[idioma])}
</article>
{bloque_sigue(idioma, ficha.get("liga"))}
{hueco_banner(idioma, "slot-pie")}"""
    return documento(idioma, titulo, descripcion, urls[idioma], urls, cuerpo,
                     og_tipo="website", imagen=imagen, imagen_alt=ficha["nombre"],
                     extra_head=extra,
                     scripts_extra='<script src="/directo.js" defer></script>\n')



def pagina_liga(liga, idioma, movimientos, clubes):
    u = UI[idioma]
    urls = {i: url_liga(i, liga) for i in IDIOMAS}
    titulo = u["ligaTitulo"].format(l=liga)
    descripcion = recortar(u["ligaDesc"].format(l=liga), 90 if idioma == "zh" else 160)
    de_liga = [m for m in movimientos if m["liga"] == liga]
    noticias = lista_club(de_liga[:20], idioma, clubes) if de_liga else f'<p class="club-vacio">{esc(u["sinNoticiasLiga"])}</p>'
    equipos = "".join(
        f'<li><a href="/{prefijo(idioma)}club/{slug_club}.html">'
        f'{escudo_mini(ficha["nombre"], clubes)}{esc(ficha["nombre"])}</a></li>'
        for slug_club, ficha in clubes.fichas.items() if ficha.get("liga") == liga)
    jsonld = {"@context": "https://schema.org", "@type": "CollectionPage",
              "name": titulo, "description": descripcion, "url": urls[idioma],
              "inLanguage": idioma,
              "publisher": {"@type": "Organization", "name": "Mundo Fichaje",
                            "url": BASE + "/", "sameAs": [YOUTUBE_URL]}}
    extra = (f'<script type="application/ld+json">'
             f'{json.dumps(jsonld, ensure_ascii=False).replace("</", "<" + chr(92) + "/")}'
             f'</script>\n')
    cuerpo = f"""{hueco_banner(idioma, "slot-cabecera")}
<nav class="migas" aria-label="Breadcrumb"><a href="/">{esc(u["inicio"])}</a> › <span aria-current="page">{esc(liga)}</span></nav>
<a class="boton-volver boton-volver-enlace" href="/">{esc(u["volver"])}</a>
<article class="ficha-club">
<h1>{esc(u["verLiga"].format(l=liga))}</h1>
<p class="club-intro">{esc(u["ligaIntro"].format(l=liga))}</p>
{botones_compartir(idioma, titulo, urls[idioma])}
<section class="club-seccion"><h2>{esc(u["noticiasLiga"].format(l=liga))}</h2>{noticias}</section>
<section class="club-seccion">{tabla_clasificacion(liga, idioma, clubes=clubes)}
<p class="club-fuente">{fuente_clasificacion(liga, idioma)} · <a href="/{prefijo(idioma)}clasificacion/{SLUG_LIGA[liga]}.html">{esc(u["verClasificacion"])}</a></p></section>
{seccion_jornada(liga, idioma, clubes)}
<section class="club-seccion"><h2>{esc(u["equiposLiga"].format(l=liga))}</h2><ul class="equipos-liga">{equipos}</ul></section>
</article>
{bloque_sigue(idioma, liga)}
{hueco_banner(idioma, "slot-pie")}"""
    return documento(idioma, titulo, descripcion, urls[idioma], urls, cuerpo,
                     og_tipo="website", extra_head=extra,
                     scripts_extra='<script src="/directo.js" defer></script>\n')


def fecha_rss(m):
    marca = str(m.get("ultima_hora_en") or "")
    try:
        return datetime.fromisoformat(marca.replace("Z", "+00:00"))
    except ValueError:
        pass
    try:
        return datetime.fromisoformat(m["fecha"]).replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc)


def rss_idioma(idioma, movimientos):
    items = []
    for m in movimientos[:50]:
        a = articulo_de(m, idioma)
        url = url_noticia(idioma, m["id"])
        foto = (f'\n      <media:content url="{esc(m["foto_url"])}" medium="image"/>'
                if m.get("foto_url") else "")
        items.append(f"""    <item>
      <title>{esc(a["titular"])}</title>
      <link>{esc(url)}</link>
      <guid isPermaLink="true">{esc(url)}</guid>
      <pubDate>{format_datetime(fecha_rss(m))}</pubDate>
      <category>{esc(m["liga"])}</category>
      <description>{esc(recortar(detalle_de(m, idioma), 300))}</description>{foto}
    </item>""")
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Mundo Fichaje</title>
    <link>{BASE}/</link>
    <atom:link href="{esc(url_rss(idioma))}" rel="self" type="application/rss+xml"/>
    <description>{esc(UI[idioma]["lema"])}</description>
    <language>{idioma}</language>
{chr(10).join(items)}
  </channel>
</rss>
"""


def sitemap_noticias(movimientos):
    # Sitemap de noticias (Google News): solo historias de las últimas 48 h.
    ahora = datetime.now(timezone.utc)
    urls = []
    for m in movimientos:
        cuando = fecha_rss(m)
        if ahora - cuando <= timedelta(hours=48):
            urls.append(f"""  <url>
    <loc>{esc(url_noticia("es", m["id"]))}</loc>
    <news:news>
      <news:publication><news:name>Mundo Fichaje</news:name><news:language>es</news:language></news:publication>
      <news:publication_date>{cuando.isoformat()}</news:publication_date>
      <news:title>{esc(m["articulo"]["titular"])}</news:title>
    </news:news>
  </url>""")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
            'xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'
            + "\n".join(urls) + "\n</urlset>\n")


MANIFEST = """{
  "name": "Mundo Fichaje",
  "short_name": "Mundo Fichaje",
  "description": "Rumores, oficiales y última hora del mercado de fichajes",
  "lang": "es",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#d90400",
  "icons": [
    {"src": "/logo.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any"}
  ]
}
"""


LOGO_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="92" fill="#ffffff"/>
<rect x="256" width="256" height="512" rx="92" fill="#d90400"/>
<text x="128" y="330" font-size="190" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-style="italic" fill="#16181d" text-anchor="middle">M</text>
<text x="384" y="330" font-size="190" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-style="italic" fill="#ffffff" text-anchor="middle">F</text>
</svg>
"""


def escribir(ruta, contenido, generados):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    if not ruta.exists() or ruta.read_text(encoding="utf-8") != contenido:
        ruta.write_text(contenido, encoding="utf-8")
    generados.add(ruta.resolve())


def main():
    datos = json.loads((RAIZ / "data" / "movimientos.json").read_text(encoding="utf-8"))
    movimientos = sorted(datos["movimientos"], key=lambda m: m["fecha"], reverse=True)
    clubes = Clubes(cargar_js_json("clubes.js"), cargar_js_json("escudos.js"))
    global EQUIPOS, CLASIFICACIONES, CALENDARIOS, HISTORIAL
    EQUIPOS = cargar_json_datos("equipos.json")
    CLASIFICACIONES = cargar_json_datos("clasificaciones.json")
    CALENDARIOS = cargar_json_datos("calendarios.json")
    HISTORIAL = cargar_json_datos("historial-equipos.json")
    actualizado = str(datos.get("actualizado", ""))[:10] or FECHA_FICHAS

    generados = set()
    urls_sitemap = [(BASE + "/", actualizado),
                    (BASE + "/privacidad.html", FECHA_FICHAS),
                    (BASE + "/cookies.html", FECHA_FICHAS)]
    for idioma in IDIOMAS:
        for m in movimientos:
            escribir(ruta_noticia(idioma, m["id"]),
                     pagina_noticia(m, idioma, movimientos, clubes), generados)
            lastmod = max(m["fecha"], str(m.get("ultima_hora_en") or "")[:10])
            urls_sitemap.append((url_noticia(idioma, m["id"]), lastmod))
        for slug_club, ficha in clubes.fichas.items():
            escribir(ruta_club(idioma, slug_club),
                     pagina_club(slug_club, ficha, idioma, movimientos, clubes), generados)
            noticias, *_ = clubes.movimientos_de(slug_club, movimientos)
            lastmod = max([m["fecha"] for m in noticias], default=FECHA_FICHAS)
            urls_sitemap.append((url_club(idioma, slug_club), lastmod))
        for liga in SLUG_LIGA:
            if liga not in (CLASIFICACIONES.get("ligas") or {}):
                continue
            escribir(ruta_clasificacion(idioma, liga),
                     pagina_clasificacion(liga, idioma, clubes), generados)
            urls_sitemap.append((url_clasificacion(idioma, liga),
                                 CLASIFICACIONES["ligas"][liga].get("actualizado") or actualizado))
            escribir(ruta_liga(idioma, liga),
                     pagina_liga(liga, idioma, movimientos, clubes), generados)
            urls_sitemap.append((url_liga(idioma, liga), actualizado))
        escribir(RAIZ / prefijo(idioma) / "rss.xml",
                 rss_idioma(idioma, movimientos), generados)

    escribir(RAIZ / "logo.svg", LOGO_SVG, generados)
    escribir(RAIZ / "manifest.webmanifest", MANIFEST, generados)
    escribir(RAIZ / "sitemap-noticias.xml", sitemap_noticias(movimientos), generados)
    escribir(RAIZ / "robots.txt",
             f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n"
             f"Sitemap: {BASE}/sitemap-noticias.xml\n", generados)
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url, lastmod in urls_sitemap:
        sitemap.append(f"  <url><loc>{esc(url)}</loc><lastmod>{esc(lastmod)}</lastmod></url>")
    sitemap.append("</urlset>")
    escribir(RAIZ / "sitemap.xml", "\n".join(sitemap) + "\n", generados)

    # Lista <noscript> de la portada: enlaces reales a cada noticia y club
    # para rastreadores y navegadores sin JS (con JS mandan las tarjetas).
    index = RAIZ / "index.html"
    texto_index = index.read_text(encoding="utf-8")
    enlaces = ["<!-- MF-ENLACES-SEO-INICIO (lo regenera generar_paginas.py; no editar a mano) -->",
               "<noscript><nav aria-label=\"Noticias y clubes de Mundo Fichaje\">",
               "<h2>Noticias del mercado</h2><ul>"]
    for m in movimientos:
        enlaces.append(f'<li><a href="noticia/{m["id"]}.html">'
                       f'{esc(m["articulo"]["titular"])}</a></li>')
    enlaces.append("</ul><h2>Ligas y clasificaciones</h2><ul>")
    for liga, slug_liga in SLUG_LIGA.items():
        enlaces.append(f'<li><a href="liga/{slug_liga}.html">Fichajes {esc(liga)}</a> · '
                       f'<a href="clasificacion/{slug_liga}.html">Clasificación {esc(liga)}</a></li>')
    enlaces.append("</ul><h2>Clubes</h2><ul>")
    for slug_club, ficha in clubes.fichas.items():
        enlaces.append(f'<li><a href="club/{slug_club}.html">{esc(ficha["nombre"])}</a></li>')
    enlaces.append("</ul></nav></noscript>")
    enlaces.append("<!-- MF-ENLACES-SEO-FIN -->")
    bloque = "\n".join(enlaces)
    if "<!-- MF-ENLACES-SEO-INICIO" in texto_index:
        nuevo = re.sub(r"<!-- MF-ENLACES-SEO-INICIO.*?<!-- MF-ENLACES-SEO-FIN -->",
                       bloque.replace("\\", "\\\\"), texto_index, flags=re.S)
    else:
        nuevo = texto_index.replace("</main>", bloque + "\n</main>", 1)
    if nuevo != texto_index:
        index.write_text(nuevo, encoding="utf-8")

    # Limpieza: páginas generadas de historias/clubes que ya no existen.
    borradas = 0
    for idioma in IDIOMAS:
        for carpeta in ("noticia", "club", "clasificacion", "liga"):
            directorio = RAIZ / prefijo(idioma) / carpeta
            if directorio.is_dir():
                for archivo in directorio.glob("*.html"):
                    if archivo.resolve() not in generados:
                        archivo.unlink()
                        borradas += 1

    total_bytes = sum(p.stat().st_size for p in generados)
    print(f"Páginas generadas: {len(movimientos)} noticias x {len(IDIOMAS)} idiomas "
          f"= {len(movimientos) * len(IDIOMAS)}, {len(clubes.fichas)} clubes x {len(IDIOMAS)} "
          f"= {len(clubes.fichas) * len(IDIOMAS)}, {len(SLUG_LIGA)} clasificaciones x {len(IDIOMAS)}, "
          f"sitemap con {len(urls_sitemap)} URLs, "
          f"robots.txt y logo.svg. Total {len(generados)} archivos, "
          f"{total_bytes / 1024:.0f} KiB. Borradas obsoletas: {borradas}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
