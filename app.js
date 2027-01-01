"use strict";
/* Mundo Fichaje — interfaz en 7 idiomas (es, en, fr, de, ca, it, zh).
   El idioma se guarda en localStorage (mf-idioma); la primera visita se
   detecta del navegador si coincide con uno de los siete. Los datos de
   data/movimientos.json siguen en español: estado/tipo se traducen aquí y
   el detalle usa detalle_i18n[idioma] si existe (si no, el detalle en
   español). Los nombres de clubes, ligas, jugadores y fuentes no se traducen. */
const $ = (id) => document.getElementById(id);
const IDIOMAS = ["es", "en", "fr", "de", "ca", "it", "zh"];
const LOCALES = { es: "es-ES", en: "en-GB", fr: "fr-FR", de: "de-DE", ca: "ca-ES", it: "it-IT", zh: "zh-CN" };
const I18N = {
  es: {
    titulo: "Mundo Fichaje — Rumores, oficiales y última hora del mercado",
    descripcion: "Mercado de fichajes día a día: rumores, oficiales, altas, bajas y cesiones de LaLiga y las grandes ligas europeas, con su fuente.",
    lema: "Rumores, oficiales y última hora del mercado", ultimaHora: "ÚLTIMA HORA",
    cargandoMercado: "Cargando mercado…", cargandoMov: "Cargando movimientos…",
    idiomaAria: "Idioma / Language", buscar: "Buscar jugador o club…",
    todosEstados: "Todos los estados", todasLigas: "Todas las ligas", todosTipos: "Todos los tipos",
    filtroEstado: "Filtrar por estado", filtroLiga: "Filtrar por liga", filtroTipo: "Filtrar por tipo",
    filtrosAria: "Filtros", publicidad: "Publicidad", publicidadAria: "Espacio publicitario",
    estados: { "Oficial": "Oficial", "Muy cerca": "Muy cerca", "Rumor": "Rumor" },
    tipos: { "Fichaje": "Fichaje", "Cesión": "Cesión", "Salida": "Salida", "Renovación": "Renovación", "Lesión": "Lesión", "Plantilla": "Plantilla" },
    fuente: "Fuentes", leerNoticia: "Leer la noticia", foto: "Foto", fotosReales: "Fotos reales",
    origen: "origen", destino: "destino",
    altPartido: (j) => `${j} en un partido`,
    altDiptico: (a, b) => `Díptico de fotografías reales de partido: ${a} y ${b}`,
    deA: (a, b) => `De ${a} a ${b}`, cedidoEn: (c) => `cedido en el ${c}`,
    cuentaAbre: (r, f, a) => `LaLiga abre el ${a} · cierre en <b>${r}</b> (${f})`,
    cuentaAbierto: (r, f) => `Mercado abierto · cierre en <b>${r}</b> (${f})`,
    mercadoCerrado: "Mercado de invierno cerrado. Nos vemos en verano.",
    mercadoNombre: "Mercado de invierno 2027",
    notaMercado: "LaLiga abre el 2 de enero y cierra el 2 de febrero a las 23:59. Premier League, Bundesliga y Ligue 1 abren el 1 de enero.",
    actualizado: "Última actualización: ",
    sinResultados: "Ningún movimiento encaja con esos filtros. Prueba a quitar alguno.",
    error: "No se han podido cargar los movimientos. Recarga la página en unos minutos; si sigue fallando, avisa a Mundo Fichaje.",
    avisoTitulo: "Cómo leer esta web",
    avisoTexto: "<strong>Oficial</strong> significa que un club lo ha anunciado. <strong>Muy cerca</strong> significa que el acuerdo está cerrado o casi, a falta de reconocimiento médico o anuncio. <strong>Rumor</strong> es solo eso, un rumor contrastado por nuestra redacción: hasta que un club lo hace oficial, todo puede caerse.",
    pie1: "<strong>Mundo Fichaje</strong> · Mercado de invierno 2027 · Datos actualizados automáticamente con fuentes verificadas.",
    pieNota1: "Web de aficionados sin afiliación con clubes ni ligas. Los escudos y nombres de clubes y ligas pertenecen a sus propietarios y se muestran solo para identificarlos.",
    privacidad: "Política de privacidad", cookies: "Política de cookies", configurarCookies: "Configurar cookies",
    pieNota2: "Fotos de jugadores: Wikimedia Commons con licencia libre, autor y licencia en cada tarjeta. Cuando no hay foto libre, se usa un díptico de fotografías reales de partido. Los clubes se representan con su escudo.",
    escudosAria: "Escudos de ligas y equipos",
    eligeLiga: "Elige una liga para ver sus equipos y clasificación", agenteLibre: "Agente libre", destinoConcretar: "Destino por concretar",
    equiposDe: (l) => `Equipos de ${l} · Temporada 2026-27`,
    volverTodas: "← Todas las ligas",
    verLiga: (l) => `Ver equipos y movimientos de ${l}`,
    filtrarClub: (c) => `Filtrar movimientos de ${c}`,
    volver: "← Volver", verEnMercado: "Ver en el mercado", verFicha: (c) => `Ver la ficha de ${c}`,
    noEncontrada: "No hemos encontrado esa página",
    noEncontradaTexto: "Puede que la noticia o el club ya no estén en la web. Vuelve a la portada para ver los movimientos de hoy.",
    clubLiga: "Liga", clubFundacion: "Fundación", clubEstadio: "Estadio", clubAforo: "Aforo",
    clubCiudad: "Ciudad", clubPais: "País", datosFuente: "Datos: Wikipedia",
    noticiasClub: "Noticias del equipo", altas: "Altas", bajas: "Bajas", lesionados: "Lesionados",
    sinAltasOficiales: "Sin altas oficiales todavía", sinBajasOficiales: "Sin bajas oficiales todavía",
    sinMovimientosClub: "Sin movimientos registrados en la web todavía",
    equipaciones: "Equipaciones 2026-27", primeraEquipacion: "Primera equipación",
    segundaEquipacion: "Segunda equipación", terceraEquipacion: "Tercera equipación",
    sinTercera: "Sin tercera equipación registrada esta temporada",
    camiseta: "Camiseta", pantalon: "Pantalón", medias: "Medias",
    sinBajas: "Sin bajas confirmadas", desdeFecha: "desde el", vueltaEstimada: "Vuelta estimada",
    clasificacion: "Clasificación", clasificacionDe: (l) => `Clasificación — ${l}`,
    verClasificacion: "Ver la clasificación completa",
    tablaCabecera: ["Pos", "Equipo", "PJ", "G", "E", "P", "GF", "GC", "DG", "Pts"],
    zonas: { champions: "Champions League", europa: "Europa League", conference: "Conference League",
             descenso: "Descenso", playoff_descenso: "Playoff de descenso" },
    posicionClub: (n) => `Posición en la clasificación: ${n}º`,
    colores: { blanco: "blanco", negro: "negro", gris: "gris", rojo: "rojo", granate: "granate",
               rosa: "rosa", naranja: "naranja", amarillo: "amarillo", dorado: "dorado", verde: "verde",
               azul: "azul", azul_marino: "azul marino", celeste: "celeste", turquesa: "turquesa",
               morado: "morado", marron: "marrón", crema: "crema" },
  },
  en: {
    titulo: "Mundo Fichaje — Transfer rumours, done deals and latest market news",
    descripcion: "The transfer market day by day: rumours, done deals, signings, departures and loans from LaLiga and Europe's big leagues, each with its source.",
    lema: "Transfer rumours, done deals and latest market news", ultimaHora: "BREAKING",
    cargandoMercado: "Loading the market…", cargandoMov: "Loading moves…",
    idiomaAria: "Language / Idioma", buscar: "Search player or club…",
    todosEstados: "All statuses", todasLigas: "All leagues", todosTipos: "All types",
    filtroEstado: "Filter by status", filtroLiga: "Filter by league", filtroTipo: "Filter by type",
    filtrosAria: "Filters", publicidad: "Advertisement", publicidadAria: "Advertising space",
    estados: { "Oficial": "Official", "Muy cerca": "Very close", "Rumor": "Rumour" },
    tipos: { "Fichaje": "Signing", "Cesión": "Loan", "Salida": "Departure", "Renovación": "Renewal", "Lesión": "Injury", "Plantilla": "Squad news" },
    fuente: "Sources", leerNoticia: "Read the story", foto: "Photo", fotosReales: "Real photos",
    origen: "origin", destino: "destination",
    altPartido: (j) => `${j} in a match`,
    altDiptico: (a, b) => `Diptych of real match photographs: ${a} and ${b}`,
    deA: (a, b) => `From ${a} to ${b}`, cedidoEn: (c) => `on loan at ${c}`,
    cuentaAbre: (r, f, a) => `LaLiga opens on ${a} · closes in <b>${r}</b> (${f})`,
    cuentaAbierto: (r, f) => `Market open · closes in <b>${r}</b> (${f})`,
    mercadoCerrado: "Winter market closed. See you in the summer.",
    mercadoNombre: "Winter transfer market 2027",
    notaMercado: "LaLiga opens on 2 January and closes on 2 February at 23:59. The Premier League, Bundesliga and Ligue 1 open on 1 January.",
    actualizado: "Last updated: ",
    sinResultados: "No moves match those filters. Try removing one.",
    error: "The moves could not be loaded. Reload the page in a few minutes; if it keeps failing, let Mundo Fichaje know.",
    avisoTitulo: "How to read this site",
    avisoTexto: "<strong>Official</strong> means a club has announced it. <strong>Very close</strong> means the deal is done or nearly done, pending a medical or an announcement. <strong>Rumour</strong> is just that, a rumour published by an outlet: until a club makes it official, anything can fall through. Every card carries its source so you can check it.",
    pie1: "<strong>Mundo Fichaje</strong> · Winter market 2027 · Data updated automatically from verified sources.",
    pieNota1: "Fan site with no affiliation to clubs or leagues. Club and league crests and names belong to their owners and are shown only to identify them.",
    privacidad: "Privacy policy", cookies: "Cookie policy", configurarCookies: "Cookie settings",
    pieNota2: "Player photos: Wikimedia Commons under a free licence, author and licence on each card. When no free photo exists, a diptych of real match photographs is used. Clubs are shown with their crest.",
    escudosAria: "League and team crests",
    eligeLiga: "Pick a league to see its teams and table", agenteLibre: "Free agent", destinoConcretar: "Destination to be decided",
    equiposDe: (l) => `${l} teams · 2026-27 season`,
    volverTodas: "← All leagues",
    verLiga: (l) => `See ${l} teams and moves`,
    filtrarClub: (c) => `Filter ${c} moves`,
    volver: "← Back", verEnMercado: "See in the market", verFicha: (c) => `See the ${c} profile`,
    noEncontrada: "We could not find that page",
    noEncontradaTexto: "The story or club may no longer be on the site. Head back to the front page for today's moves.",
    clubLiga: "League", clubFundacion: "Founded", clubEstadio: "Stadium", clubAforo: "Capacity",
    clubCiudad: "City", clubPais: "Country", datosFuente: "Data: Wikipedia",
    noticiasClub: "Team news", altas: "Arrivals", bajas: "Departures", lesionados: "Injured players",
    sinAltasOficiales: "No official arrivals yet", sinBajasOficiales: "No official departures yet",
    sinMovimientosClub: "No moves registered on this site yet",
    equipaciones: "Kits 2026-27", primeraEquipacion: "Home kit",
    segundaEquipacion: "Away kit", terceraEquipacion: "Third kit",
    sinTercera: "No third kit registered this season",
    camiseta: "Shirt", pantalon: "Shorts", medias: "Socks",
    sinBajas: "No confirmed absences", desdeFecha: "since", vueltaEstimada: "Expected return",
    clasificacion: "League table", clasificacionDe: (l) => `${l} table`,
    verClasificacion: "View the full table",
    tablaCabecera: ["Pos", "Team", "P", "W", "D", "L", "GF", "GA", "GD", "Pts"],
    zonas: { champions: "Champions League", europa: "Europa League", conference: "Conference League",
             descenso: "Relegation", playoff_descenso: "Relegation play-off" },
    posicionClub: (n) => `Table position: ${n}`,
    colores: { blanco: "white", negro: "black", gris: "grey", rojo: "red", granate: "maroon",
               rosa: "pink", naranja: "orange", amarillo: "yellow", dorado: "gold", verde: "green",
               azul: "blue", azul_marino: "navy blue", celeste: "sky blue", turquesa: "turquoise",
               morado: "purple", marron: "brown", crema: "cream" },
  },
  fr: {
    titulo: "Mundo Fichaje — Rumeurs, officialisations et dernières nouvelles du mercato",
    descripcion: "Le mercato au jour le jour : rumeurs, officialisations, arrivées, départs et prêts de LaLiga et des grands championnats européens, avec leur source.",
    lema: "Rumeurs, officialisations et dernières nouvelles du mercato", ultimaHora: "DERNIÈRE MINUTE",
    cargandoMercado: "Chargement du mercato…", cargandoMov: "Chargement des mouvements…",
    idiomaAria: "Langue / Idioma", buscar: "Rechercher un joueur ou un club…",
    todosEstados: "Tous les statuts", todasLigas: "Tous les championnats", todosTipos: "Tous les types",
    filtroEstado: "Filtrer par statut", filtroLiga: "Filtrer par championnat", filtroTipo: "Filtrer par type",
    filtrosAria: "Filtres", publicidad: "Publicité", publicidadAria: "Espace publicitaire",
    estados: { "Oficial": "Officiel", "Muy cerca": "Très proche", "Rumor": "Rumeur" },
    tipos: { "Fichaje": "Recrutement", "Cesión": "Prêt", "Salida": "Départ", "Renovación": "Prolongation", "Lesión": "Blessure", "Plantilla": "Effectif" },
    fuente: "Sources", leerNoticia: "Lire l'article", foto: "Photo", fotosReales: "Photos réelles",
    origen: "origine", destino: "destination",
    altPartido: (j) => `${j} en match`,
    altDiptico: (a, b) => `Diptyque de photographies réelles de match : ${a} et ${b}`,
    deA: (a, b) => `De ${a} à ${b}`, cedidoEn: (c) => `prêté à ${c}`,
    cuentaAbre: (r, f, a) => `LaLiga ouvre le ${a} · fermeture dans <b>${r}</b> (${f})`,
    cuentaAbierto: (r, f) => `Mercato ouvert · fermeture dans <b>${r}</b> (${f})`,
    mercadoCerrado: "Mercato d'hiver fermé. À cet été.",
    mercadoNombre: "Mercato d'hiver 2027",
    notaMercado: "LaLiga ouvre le 2 janvier et ferme le 2 février à 23 h 59. La Premier League, la Bundesliga et la Ligue 1 ouvrent le 1er janvier.",
    actualizado: "Dernière mise à jour : ",
    sinResultados: "Aucun mouvement ne correspond à ces filtres. Essayez d'en retirer un.",
    error: "Impossible de charger les mouvements. Rechargez la page dans quelques minutes ; si le problème persiste, prévenez Mundo Fichaje.",
    avisoTitulo: "Comment lire ce site",
    avisoTexto: "<strong>Officiel</strong> signifie qu'un club l'a annoncé. <strong>Très proche</strong> signifie que l'accord est bouclé ou presque, en attente de la visite médicale ou de l'annonce. <strong>Rumeur</strong> n'est que cela, une rumeur publiée par un média : tant qu'un club ne l'officialise pas, tout peut capoter. Chaque carte indique sa source pour que vous puissiez la vérifier.",
    pie1: "<strong>Mundo Fichaje</strong> · Mercato d'hiver 2027 · Données mises à jour automatiquement à partir de sources vérifiées.",
    pieNota1: "Site de supporters sans affiliation avec les clubs ni les ligues. Les écussons et noms des clubs et ligues appartiennent à leurs propriétaires et ne sont montrés que pour les identifier.",
    privacidad: "Politique de confidentialité", cookies: "Politique de cookies", configurarCookies: "Configurer les cookies",
    pieNota2: "Photos des joueurs : Wikimedia Commons sous licence libre, auteur et licence sur chaque carte. Quand il n'y a pas de photo libre, un diptyque de photographies réelles de match est utilisé. Les clubs sont représentés par leur écusson.",
    escudosAria: "Écussons des ligues et des équipes",
    eligeLiga: "Choisissez un championnat pour voir ses équipes et le classement", agenteLibre: "Agent libre", destinoConcretar: "Destination à déterminer",
    equiposDe: (l) => `Équipes de ${l} · Saison 2026-27`,
    volverTodas: "← Tous les championnats",
    verLiga: (l) => `Voir les équipes et mouvements de ${l}`,
    filtrarClub: (c) => `Filtrer les mouvements de ${c}`,
    volver: "← Retour", verEnMercado: "Voir sur le mercato", verFicha: (c) => `Voir la fiche de ${c}`,
    noEncontrada: "Page introuvable",
    noEncontradaTexto: "L'article ou le club n'est peut-être plus sur le site. Revenez à la page d'accueil pour les mouvements du jour.",
    clubLiga: "Championnat", clubFundacion: "Fondation", clubEstadio: "Stade", clubAforo: "Capacité",
    clubCiudad: "Ville", clubPais: "Pays", datosFuente: "Données : Wikipédia",
    noticiasClub: "Actualités de l'équipe", altas: "Arrivées", bajas: "Départs", lesionados: "Blessés",
    sinAltasOficiales: "Aucune arrivée officielle pour le moment", sinBajasOficiales: "Aucun départ officiel pour le moment",
    sinMovimientosClub: "Aucun mouvement enregistré sur le site pour le moment",
    equipaciones: "Tenues 2026-27", primeraEquipacion: "Tenue domicile",
    segundaEquipacion: "Tenue extérieur", terceraEquipacion: "Troisième tenue",
    sinTercera: "Pas de troisième tenue enregistrée cette saison",
    camiseta: "Maillot", pantalon: "Short", medias: "Chaussettes",
    sinBajas: "Aucune absence confirmée", desdeFecha: "depuis le", vueltaEstimada: "Retour estimé",
    clasificacion: "Classement", clasificacionDe: (l) => `Classement — ${l}`,
    verClasificacion: "Voir le classement complet",
    tablaCabecera: ["Pos", "Équipe", "J", "G", "N", "P", "BP", "BC", "Diff", "Pts"],
    zonas: { champions: "Ligue des champions", europa: "Ligue Europa", conference: "Ligue Conférence",
             descenso: "Relégation", playoff_descenso: "Barrage de relégation" },
    posicionClub: (n) => `Position au classement : ${n}`,
    colores: { blanco: "blanc", negro: "noir", gris: "gris", rojo: "rouge", granate: "bordeaux",
               rosa: "rose", naranja: "orange", amarillo: "jaune", dorado: "doré", verde: "vert",
               azul: "bleu", azul_marino: "bleu marine", celeste: "bleu ciel", turquesa: "turquoise",
               morado: "violet", marron: "marron", crema: "crème" },
  },
  de: {
    titulo: "Mundo Fichaje — Gerüchte, offizielle Transfers und Aktuelles vom Markt",
    descripcion: "Der Transfermarkt Tag für Tag: Gerüchte, offizielle Transfers, Zugänge, Abgänge und Leihen aus LaLiga und Europas großen Ligen, jeweils mit Quelle.",
    lema: "Gerüchte, offizielle Transfers und Aktuelles vom Markt", ultimaHora: "EILMELDUNG",
    cargandoMercado: "Markt wird geladen…", cargandoMov: "Transfers werden geladen…",
    idiomaAria: "Sprache / Idioma", buscar: "Spieler oder Verein suchen…",
    todosEstados: "Alle Status", todasLigas: "Alle Ligen", todosTipos: "Alle Arten",
    filtroEstado: "Nach Status filtern", filtroLiga: "Nach Liga filtern", filtroTipo: "Nach Art filtern",
    filtrosAria: "Filter", publicidad: "Werbung", publicidadAria: "Werbefläche",
    estados: { "Oficial": "Offiziell", "Muy cerca": "Sehr nah", "Rumor": "Gerücht" },
    tipos: { "Fichaje": "Verpflichtung", "Cesión": "Leihe", "Salida": "Abgang", "Renovación": "Verlängerung", "Lesión": "Verletzung", "Plantilla": "Kader" },
    fuente: "Quellen", leerNoticia: "Artikel lesen", foto: "Foto", fotosReales: "Echte Fotos",
    origen: "Herkunft", destino: "Ziel",
    altPartido: (j) => `${j} in einem Spiel`,
    altDiptico: (a, b) => `Diptychon echter Spielfotos: ${a} und ${b}`,
    deA: (a, b) => `Von ${a} zu ${b}`, cedidoEn: (c) => `ausgeliehen an ${c}`,
    cuentaAbre: (r, f, a) => `LaLiga öffnet am ${a} · Schluss in <b>${r}</b> (${f})`,
    cuentaAbierto: (r, f) => `Markt geöffnet · Schluss in <b>${r}</b> (${f})`,
    mercadoCerrado: "Wintermarkt geschlossen. Bis zum Sommer.",
    mercadoNombre: "Wintertransfermarkt 2027",
    notaMercado: "LaLiga öffnet am 2. Januar und schließt am 2. Februar um 23:59 Uhr. Premier League, Bundesliga und Ligue 1 öffnen am 1. Januar.",
    actualizado: "Zuletzt aktualisiert: ",
    sinResultados: "Kein Transfer passt zu diesen Filtern. Entferne einen davon.",
    error: "Die Transfers konnten nicht geladen werden. Lade die Seite in ein paar Minuten neu; wenn es weiter fehlschlägt, sag Mundo Fichaje Bescheid.",
    avisoTitulo: "So liest du diese Seite",
    avisoTexto: "<strong>Offiziell</strong> heißt, ein Verein hat es bekannt gegeben. <strong>Sehr nah</strong> heißt, die Einigung ist erzielt oder fast, es fehlen Medizincheck oder Bekanntgabe. <strong>Gerücht</strong> ist nur das, ein von einem Medium veröffentlichtes Gerücht: Bis ein Verein es offiziell macht, kann alles platzen. Jede Karte nennt ihre Quelle, damit du sie prüfen kannst.",
    pie1: "<strong>Mundo Fichaje</strong> · Wintermarkt 2027 · Daten automatisch aus geprüften Quellen aktualisiert.",
    pieNota1: "Fanseite ohne Verbindung zu Vereinen oder Ligen. Wappen und Namen der Vereine und Ligen gehören ihren Eigentümern und werden nur zur Identifizierung gezeigt.",
    privacidad: "Datenschutzerklärung", cookies: "Cookie-Richtlinie", configurarCookies: "Cookies konfigurieren",
    pieNota2: "Spielerfotos: Wikimedia Commons unter freier Lizenz, Autor und Lizenz auf jeder Karte. Gibt es kein freies Foto, wird ein Diptychon echter Spielfotos verwendet. Die Vereine werden mit ihrem Wappen gezeigt.",
    escudosAria: "Wappen der Ligen und Teams",
    eligeLiga: "Wähle eine Liga, um ihre Teams und die Tabelle zu sehen", agenteLibre: "Vereinslos", destinoConcretar: "Ziel noch offen",
    equiposDe: (l) => `Teams der ${l} · Saison 2026/27`,
    volverTodas: "← Alle Ligen",
    verLiga: (l) => `Teams und Transfers der ${l} ansehen`,
    filtrarClub: (c) => `Transfers von ${c} filtern`,
    volver: "← Zurück", verEnMercado: "Auf dem Markt ansehen", verFicha: (c) => `Profil von ${c} ansehen`,
    noEncontrada: "Diese Seite wurde nicht gefunden",
    noEncontradaTexto: "Der Artikel oder Verein ist vielleicht nicht mehr auf der Seite. Zurück zur Startseite für die Transfers von heute.",
    clubLiga: "Liga", clubFundacion: "Gründung", clubEstadio: "Stadion", clubAforo: "Kapazität",
    clubCiudad: "Stadt", clubPais: "Land", datosFuente: "Daten: Wikipedia",
    noticiasClub: "Teamnachrichten", altas: "Zugänge", bajas: "Abgänge", lesionados: "Verletzte",
    sinAltasOficiales: "Noch keine offiziellen Zugänge", sinBajasOficiales: "Noch keine offiziellen Abgänge",
    sinMovimientosClub: "Noch keine Transfers auf dieser Seite registriert",
    equipaciones: "Trikots 2026-27", primeraEquipacion: "Heimtrikot",
    segundaEquipacion: "Auswärtstrikot", terceraEquipacion: "Ausweichtrikot",
    sinTercera: "Kein drittes Trikot in dieser Saison registriert",
    camiseta: "Trikot", pantalon: "Hose", medias: "Stutzen",
    sinBajas: "Keine bestätigten Ausfälle", desdeFecha: "seit", vueltaEstimada: "Erwartete Rückkehr",
    clasificacion: "Tabelle", clasificacionDe: (l) => `Tabelle — ${l}`,
    verClasificacion: "Gesamte Tabelle ansehen",
    tablaCabecera: ["Pos", "Team", "Sp", "S", "U", "N", "T", "GT", "Diff", "Pkt"],
    zonas: { champions: "Champions League", europa: "Europa League", conference: "Conference League",
             descenso: "Abstieg", playoff_descenso: "Relegationsplatz" },
    posicionClub: (n) => `Tabellenplatz: ${n}`,
    colores: { blanco: "Weiß", negro: "Schwarz", gris: "Grau", rojo: "Rot", granate: "Weinrot",
               rosa: "Rosa", naranja: "Orange", amarillo: "Gelb", dorado: "Gold", verde: "Grün",
               azul: "Blau", azul_marino: "Dunkelblau", celeste: "Hellblau", turquesa: "Türkis",
               morado: "Lila", marron: "Braun", crema: "Creme" },
  },
  ca: {
    titulo: "Mundo Fichaje — Rumors, oficials i última hora del mercat",
    descripcion: "Mercat de fitxatges dia a dia: rumors, oficials, altes, baixes i cessions de LaLiga i les grans lligues europees, amb la seva font.",
    lema: "Rumors, oficials i última hora del mercat", ultimaHora: "ÚLTIMA HORA",
    cargandoMercado: "Carregant el mercat…", cargandoMov: "Carregant moviments…",
    idiomaAria: "Idioma / Language", buscar: "Cerca jugador o club…",
    todosEstados: "Tots els estats", todasLigas: "Totes les lligues", todosTipos: "Tots els tipus",
    filtroEstado: "Filtra per estat", filtroLiga: "Filtra per lliga", filtroTipo: "Filtra per tipus",
    filtrosAria: "Filtres", publicidad: "Publicitat", publicidadAria: "Espai publicitari",
    estados: { "Oficial": "Oficial", "Muy cerca": "Molt a prop", "Rumor": "Rumor" },
    tipos: { "Fichaje": "Fitxatge", "Cesión": "Cessió", "Salida": "Sortida", "Renovación": "Renovació", "Lesión": "Lesió", "Plantilla": "Plantilla" },
    fuente: "Fonts", leerNoticia: "Llegeix la notícia", foto: "Foto", fotosReales: "Fotos reals",
    origen: "origen", destino: "destinació",
    altPartido: (j) => `${j} en un partit`,
    altDiptico: (a, b) => `Díptic de fotografies reals de partit: ${a} i ${b}`,
    deA: (a, b) => `De ${a} a ${b}`, cedidoEn: (c) => `cedit al ${c}`,
    cuentaAbre: (r, f, a) => `LaLiga obre el ${a} · tancament en <b>${r}</b> (${f})`,
    cuentaAbierto: (r, f) => `Mercat obert · tancament en <b>${r}</b> (${f})`,
    mercadoCerrado: "Mercat d'hivern tancat. Ens veiem a l'estiu.",
    mercadoNombre: "Mercat d'hivern 2027",
    notaMercado: "LaLiga obre el 2 de gener i tanca el 2 de febrer a les 23:59. La Premier League, la Bundesliga i la Ligue 1 obren l'1 de gener.",
    actualizado: "Última actualització: ",
    sinResultados: "Cap moviment encaixa amb aquests filtres. Prova de treure'n algun.",
    error: "No s'han pogut carregar els moviments. Torna a carregar la pàgina en uns minuts; si continua fallant, avisa Mundo Fichaje.",
    avisoTitulo: "Com llegir aquesta web",
    avisoTexto: "<strong>Oficial</strong> significa que un club ho ha anunciat. <strong>Molt a prop</strong> significa que l'acord està tancat o gairebé, a falta de reconeixement mèdic o anunci. <strong>Rumor</strong> és només això, un rumor publicat per un mitjà: fins que un club ho fa oficial, tot pot caure. Cada targeta porta la seva font perquè la puguis comprovar.",
    pie1: "<strong>Mundo Fichaje</strong> · Mercat d'hivern 2027 · Dades actualitzades automàticament amb fonts verificades.",
    pieNota1: "Web d'aficionats sense afiliació amb clubs ni lligues. Els escuts i noms de clubs i lligues pertanyen als seus propietaris i es mostren només per identificar-los.",
    privacidad: "Política de privadesa", cookies: "Política de galetes", configurarCookies: "Configura les galetes",
    pieNota2: "Fotos de jugadors: Wikimedia Commons amb llicència lliure, autor i llicència a cada targeta. Quan no hi ha foto lliure, s'usa un díptic de fotografies reals de partit. Els clubs es representen amb el seu escut.",
    escudosAria: "Escuts de lligues i equips",
    eligeLiga: "Tria una lliga per veure els seus equips i la classificació", agenteLibre: "Agent lliure", destinoConcretar: "Destinació per concretar",
    equiposDe: (l) => `Equips de ${l} · Temporada 2026-27`,
    volverTodas: "← Totes les lligues",
    verLiga: (l) => `Veure equips i moviments de ${l}`,
    filtrarClub: (c) => `Filtrar moviments de ${c}`,
    volver: "← Tornar", verEnMercado: "Veure al mercat", verFicha: (c) => `Veure la fitxa de ${c}`,
    noEncontrada: "No hem trobat aquesta pàgina",
    noEncontradaTexto: "Pot ser que la notícia o el club ja no siguin a la web. Torna a la portada per veure els moviments d'avui.",
    clubLiga: "Lliga", clubFundacion: "Fundació", clubEstadio: "Estadi", clubAforo: "Aforament",
    clubCiudad: "Ciutat", clubPais: "País", datosFuente: "Dades: Viquipèdia",
    noticiasClub: "Notícies de l'equip", altas: "Altes", bajas: "Baixes", lesionados: "Lesionats",
    sinAltasOficiales: "Encara no hi ha altes oficials", sinBajasOficiales: "Encara no hi ha baixes oficials",
    sinMovimientosClub: "Encara no hi ha moviments registrats a la web",
    equipaciones: "Equipacions 2026-27", primeraEquipacion: "Primera equipació",
    segundaEquipacion: "Segona equipació", terceraEquipacion: "Tercera equipació",
    sinTercera: "Sense tercera equipació registrada aquesta temporada",
    camiseta: "Samarreta", pantalon: "Pantaló", medias: "Mitges",
    sinBajas: "Sense baixes confirmades", desdeFecha: "des del", vueltaEstimada: "Tornada estimada",
    clasificacion: "Classificació", clasificacionDe: (l) => `Classificació — ${l}`,
    verClasificacion: "Veure la classificació completa",
    tablaCabecera: ["Pos", "Equip", "PJ", "G", "E", "P", "GF", "GC", "DG", "Pts"],
    zonas: { champions: "Champions League", europa: "Europa League", conference: "Conference League",
             descenso: "Descens", playoff_descenso: "Playoff de descens" },
    posicionClub: (n) => `Posició a la classificació: ${n}`,
    colores: { blanco: "blanc", negro: "negre", gris: "gris", rojo: "vermell", granate: "granat",
               rosa: "rosa", naranja: "taronja", amarillo: "groc", dorado: "daurat", verde: "verd",
               azul: "blau", azul_marino: "blau marí", celeste: "celeste", turquesa: "turquesa",
               morado: "morat", marron: "marró", crema: "crema" },
  },
  it: {
    titulo: "Mundo Fichaje — Voci, ufficialità e ultime notizie di mercato",
    descripcion: "Il mercato giorno per giorno: voci, ufficialità, acquisti, cessioni e prestiti da LaLiga e dai grandi campionati europei, ognuno con la sua fonte.",
    lema: "Voci, ufficialità e ultime notizie di mercato", ultimaHora: "ULTIM'ORA",
    cargandoMercado: "Caricamento del mercato…", cargandoMov: "Caricamento dei movimenti…",
    idiomaAria: "Lingua / Idioma", buscar: "Cerca giocatore o club…",
    todosEstados: "Tutti gli stati", todasLigas: "Tutti i campionati", todosTipos: "Tutti i tipi",
    filtroEstado: "Filtra per stato", filtroLiga: "Filtra per campionato", filtroTipo: "Filtra per tipo",
    filtrosAria: "Filtri", publicidad: "Pubblicità", publicidadAria: "Spazio pubblicitario",
    estados: { "Oficial": "Ufficiale", "Muy cerca": "Molto vicino", "Rumor": "Voce" },
    tipos: { "Fichaje": "Acquisto", "Cesión": "Prestito", "Salida": "Cessione", "Renovación": "Rinnovo", "Lesión": "Infortunio", "Plantilla": "Rosa" },
    fuente: "Fonti", leerNoticia: "Leggi la notizia", foto: "Foto", fotosReales: "Foto reali",
    origen: "origine", destino: "destinazione",
    altPartido: (j) => `${j} in partita`,
    altDiptico: (a, b) => `Dittico di fotografie reali di partita: ${a} e ${b}`,
    deA: (a, b) => `Da ${a} a ${b}`, cedidoEn: (c) => `in prestito al ${c}`,
    cuentaAbre: (r, f, a) => `LaLiga apre il ${a} · chiusura tra <b>${r}</b> (${f})`,
    cuentaAbierto: (r, f) => `Mercato aperto · chiusura tra <b>${r}</b> (${f})`,
    mercadoCerrado: "Mercato invernale chiuso. Ci vediamo in estate.",
    mercadoNombre: "Mercato invernale 2027",
    notaMercado: "LaLiga apre il 2 gennaio e chiude il 2 febbraio alle 23:59. Premier League, Bundesliga e Ligue 1 aprono il 1° gennaio.",
    actualizado: "Ultimo aggiornamento: ",
    sinResultados: "Nessun movimento corrisponde a questi filtri. Prova a toglierne uno.",
    error: "Non è stato possibile caricare i movimenti. Ricarica la pagina tra qualche minuto; se continua a non funzionare, avvisa Mundo Fichaje.",
    avisoTitulo: "Come leggere questo sito",
    avisoTexto: "<strong>Ufficiale</strong> significa che un club lo ha annunciato. <strong>Molto vicino</strong> significa che l'accordo è chiuso o quasi, in attesa di visite mediche o annuncio. <strong>Voce</strong> è solo questo, una voce pubblicata da un media: finché un club non lo rende ufficiale, tutto può saltare. Ogni scheda riporta la sua fonte, così puoi verificarla.",
    pie1: "<strong>Mundo Fichaje</strong> · Mercato invernale 2027 · Dati aggiornati automaticamente da fonti verificate.",
    pieNota1: "Sito di tifosi senza affiliazione con club o leghe. Stemmi e nomi di club e leghe appartengono ai rispettivi proprietari e sono mostrati solo per identificarli.",
    privacidad: "Informativa sulla privacy", cookies: "Informativa sui cookie", configurarCookies: "Configura i cookie",
    pieNota2: "Foto dei giocatori: Wikimedia Commons con licenza libera, autore e licenza su ogni scheda. Quando non c'è una foto libera, si usa un dittico di fotografie reali di partita. I club sono rappresentati dal loro stemma.",
    escudosAria: "Stemmi di leghe e squadre",
    eligeLiga: "Scegli un campionato per vedere le sue squadre e la classifica", agenteLibre: "Svincolato", destinoConcretar: "Destinazione da definire",
    equiposDe: (l) => `Squadre de ${l} · Stagione 2026-27`,
    volverTodas: "← Tutti i campionati",
    verLiga: (l) => `Vedi squadre e movimenti de ${l}`,
    filtrarClub: (c) => `Filtra i movimenti de ${c}`,
    volver: "← Indietro", verEnMercado: "Vedi nel mercato", verFicha: (c) => `Vedi la scheda de ${c}`,
    noEncontrada: "Pagina non trovata",
    noEncontradaTexto: "La notizia o il club potrebbero non essere più sul sito. Torna alla home per i movimenti di oggi.",
    clubLiga: "Campionato", clubFundacion: "Fondazione", clubEstadio: "Stadio", clubAforo: "Capienza",
    clubCiudad: "Città", clubPais: "Paese", datosFuente: "Dati: Wikipedia",
    noticiasClub: "Notizie della squadra", altas: "Acquisti", bajas: "Cessioni", lesionados: "Infortunati",
    sinAltasOficiales: "Nessun acquisto ufficiale finora", sinBajasOficiales: "Nessuna cessione ufficiale finora",
    sinMovimientosClub: "Nessun movimento ancora registrato sul sito",
    equipaciones: "Divise 2026-27", primeraEquipacion: "Prima divisa",
    segundaEquipacion: "Seconda divisa", terceraEquipacion: "Terza divisa",
    sinTercera: "Nessuna terza divisa registrata in questa stagione",
    camiseta: "Maglia", pantalon: "Pantaloncini", medias: "Calzettoni",
    sinBajas: "Nessuna assenza confermata", desdeFecha: "dal", vueltaEstimada: "Rientro stimato",
    clasificacion: "Classifica", clasificacionDe: (l) => `Classifica — ${l}`,
    verClasificacion: "Vedi la classifica completa",
    tablaCabecera: ["Pos", "Squadra", "PG", "V", "N", "P", "GF", "GS", "DR", "Pt"],
    zonas: { champions: "Champions League", europa: "Europa League", conference: "Conference League",
             descenso: "Retrocessione", playoff_descenso: "Playoff retrocessione" },
    posicionClub: (n) => `Posizione in classifica: ${n}`,
    colores: { blanco: "bianco", negro: "nero", gris: "grigio", rojo: "rosso", granate: "granata",
               rosa: "rosa", naranja: "arancione", amarillo: "giallo", dorado: "oro", verde: "verde",
               azul: "blu", azul_marino: "blu navy", celeste: "celeste", turquesa: "turchese",
               morado: "viola", marron: "marrone", crema: "crema" },
  },
  zh: {
    titulo: "Mundo Fichaje — 转会传闻、官宣与市场最新消息",
    descripcion: "逐日跟踪转会市场：西甲与欧洲各大联赛的传闻、官宣、引援、离队与租借，每条都附来源。",
    lema: "转会传闻、官宣与市场最新消息", ultimaHora: "最新消息",
    cargandoMercado: "正在加载市场…", cargandoMov: "正在加载转会动态…",
    idiomaAria: "语言 / Idioma", buscar: "搜索球员或俱乐部…",
    todosEstados: "全部状态", todasLigas: "全部联赛", todosTipos: "全部类型",
    filtroEstado: "按状态筛选", filtroLiga: "按联赛筛选", filtroTipo: "按类型筛选",
    filtrosAria: "筛选", publicidad: "广告", publicidadAria: "广告位",
    estados: { "Oficial": "已官宣", "Muy cerca": "非常接近", "Rumor": "传闻" },
    tipos: { "Fichaje": "引援", "Cesión": "租借", "Salida": "离队", "Renovación": "续约", "Lesión": "伤病", "Plantilla": "球队动态" },
    fuente: "来源", leerNoticia: "阅读新闻", foto: "照片", fotosReales: "真实照片",
    origen: "原俱乐部", destino: "目标俱乐部",
    altPartido: (j) => `${j} 在比赛中`,
    altDiptico: (a, b) => `真实比赛照片双联图：${a} 与 ${b}`,
    deA: (a, b) => `从 ${a} 到 ${b}`, cedidoEn: (c) => `租借效力于 ${c}`,
    cuentaAbre: (r, f, a) => `西甲${a}开启 · 距关闭 <b>${r}</b>（${f}）`,
    cuentaAbierto: (r, f) => `市场已开启 · 距关闭 <b>${r}</b>（${f}）`,
    mercadoCerrado: "冬季转会市场已关闭。夏天见。",
    mercadoNombre: "2027年冬季转会市场",
    notaMercado: "西甲1月2日开启，2月2日23:59关闭。英超、德甲和法甲1月1日开启。",
    actualizado: "最后更新：",
    sinResultados: "没有符合这些筛选条件的动态。试着去掉一个筛选条件。",
    error: "无法加载转会动态。请过几分钟刷新页面；如果仍然失败，请通知 Mundo Fichaje。",
    avisoTitulo: "如何阅读本站",
    avisoTexto: "<strong>已官宣</strong>表示俱乐部已经宣布。<strong>非常接近</strong>表示交易已敲定或接近敲定，只差体检或宣布。<strong>传闻</strong>就只是传闻，是媒体发布的消息：在俱乐部官宣之前，一切都可能告吹。每张卡片都附有来源，方便你核实。",
    pie1: "<strong>Mundo Fichaje</strong> · 2027年冬季市场 · 数据根据已核实来源自动更新。",
    pieNota1: "球迷网站，与任何俱乐部或联赛均无隶属关系。俱乐部与联赛的队徽和名称归其所有者所有，仅用于识别。",
    privacidad: "隐私政策", cookies: "Cookie 政策", configurarCookies: "Cookie 设置",
    pieNota2: "球员照片：来自 Wikimedia Commons 的自由许可图片，每张卡片均标注作者与许可。没有自由照片时，使用真实比赛照片双联图。俱乐部以其队徽表示。",
    escudosAria: "联赛与球队队徽",
    eligeLiga: "选择一个联赛查看其球队和积分榜", agenteLibre: "自由球员", destinoConcretar: "去向待定",
    equiposDe: (l) => `${l} 球队 · 2026-27 赛季`,
    volverTodas: "← 全部联赛",
    verLiga: (l) => `查看 ${l} 的球队与转会动态`,
    filtrarClub: (c) => `筛选 ${c} 的转会动态`,
    volver: "← 返回", verEnMercado: "在转会市场中查看", verFicha: (c) => `查看 ${c} 的资料`,
    noEncontrada: "未找到该页面",
    noEncontradaTexto: "该新闻或俱乐部可能已不在本站。返回首页查看今日动态。",
    clubLiga: "联赛", clubFundacion: "成立", clubEstadio: "球场", clubAforo: "容量",
    clubCiudad: "城市", clubPais: "国家", datosFuente: "数据来源：维基百科",
    noticiasClub: "球队新闻", altas: "引援", bajas: "离队", lesionados: "伤员",
    sinAltasOficiales: "暂无官宣引援", sinBajasOficiales: "暂无官宣离队",
    sinMovimientosClub: "本站暂无登记的转会动态",
    equipaciones: "2026-27赛季球衣", primeraEquipacion: "主场球衣",
    segundaEquipacion: "客场球衣", terceraEquipacion: "第三球衣",
    sinTercera: "本赛季暂无第三球衣记录",
    camiseta: "球衣", pantalon: "短裤", medias: "球袜",
    sinBajas: "暂无确认缺阵", desdeFecha: "自", vueltaEstimada: "预计复出",
    clasificacion: "积分榜", clasificacionDe: (l) => `${l}积分榜`,
    verClasificacion: "查看完整积分榜",
    tablaCabecera: ["排名", "球队", "场", "胜", "平", "负", "进球", "失球", "净胜球", "积分"],
    zonas: { champions: "欧冠", europa: "欧联", conference: "欧协联",
             descenso: "降级", playoff_descenso: "降级附加赛" },
    posicionClub: (n) => `积分榜排名：第${n}名`,
    colores: { blanco: "白色", negro: "黑色", gris: "灰色", rojo: "红色", granate: "酒红色",
               rosa: "粉色", naranja: "橙色", amarillo: "黄色", dorado: "金色", verde: "绿色",
               azul: "蓝色", azul_marino: "藏青色", celeste: "天蓝色", turquesa: "青绿色",
               morado: "紫色", marron: "棕色", crema: "米白色" },
  },
};
/* Calendario, directo e historial (2026-12-30): mismas etiquetas que
   las fichas estáticas de generar_paginas.py. */
const I18N_EXTRA = {
  "es": {
    "directoTitulo": "Partido en directo",
    "jornada": (n) => `Jornada ${n}`, "jornadaNota": "Todos los resultados de la jornada. Horas peninsulares. Marcadores en directo: ESPN, cada minuto.",
    "proximoPartido": "Próximo partido",
    "ultimoPartido": "Último partido",
    "directoNota": "Aquí aparecerán el marcador en directo (desde 0-0), la retransmisión minuto a minuto y las alineaciones con suplentes cuando se publiquen, normalmente una hora antes.",
    "calendario": "Calendario y resultados 2026-27",
    "calendarioNota": "Resultados y próximos partidos de liga. Horas en horario peninsular español. Datos: ESPN.",
    "historial": "Historial de noticias del equipo",
    "sinHistorial": "Todavía no hay noticias registradas de este equipo en el historial.",
    "aplazado": "Aplazado",
    "suspendido": "Suspendido"
  },
  "en": {
    "directoTitulo": "Live match",
    "jornada": (n) => `Matchday ${n}`, "jornadaNota": "All the matchday results. Spanish mainland times. Live scores: ESPN, every minute.",
    "proximoPartido": "Next match",
    "ultimoPartido": "Last match",
    "directoNota": "The live score (from 0-0), minute-by-minute commentary and line-ups with substitutes will appear here when published, usually an hour before kick-off.",
    "calendario": "Fixtures and results 2026-27",
    "calendarioNota": "League results and upcoming fixtures. Times in Spanish mainland time. Data: ESPN.",
    "historial": "Team news history",
    "sinHistorial": "No news recorded for this team in the history yet.",
    "aplazado": "Postponed",
    "suspendido": "Cancelled"
  },
  "fr": {
    "directoTitulo": "Match en direct",
    "jornada": (n) => `Journée ${n}`, "jornadaNota": "Tous les résultats de la journée. Heures de l'Espagne péninsulaire. Scores en direct : ESPN, chaque minute.",
    "proximoPartido": "Prochain match",
    "ultimoPartido": "Dernier match",
    "directoNota": "Le score en direct (dès 0-0), le commentaire minute par minute et les compositions avec remplaçants apparaîtront ici dès leur publication, en général une heure avant le match.",
    "calendario": "Calendrier et résultats 2026-27",
    "calendarioNota": "Résultats et prochains matchs de championnat. Heures de l'Espagne péninsulaire. Données : ESPN.",
    "historial": "Historique des nouvelles du club",
    "sinHistorial": "Aucune nouvelle enregistrée pour ce club dans l'historique pour le moment.",
    "aplazado": "Reporté",
    "suspendido": "Annulé"
  },
  "de": {
    "directoTitulo": "Live-Spiel",
    "jornada": (n) => `Spieltag ${n}`, "jornadaNota": "Alle Ergebnisse des Spieltags. Spanische Festlandzeit. Live-Ergebnisse: ESPN, jede Minute.",
    "proximoPartido": "Nächstes Spiel",
    "ultimoPartido": "Letztes Spiel",
    "directoNota": "Hier erscheinen der Live-Spielstand (ab 0-0), der Ticker Minute für Minute und die Aufstellungen mit Ersatzspielern, sobald sie veröffentlicht sind, meist eine Stunde vor Anpfiff.",
    "calendario": "Spielplan und Ergebnisse 2026-27",
    "calendarioNota": "Liga-Ergebnisse und kommende Spiele. Zeiten in spanischer Festlandzeit. Daten: ESPN.",
    "historial": "Nachrichtenverlauf des Teams",
    "sinHistorial": "Noch keine Nachrichten zu diesem Team im Verlauf.",
    "aplazado": "Verschoben",
    "suspendido": "Abgesagt"
  },
  "ca": {
    "directoTitulo": "Partit en directe",
    "jornada": (n) => `Jornada ${n}`, "jornadaNota": "Tots els resultats de la jornada. Hores peninsulars. Marcadors en directe: ESPN, cada minut.",
    "proximoPartido": "Proper partit",
    "ultimoPartido": "Últim partit",
    "directoNota": "Aquí apareixeran el marcador en directe (des de 0-0), la retransmissió minut a minut i les alineacions amb suplents quan es publiquin, normalment una hora abans.",
    "calendario": "Calendari i resultats 2026-27",
    "calendarioNota": "Resultats i propers partits de lliga. Hores en horari peninsular espanyol. Dades: ESPN.",
    "historial": "Historial de notícies de l'equip",
    "sinHistorial": "Encara no hi ha notícies registrades d'aquest equip a l'historial.",
    "aplazado": "Ajornat",
    "suspendido": "Suspes"
  },
  "it": {
    "directoTitulo": "Partita in diretta",
    "jornada": (n) => `Giornata ${n}`, "jornadaNota": "Tutti i risultati della giornata. Orari della Spagna peninsulare. Punteggi in diretta: ESPN, ogni minuto.",
    "proximoPartido": "Prossima partita",
    "ultimoPartido": "Ultima partita",
    "directoNota": "Qui appariranno il punteggio in diretta (da 0-0), la diretta minuto per minuto e le formazioni con la panchina appena pubblicate, di solito un'ora prima.",
    "calendario": "Calendario e risultati 2026-27",
    "calendarioNota": "Risultati e prossime partite di campionato. Orari della Spagna peninsulare. Dati: ESPN.",
    "historial": "Storico delle notizie della squadra",
    "sinHistorial": "Nessuna notizia registrata per questa squadra nello storico, per ora.",
    "aplazado": "Rinviata",
    "suspendido": "Annullata"
  },
  "zh": {
    "directoTitulo": "比赛直播",
    "jornada": (n) => `第${n}轮`, "jornadaNota": "本轮全部赛果，时间为西班牙本土时间。实时比分：ESPN，每分钟更新。",
    "proximoPartido": "下一场比赛",
    "ultimoPartido": "上一场比赛",
    "directoNota": "实时比分（从0-0开始）、逐分钟文字直播以及含替补的阵容公布后会出现在这里，通常在开球前一小时。",
    "calendario": "2026-27赛程与赛果",
    "calendarioNota": "联赛赛果与 后续赛程，时间为西班牙本土时间。数据：ESPN。",
    "historial": "球队新闻历史",
    "sinHistorial": "该球队在历史记录中尚无新闻。",
    "aplazado": "延期",
    "suspendido": "取消"
  }
};
for (const [codigo, textos] of Object.entries(I18N_EXTRA)) Object.assign(I18N[codigo], textos);

function idiomaInicial() {
  try {
    const guardado = window.localStorage.getItem("mf-idioma");
    if (IDIOMAS.includes(guardado)) return guardado;
  } catch (e) { /* sin almacenamiento: se detecta del navegador */ }
  for (const l of navigator.languages || [navigator.language || "es"]) {
    const codigo = String(l).toLowerCase().split("-")[0];
    if (IDIOMAS.includes(codigo)) return codigo;
  }
  return "es";
}
let idioma = idiomaInicial();
let movimientos = [];
let datosMercado = null;
let datosEquipos = null;
let datosClasificaciones = null;
let datosCalendarios = null;
let datosHistorial = null;
const t = () => I18N[idioma];
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function claseEstado(e) {
  return "estado-" + e.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
}
function fechaBonita(iso) {
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString(LOCALES[idioma], { day: "numeric", month: "short" });
}
function fechaLarga(iso) {
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString(LOCALES[idioma], { day: "numeric", month: "long", year: "numeric" });
}

/* --- Fase 2: artículos, última hora y fichas de club ---
   Datos nuevos por movimiento (los fusiona el coordinador): id (slug),
   articulo {titular, entradilla, cuerpo[]}, articulo_i18n {en,fr,de,ca,it,zh},
   ultima_hora (bool) y ultima_hora_en (ISO o null). Todo con fallback: sin
   esos campos la web se comporta como en la fase 1. Las fichas de club viven
   en clubes.js (window.CLUBES_FICHA); si el archivo aún no existe, se usa
   solo lo que ya trae escudos.js y nada se inventa. */
/* MF-PURAS-INICIO (funciones sin DOM, probadas con node extrayendo este bloque) */
function normalizar(s) {
  return String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function slugClub(nombre) {
  return normalizar(nombre).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
const ULTIMA_HORA_MS = 3 * 60 * 60 * 1000; // Jose 2026-12-30: solo la ronda actual
function esUltimaHoraVigente(m, ahora) {
  if (!m || m.ultima_hora !== true || !m.ultima_hora_en) return false;
  const cuando = new Date(m.ultima_hora_en).getTime();
  if (isNaN(cuando)) return false;
  const edad = (ahora ?? Date.now()) - cuando;
  // Vigente solo dentro de las 3 horas siguientes (una ronda) (con 5 min de margen por
  // si el reloj de quien publica va un pelín por delante). Caducado = no se
  // muestra aunque ultima_hora siga a true.
  return edad >= -5 * 60 * 1000 && edad <= ULTIMA_HORA_MS;
}
function parseRuta(hash) {
  const h = String(hash ?? "");
  if (h === "" || h === "#" || h === "#/") return { tipo: "portada" };
  let m = h.match(/^#\/noticia\/(.+)$/);
  if (m) { try { return { tipo: "noticia", id: decodeURIComponent(m[1]) }; } catch (e) { return { tipo: "noticia", id: m[1] }; } }
  m = h.match(/^#\/club\/(.+)$/);
  if (m) { try { return { tipo: "club", slug: decodeURIComponent(m[1]) }; } catch (e) { return { tipo: "club", slug: m[1] }; } }
  return { tipo: "no-encontrada" };
}
function mencionaClub(texto, terminos) {
  const limpio = normalizar(texto);
  return terminos.some((termino) => {
    if (!termino) return false;
    const escapado = termino.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z0-9])" + escapado + "([^a-z0-9]|$)").test(limpio);
  });
}
/* MF-PURAS-FIN */
function idMovimiento(m) {
  // id del esquema nuevo; fallback estable para datos de fase 1 sin id.
  return m.id || slugClub(`${m.jugador}-${m.fecha}`);
}
/* Enlaces internos reales a las páginas estáticas SEO que genera
   generar_paginas.py (/noticia/<id>.html, /en/noticia/<id>.html...):
   Google indexa cada noticia como página propia y el clic en imagen o
   titular abre ese artículo (el popunder sigue armado igual, tras
   consentimiento). Las rutas hash #/noticia/<id> y #/club/<slug> se
   mantienen para enlaces antiguos ya compartidos. */
function enlaceNoticia(m) {
  return (idioma === "es" ? "noticia/" : idioma + "/noticia/") +
    encodeURIComponent(idMovimiento(m)) + ".html";
}
function enlaceClub(slug) {
  return (idioma === "es" ? "club/" : idioma + "/club/") +
    encodeURIComponent(slug) + ".html";
}
const SLUG_LIGA = { "LaLiga": "laliga", "Premier League": "premier-league",
  "Serie A": "serie-a", "Bundesliga": "bundesliga", "Ligue 1": "ligue-1" };
function enlaceClasificacion(liga) {
  return (idioma === "es" ? "clasificacion/" : idioma + "/clasificacion/") +
    (SLUG_LIGA[liga] || slugClub(liga)) + ".html";
}
function articuloDe(m) {
  const traducido = idioma !== "es" && m.articulo_i18n ? m.articulo_i18n[idioma] : null;
  const base = m.articulo || null;
  if (!traducido && !base) return null;
  // Por campo: si la traducción trae titular pero no cuerpo, el cuerpo cae
  // al artículo en español en vez de dejar la vista vacía.
  return {
    titular: (traducido && traducido.titular) || (base && base.titular) || "",
    entradilla: (traducido && traducido.entradilla) || (base && base.entradilla) || "",
    cuerpo: (traducido && Array.isArray(traducido.cuerpo) && traducido.cuerpo.length ? traducido.cuerpo : null) ||
      (base && Array.isArray(base.cuerpo) ? base.cuerpo : []),
  };
}
function titularDe(m) {
  const a = articuloDe(m);
  return (a && a.titular) || m.jugador;
}
function detalleDe(m) {
  const a = articuloDe(m);
  return (a && a.entradilla) || (m.detalle_i18n && m.detalle_i18n[idioma]) || m.detalle || "";
}
function cartelUltimaHora(m) {
  return esUltimaHoraVigente(m)
    ? `<span class="cartel-ultima-hora" role="status">${esc(t().ultimaHora)}</span>` : "";
}
function creditoFoto(m) {
  if (!m.foto_fuente) return "";
  return m.foto_fuente2
    ? `${t().fotosReales}: <a href="${esc(m.foto_fuente)}" target="_blank" rel="noopener noreferrer">${t().origen}</a> · <a href="${esc(m.foto_fuente2)}" target="_blank" rel="noopener noreferrer">${t().destino}</a> · ${esc(m.foto_autor)} · ${esc(m.foto_licencia)} · Wikimedia Commons`
    : `<a href="${esc(m.foto_fuente)}" target="_blank" rel="noopener noreferrer">${t().foto}: ${esc(m.foto_autor)} · ${esc(m.foto_licencia)} · Wikimedia Commons</a>`;
}
function fotoSrc(m) {
  return (window.IMG_DATA || {})[m.foto] || m.foto || "";
}
/* Imagenes nitidas (norma de Jose 2026-12-29): se sirve la miniatura
   grande de Wikimedia Commons (foto_url 1280px / foto_url_640) con
   srcset segun el hueco; nunca se escala una imagen pequena. Si
   Commons falla, se cae a la copia local (img-data.js / SVG diptico).
   Los dipticos se pintan como dos fotografias reales lado a lado,
   cada una en alta resolucion (foto_url + foto_url2). */
function imgFoto(m, sizes, encuadre, lazy) {
  const alt = esc(altFoto(m));
  const pos = `object-position:${encuadre}`;
  if (m.foto_url && m.foto_url2) {
    return `<span class="diptico" data-local="${esc(m.foto)}" role="img" aria-label="${alt}">` +
      `<img src="${esc(m.foto_url)}" alt="" ${lazy ? 'loading="lazy" ' : ""}referrerpolicy="no-referrer" style="${pos}">` +
      `<img src="${esc(m.foto_url2)}" alt="" ${lazy ? 'loading="lazy" ' : ""}referrerpolicy="no-referrer" style="${pos}"></span>`;
  }
  if (m.foto_url) {
    const srcset = m.foto_url_640 && m.foto_url_640 !== m.foto_url
      ? ` srcset="${esc(m.foto_url_640)} 640w, ${esc(m.foto_url)} 1280w" sizes="${sizes}"` : "";
    return `<img src="${esc(m.foto_url_640 || m.foto_url)}"${srcset} alt="${alt}" ${lazy ? 'loading="lazy" ' : ""}referrerpolicy="no-referrer" data-local="${esc(m.foto)}" style="${pos}">`;
  }
  return `<img src="${esc(fotoSrc(m))}" alt="${alt}" ${lazy ? 'loading="lazy" ' : ""}style="${pos}">`;
}
document.addEventListener("error", (ev) => {
  const img = ev.target;
  if (!(img instanceof HTMLImageElement)) return;
  const diptico = img.closest(".diptico[data-local]");
  if (diptico) {
    const local = diptico.dataset.local;
    const replazo = document.createElement("img");
    replazo.src = (window.IMG_DATA || {})[local] || local;
    replazo.alt = diptico.getAttribute("aria-label") || "";
    diptico.replaceWith(replazo);
    return;
  }
  if (img.dataset.local && !img.dataset.fallback) {
    img.dataset.fallback = "1";
    img.removeAttribute("srcset");
    img.src = (window.IMG_DATA || {})[img.dataset.local] || img.dataset.local;
  }
}, true);
function altFoto(m) {
  return m.foto_fuente2 ? t().altDiptico(m.desde, m.hacia) : t().altPartido(m.jugador);
}
function relojHasta(hasta, ahora) {
  let seg = Math.max(0, Math.floor((hasta - ahora) / 1000));
  const dias = Math.floor(seg / 86400); seg -= dias * 86400;
  const hh = String(Math.floor(seg / 3600)).padStart(2, "0");
  const mm = String(Math.floor((seg % 3600) / 60)).padStart(2, "0");
  const ss = String(seg % 60).padStart(2, "0");
  return `${dias}${idioma === "zh" ? "天" : "d"} ${hh}:${mm}:${ss}`;
}
function cuentaAtras(mercado) {
  const ahora = new Date(), abre = new Date(mercado.apertura), cierra = new Date(mercado.cierre);
  const fecha = (d) => d.toLocaleDateString(LOCALES[idioma], { day: "numeric", month: "long" });
  const fechaCierre = fecha(cierra) + " " +
    cierra.toLocaleTimeString(LOCALES[idioma], { hour: "2-digit", minute: "2-digit" });
  // Reloj vivo hasta el CIERRE (Jose 2026-12-30), bajando cada segundo.
  if (ahora < abre) return t().cuentaAbre(relojHasta(cierra, ahora), fechaCierre, fecha(abre));
  if (ahora <= cierra) return t().cuentaAbierto(relojHasta(cierra, ahora), fechaCierre);
  return t().mercadoCerrado;
}
let temporizadorCuenta = null;
function arrancarRelojCuenta() {
  if (temporizadorCuenta || !datosMercado) return;
  temporizadorCuenta = setInterval(() => {
    const el = $("cuentaAtras");
    if (el && datosMercado) el.innerHTML = cuentaAtras(datosMercado.mercado);
  }, 1000);
}

// --- Escudo del club en la banda origen→destino (petición de Jose
// 2026-12-30): escudo real de escudos.js (5 ligas + externos); el círculo
// con iniciales y color de este mapa queda solo como fallback si la imagen
// no carga o el club no tiene escudo registrado. [iniciales, color1, color2, texto, rayas]
const CLUBES = {
  "Villarreal": ["VIL", "#ffe667", "#005187", "#00335c"], "Valencia": ["VAL", "#ffffff", "#f5a300", "#111111"],
  "Real Madrid": ["RM", "#ffffff", "#febe10", "#1a2a6b"], "Racing de Santander": ["RAC", "#009444", "#ffffff", "#ffffff", 1],
  "Elche": ["ELC", "#007a3d", "#ffffff", "#ffffff", 1], "Atlético de Madrid": ["ATM", "#cb3524", "#ffffff", "#ffffff", 1],
  "Al Hilal": ["HIL", "#1c4fd6", "#ffffff", "#ffffff"], "Manchester United": ["MUN", "#da291c", "#fbe122", "#ffffff"],
  "Juventus": ["JUV", "#111111", "#ffffff", "#ffffff", 1], "Arsenal": ["ARS", "#ef0107", "#ffffff", "#ffffff"],
  "Chelsea": ["CHE", "#034694", "#ffffff", "#ffffff"], "Liverpool": ["LIV", "#c8102e", "#f6eb61", "#ffffff"],
  "Roma": ["ROM", "#8e1f2f", "#f0bc42", "#ffffff"], "Cambuur": ["CAM", "#ffd200", "#0057a8", "#00335c", 1],
  "Córdoba": ["COR", "#007a3d", "#ffffff", "#ffffff", 1], "Athletic Club": ["ATH", "#ee2523", "#ffffff", "#ffffff", 1],
  "Bolonia": ["BOL", "#a21c26", "#1b2a6b", "#ffffff", 1], "Espanyol": ["ESP", "#007fc8", "#ffffff", "#ffffff", 1],
  "Everton": ["EVE", "#003399", "#ffffff", "#ffffff"], "Milan": ["MIL", "#fb090b", "#111111", "#ffffff", 1],
  "Aston Villa": ["AVL", "#670e36", "#95bfe5", "#ffffff"], "Bayern Múnich": ["BAY", "#dc052d", "#ffffff", "#ffffff"],
  "Lorient": ["LOR", "#f26522", "#111111", "#ffffff"], "Angers": ["ANG", "#111111", "#ffffff", "#ffffff", 1],
  "Oporto": ["POR", "#00428c", "#ffffff", "#ffffff", 1], "Levante": ["LEV", "#0057a8", "#c8102e", "#ffffff", 1],
  "Fenerbahçe": ["FEN", "#ffed00", "#002d72", "#002d72", 1], "Manchester City": ["MCI", "#6cabdd", "#ffffff", "#0a2a4a"],
  "River Plate": ["RIV", "#ffffff", "#e30613", "#111111"], "Osasuna": ["OSA", "#d21034", "#0a1e46", "#ffffff"],
  "Stade de Reims": ["REI", "#e2001a", "#ffffff", "#ffffff"], "Málaga": ["MAL", "#6cabdd", "#ffffff", "#0a2a4a", 1],
  "Tottenham": ["TOT", "#ffffff", "#132257", "#132257"], "Trabzonspor": ["TRA", "#6f1423", "#4db8e8", "#ffffff", 1],
  "Barcelona": ["BAR", "#a50044", "#004d98", "#ffffff", 1], "Sevilla": ["SEV", "#ffffff", "#f43333", "#c8102e"],
  "Real Sociedad": ["RSO", "#0067b1", "#ffffff", "#ffffff", 1], "Real Betis": ["BET", "#00954c", "#ffffff", "#ffffff", 1],
  "Getafe": ["GET", "#005999", "#ffffff", "#ffffff"], "Celta": ["CEL", "#8ac3ee", "#ffffff", "#0a2a4a"],
  "Girona": ["GIR", "#cd2534", "#ffffff", "#ffffff", 1], "Mallorca": ["MLL", "#e20613", "#111111", "#ffffff"],
  "Rayo Vallecano": ["RAY", "#ffffff", "#e30613", "#111111"], "Alavés": ["ALA", "#0057a8", "#ffffff", "#ffffff", 1],
  "Las Palmas": ["LPA", "#ffe600", "#0057a8", "#00335c"], "Leganés": ["LEG", "#0057a8", "#ffffff", "#ffffff", 1],
  "Valladolid": ["VLL", "#7b2d8b", "#ffffff", "#ffffff", 1], "Granada": ["GRA", "#c8102e", "#ffffff", "#ffffff", 1],
  "Cádiz": ["CAD", "#ffe600", "#0057a8", "#00335c"], "Almería": ["ALM", "#e30613", "#ffffff", "#ffffff", 1],
  "Paris Saint-Germain": ["PSG", "#004170", "#da291c", "#ffffff"], "Inter": ["INT", "#0068a8", "#111111", "#ffffff", 1],
  "Napoli": ["NAP", "#12a0d7", "#ffffff", "#ffffff"], "Borussia Dortmund": ["BVB", "#fde100", "#111111", "#111111"],
  "Newcastle": ["NEW", "#111111", "#ffffff", "#ffffff", 1], "West Ham": ["WHU", "#7a263a", "#1bb1e7", "#ffffff"],
  "Benfica": ["BEN", "#e30613", "#ffffff", "#ffffff"], "Sporting CP": ["SCP", "#008057", "#ffffff", "#ffffff", 1],
};
const PALETA = [["#334155", "#94a3b8"], ["#7c2d12", "#fb923c"], ["#14532d", "#4ade80"], ["#1e3a8a", "#60a5fa"], ["#581c87", "#c084fc"], ["#831843", "#f472b6"]];
let indiceEscudos = null;
function escudoPorNombre(nombre) {
  if (!indiceEscudos) {
    indiceEscudos = {};
    const datos = window.ESCUDOS || {};
    const listas = [...Object.values(datos.equipos || {}), datos.externos || [], datos.ligas || []];
    for (const lista of listas) for (const e of lista) {
      for (const clave of [e.nombre, e.buscar, ...(e.alias || [])]) {
        if (clave) indiceEscudos[normalizar(clave)] = e;
      }
    }
  }
  return indiceEscudos[normalizar(nombre)] || null;
}
function datosClub(nombre) {
  const escudo = escudoPorNombre(nombre);
  if (CLUBES[nombre]) { const [ini, c1, c2, fg, rayas] = CLUBES[nombre]; return { nombre, ini, c1, c2, fg, rayas: !!rayas, escudo }; }
  if (escudo) return { nombre, ini: escudo.iniciales || "?", c1: escudo.color1, c2: escudo.color2,
    fg: textoSobre(escudo.color1 || "#333333"), rayas: false, escudo };
  const ini = nombre.replace(/^(Real|Club|Deportivo|Atlético|Athletic)\s+/i, "").split(/\s+/).slice(0, 3).map((p) => p[0]).join("").toUpperCase();
  let h = 0; for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const [c1, c2] = PALETA[h % PALETA.length];
  return { nombre, ini: ini || "?", c1, c2, fg: "#ffffff", rayas: false, escudo: null };
}
/* Escudo real con fallback de iniciales detrás: si la imagen carga lo tapa;
   si falla, onerror la retira y se ve el círculo con iniciales y colores. */
function escudoClub(c, mini) {
  const fondo = c.rayas
    ? `repeating-linear-gradient(90deg,${c.c1} 0 7px,${c.c2} 7px 14px)`
    : `linear-gradient(135deg,${c.c1} 58%,${c.c2} 58%)`;
  const inicial = `<span class="escudo-club-iniciales" style="background:${fondo};color:${c.fg}" aria-hidden="true"><span>${esc(c.ini)}</span></span>`;
  if (!c.escudo) return `<span class="circulo-club${mini ? " circulo-mini" : ""}" title="${esc(c.nombre)}">${inicial}</span>`;
  return `<span class="escudo-club${mini ? " escudo-club-mini" : ""}" title="${esc(c.nombre)}">${inicial}<img class="escudo-club-img" src="${esc(c.escudo.escudo)}" alt="${esc(c.nombre)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`;
}
/* Escudo pequeño junto al nombre en clasificación/calendario/directo/listas. */
function escudoMini(nombre) {
  const c = datosClub(nombre);
  if (!c.escudo) return "";
  return `<span class="escudo-mini" title="${esc(c.nombre)}"><img src="${esc(c.escudo.escudo)}" alt="${esc(c.nombre)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>`;
}
function mismoClub(desde, hacia) {
  const limpio = (x) => normalizar(String(x).replace(/\([^)]+\)/g, ""));
  return limpio(desde) !== "" && limpio(desde) === limpio(hacia);
}
function nombreRuta(nombre) {
  if (nombre === "Agente libre") return t().agenteLibre;
  if (nombre === "Destino por concretar") return t().destinoConcretar;
  return nombre;
}
function rutaTexto(desde, hacia) {
  return mismoClub(desde, hacia) ? nombreRuta(String(desde).replace(/\s*\([^)]+\)/, "").trim())
    : t().deA(nombreRuta(desde), nombreRuta(hacia));
}
function rutaMini(desde, hacia) {
  const lado = (texto) => parseClubes(texto).partes.map((c) => escudoMini(c.nombre)).join("");
  if (mismoClub(desde, hacia)) {
    const html = lado(desde);
    return html ? `<span class="ruta-mini">${html}</span>` : "";
  }
  const html = lado(desde) + lado(hacia);
  return html ? `<span class="ruta-mini">${lado(desde)}<span aria-hidden="true">→</span>${lado(hacia)}</span>` : "";
}
// "Roma (cedido en el Bolonia)" -> {partes:[Roma], nota:"cedido en el Bolonia"}
// "Chelsea, Liverpool o Roma"  -> {partes:[Chelsea, Liverpool, Roma]}
function parseClubes(texto) {
  let nota = "";
  const limpio = String(texto).replace(/\(([^)]+)\)/, (_, n) => { nota = n; return ""; }).trim();
  const partes = limpio.split(/\s*,\s*|\s+o\s+/).map((s) => s.trim()).filter(Boolean).map(datosClub);
  return { partes: partes.length ? partes : [datosClub(limpio || "?")], nota };
}
function ladoRuta(clubes, clase) {
  const mini = clubes.partes.length > 1;
  const nombres = clubes.partes.map((c) => nombreRuta(c.nombre)).join(" / ");
  return `<div class="lado-ruta ${clase}">
    <span class="circulos">${clubes.partes.map((c) => escudoClub(c, mini)).join("")}</span>
    <span class="nombre-club">${esc(nombres)}${clubes.nota ? `<small>${esc(traducirNota(clubes.nota))}</small>` : ""}</span>
  </div>`;
}
function bandaRuta(m, grande, estatica) {
  const clases = `banda-ruta ${claseEstado(m.estado)}${grande ? " banda-grande" : ""}${estatica ? " banda-estatica" : ""}`;
  if (mismoClub(m.desde, m.hacia)) {
    // Renovación / se queda: un solo escudo y nombre, sin flecha (Jose 2026-12-30).
    const etiqueta = t().tipos[m.tipo] || m.tipo;
    return `<div class="${clases} banda-solo" aria-label="${esc(rutaTexto(m.desde, m.hacia))} · ${esc(etiqueta)}">
    ${ladoRuta(parseClubes(m.desde), "lado-desde")}
    <span class="banda-etiqueta">${esc(etiqueta)}</span>
  </div>`;
  }
  return `<div class="${clases}" aria-label="${esc(rutaTexto(m.desde, m.hacia))}">
    ${ladoRuta(parseClubes(m.desde), "lado-desde")}
    <span class="flecha-ruta" aria-hidden="true"><i>›</i><i>›</i><i>›</i></span>
    ${ladoRuta(parseClubes(m.hacia), "lado-hacia")}
  </div>`;
}
// Encuadre de cada foto (object-position) para que se vea la acción y la cara.
const ENCUADRE = {
  "alejandro-garnacho.jpg": "50% 30%", "alexander-sorloth.jpg": "50% 18%", "alvaro-carreras.jpg": "55% 30%",
  "amad-diallo.jpg": "50% 14%", "artem-dovbyk.jpg": "55% 22%", "eder-garcia.jpg": "45% 32%",
  "endrick.jpg": "50% 18%", "formose-mendy.jpg": "50% 18%", "ilias-akhomach.jpg": "50% 26%",
  "kenan-yildiz.jpg": "50% 14%", "marcus-rashford.jpg": "50% 14%", "mauro-arambarri.jpg": "50% 28%",
  "ollie-watkins.jpg": "50% 14%", "rayan-ait-nouri.jpg": "50% 32%", "richarlison.jpg": "58% 30%",
  "sergio-akieme.jpg": "50% 22%",
  "samu-aghehowa-tottenham.jpg": "45% 25%", "romelu-lukaku-celta.jpg": "50% 30%",
  "vinicius-junior-arsenal.jpg": "50% 30%", "lisandro-martinez-barcelona.jpg": "50% 30%",
  "rayan-cherki-manchester-city.jpg": "50% 30%", "kevin-de-bruyne-psv.jpg": "50% 30%",
  "dodi-lukebakio-laliga.jpg": "50% 30%", "wataru-endo-gladbach.jpg": "50% 18%",
  "german-valera-partido.svg": "50% 50%", "thiago-pitarch-partido.svg": "50% 50%",
  "ilyes-hamache-partido.svg": "50% 50%", "roberto-fernandez-partido.svg": "50% 50%",
  "dominik-prpic-partido.svg": "50% 50%",
};
function traducirNota(nota) {
  const m = String(nota).match(/^cedido en (?:el|la) (.+)$/i);
  return m ? t().cedidoEn(m[1]) : nota;
}
function rellenarFiltro(id, valores) {
  const sel = $(id);
  [...new Set(valores)].sort().forEach((v) => {
    const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o);
  });
}
function etiquetarFiltros() {
  const poner = (id, primera, mapa) => {
    [...$(id).options].forEach((o, i) => {
      o.textContent = i === 0 ? primera : (mapa && mapa[o.value]) || o.value;
    });
  };
  poner("filtroEstado", t().todosEstados, t().estados);
  poner("filtroLiga", t().todasLigas, null);
  poner("filtroTipo", t().todosTipos, t().tipos);
  $("buscador").placeholder = t().buscar;
  $("buscador").setAttribute("aria-label", t().buscar);
  $("filtroEstado").setAttribute("aria-label", t().filtroEstado);
  $("filtroLiga").setAttribute("aria-label", t().filtroLiga);
  $("filtroTipo").setAttribute("aria-label", t().filtroTipo);
  $("filtros").setAttribute("aria-label", t().filtrosAria);
}
function tarjeta(m) {
  const archivo = String(m.foto || "").split("/").pop();
  const titular = titularDe(m);
  const enlace = enlaceNoticia(m);
  const vigente = esUltimaHoraVigente(m);
  // Imagen y titular enlazan al artículo estático (noticia/<id>.html); el clic
  // avisa al popunder (consentimiento.js) sin bloquear la navegación.
  // La fuente externa queda pequeña en el pie de la tarjeta.
  return `<article class="tarjeta ${claseEstado(m.estado)}">
    <figure class="cabecera-tarjeta${vigente ? " con-ultima-hora" : ""}">
      <a class="enlace-foto" href="${esc(enlace)}" data-mf-popunder aria-label="${esc(titular)}">${imgFoto(m, "(max-width:760px) 100vw, 400px", ENCUADRE[archivo] || "50% 18%", true)}</a>
      <div class="velo"></div>
      ${cartelUltimaHora(m)}
      <div class="fila-etiquetas">
        <span class="etiqueta ${claseEstado(m.estado)}">${esc(t().estados[m.estado] || m.estado)}</span>
        <span class="etiqueta etiqueta-liga">${esc(m.liga)}</span>
        <span class="etiqueta etiqueta-tipo">${esc(t().tipos[m.tipo] || m.tipo)}</span>
        <span class="fecha">${esc(fechaBonita(m.fecha))}</span>
      </div>
      <h3${titular !== m.jugador ? ' class="titular-largo"' : ""}><a class="enlace-titular" href="${esc(enlace)}" data-mf-popunder>${esc(titular)}</a></h3>
      ${bandaRuta(m, false)}
    </figure>
    <figcaption class="credito">${creditoFoto(m)}</figcaption>
    <p class="detalle">${esc(detalleDe(m))}</p>
    <p class="fuente">${t().fuente}: ${m.url ? `<a class="fuente-externa" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.fuente)}</a>` : esc(m.fuente)} · <a href="${esc(enlace)}">${t().leerNoticia}</a></p>
  </article>`;
}
function pintar() {
  const q = $("buscador").value.trim().toLowerCase();
  const estado = $("filtroEstado").value, liga = $("filtroLiga").value, tipo = $("filtroTipo").value;
  const visibles = movimientos.filter((m) =>
    (!estado || m.estado === estado) && (!liga || m.liga === liga) && (!tipo || m.tipo === tipo) &&
    (!q || `${m.jugador} ${m.desde} ${m.hacia}`.toLowerCase().includes(q)));
  // Publicidad nativa Adsterra: hueco fijo en index.html entre la primera
  // rejilla (6 tarjetas) y el resto; no se recrea al filtrar para no duplicar
  // el contenedor ni recargar el script.
  $("rejilla").innerHTML = visibles.slice(0, 6).map(tarjeta).join("");
  $("rejillaResto").innerHTML = visibles.slice(6).map(tarjeta).join("");
  $("sinResultados").hidden = !datosMercado || visibles.length > 0;
}
/* --- Franja de escudos: ligas o equipos de la liga elegida (escudos.js) --- */
function textoSobre(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.72 ? "#14141c" : "#ffffff";
}
function botonEscudo(e, esLiga) {
  const etiqueta = esLiga ? t().verLiga(e.nombre) : t().verFicha(e.nombre);
  const dentro = `<span class="escudo-disco">
      <img src="${esc(e.escudo)}" alt="${esc(e.nombre)}" loading="lazy" referrerpolicy="no-referrer"
        data-iniciales="${esc(e.iniciales)}" data-color1="${esc(e.color1)}" data-color2="${esc(e.color2)}">
    </span>
    <span class="escudo-nombre">${esc(e.nombre)}</span>`;
  if (!esLiga) {
    // Equipo: enlace real a su ficha estática (club/<slug>.html), indexable.
    return `<a class="escudo-btn" href="${esc(enlaceClub(slugClub(e.nombre)))}"
      data-liga="${esc(e.liga)}" data-buscar="${esc(e.buscar)}" data-slug="${esc(slugClub(e.nombre))}"
      title="${esc(e.nombre)}" aria-label="${esc(etiqueta)}">${dentro}</a>`;
  }
  // Sin rótulo bajo el logo (Jose 2027-01-01): el logo es el botón y la
  // clasificación se ve dentro de la pestaña de la liga y en el enlace
  // «Clasificación — <liga>» de la cabecera al elegirla. No volver a poner
  // ningún texto debajo de los logos de liga.
  return `<div class="liga-celda"><button type="button" class="escudo-btn escudo-liga"
      data-liga="${esc(e.liga)}" data-buscar="" data-slug=""
      title="${esc(e.nombre)}" aria-label="${esc(etiqueta)}">${dentro}</button></div>`;
}
/* Jornada actual de la liga elegida con todos sus resultados (Jose
   2026-12-30): mismo bloque sin repetir equipo que generar_paginas.py;
   directo.js refresca marcadores cada minuto en ventana de partido. */
const CODIGO_LIGA_ESPN = { "LaLiga": "esp.1", "Premier League": "eng.1",
  "Serie A": "ita.1", "Bundesliga": "ger.1", "Ligue 1": "fra.1" };
function jornadaActual(liga) {
  const partidos = ((datosCalendarios && datosCalendarios.partidos) || [])
    .filter((p) => p.liga === liga).slice()
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!partidos.length) return null;
  const ahora = Date.now(), DIA = 24 * 3600 * 1000;
  const equiposLiga = new Set();
  partidos.forEach((p) => { equiposLiga.add(p.local); equiposLiga.add(p.visitante); });
  const porJornada = Math.max(1, Math.floor(equiposLiga.size / 2));
  const bloque = (ancla) => {
    let mejor = null;
    for (let ini = Math.max(0, ancla - porJornada + 1);
         ini <= Math.min(ancla, partidos.length - porJornada); ini++) {
      const segmento = partidos.slice(ini, ini + porJornada);
      const equipos = segmento.flatMap((p) => [p.local, p.visitante]);
      if (new Set(equipos).size !== equipos.length) continue;
      const span = new Date(segmento[segmento.length - 1].fecha) - new Date(segmento[0].fecha);
      if (!mejor || span < mejor[0]) mejor = [span, ini, ini + porJornada - 1];
    }
    return mejor ? [mejor[1], mejor[2]] : [ancla, ancla];
  };
  let ancla = partidos.findIndex((p) => new Date(p.fecha).getTime() > ahora - 5 * 3600 * 1000);
  if (ancla < 0) ancla = partidos.length - 1;
  let [ini, fin] = bloque(ancla);
  if (new Date(partidos[ini].fecha) - ahora > 36 * 3600 * 1000 && ini > 0) {
    const [ini2, fin2] = bloque(ini - 1);
    if (ahora - new Date(partidos[fin2].fecha) < 36 * 3600 * 1000) { ini = ini2; fin = fin2; }
  }
  return { numero: Math.floor(ini / porJornada) + 1, partidos: partidos.slice(ini, fin + 1) };
}
function pintarJornada() {
  const caja = $("jornadaLiga");
  if (!caja) return;
  const liga = $("filtroLiga").value;
  const jornada = liga ? jornadaActual(liga) : null;
  if (!jornada) { caja.hidden = true; caja.innerHTML = ""; return; }
  const filas = jornada.partidos.map((partido) => {
    const local = nombreCortoClub(partido.local), visitante = nombreCortoClub(partido.visitante);
    const centro = partido.estado === "jugado"
      ? `<b class="cal-marcador" data-jornada-marcador>${partido.goles_local}-${partido.goles_visitante}</b>`
      : partido.estado === "aplazado" || partido.estado === "suspendido"
        ? `<span class="cal-estado">${esc(t()[partido.estado])}</span>`
        : `<b class="cal-marcador" data-jornada-marcador>-</b>`;
    return `<li class="cal-partido jornada-partido" data-jornada-evento="${esc(partido.id)}" data-jornada-fecha="${esc(partido.fecha)}">
      <time datetime="${esc(partido.fecha)}">${esc(fechaHoraPartido(partido.fecha))}</time>
      <span class="cal-equipos"><a href="${esc(enlaceClub(partido.local))}">${escudoMini(local)}${esc(local)}</a>
      ${centro}
      <a href="${esc(enlaceClub(partido.visitante))}">${escudoMini(visitante)}${esc(visitante)}</a>
      <span class="jornada-estado" data-jornada-estado></span></span></li>`;
  }).join("");
  caja.innerHTML = `<section class="club-seccion seccion-jornada" data-mf-jornada
      data-codigo="${esc(CODIGO_LIGA_ESPN[liga] || "")}" data-idioma="${idioma}">
    <h2>${esc(t().jornada(jornada.numero))} · ${esc(liga)}</h2>
    <ol class="calendario-lista jornada-lista">${filas}</ol>
    <p class="club-fuente">${esc(t().jornadaNota)} <a href="${esc(enlaceClasificacion(liga))}">${esc(t().clasificacionDe(liga))}</a></p>
  </section>`;
  caja.hidden = false;
  if (window.MFDirecto) window.MFDirecto.iniciar(caja);
}
function pintarEscudos() {
  const datos = window.ESCUDOS || { ligas: [], equipos: {} };
  const liga = $("filtroLiga").value;
  const rejilla = $("escudosRejilla");
  $("franjaEscudos").setAttribute("aria-label", t().escudosAria);
  $("volverLigas").hidden = !liga;
  $("volverLigas").textContent = t().volverTodas;
  if (liga && datos.equipos[liga]) {
    $("escudosTitulo").textContent = t().equiposDe(liga);
    rejilla.className = "escudos-rejilla escudos-equipos";
    rejilla.innerHTML = datos.equipos[liga].map((e) => botonEscudo(e, false)).join("");
  } else {
    $("escudosTitulo").textContent = t().eligeLiga;
    rejilla.className = "escudos-rejilla escudos-ligas";
    rejilla.innerHTML = datos.ligas.map((e) => botonEscudo(e, true)).join("");
  }
  // Fallback elegante si un escudo no carga: círculo con iniciales y colores.
  rejilla.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      const span = document.createElement("span");
      span.className = "escudo-fallback";
      span.textContent = img.dataset.iniciales || "?";
      span.style.background = `linear-gradient(135deg, ${img.dataset.color1} 58%, ${img.dataset.color2} 58%)`;
      span.style.color = textoSobre(img.dataset.color1 || "#333333");
      img.replaceWith(span);
    }, { once: true });
  });
  rejilla.querySelectorAll(".escudo-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.slug) {
        // Equipo: es un enlace a su ficha estática; navegación normal.
        return;
      }
      // Liga: selecciona la liga, muestra sus equipos y vuelve a portada.
      $("filtroLiga").value = btn.dataset.liga;
      $("buscador").value = "";
      pintarEscudos();
      pintar();
      marcarEscudoActivo();
      if (parseRuta(window.location.hash).tipo !== "portada") irA("#/");
    });
  });
  const enlaceCla = $("clasificacionLiga");
  if (enlaceCla) {
    enlaceCla.hidden = !liga;
    if (liga) {
      enlaceCla.href = enlaceClasificacion(liga);
      enlaceCla.textContent = t().clasificacionDe(liga);
    }
  }
  marcarEscudoActivo();
  pintarJornada();
}
function marcarEscudoActivo() {
  const q = $("buscador").value.trim().toLowerCase();
  const ruta = parseRuta(window.location.hash);
  document.querySelectorAll(".escudo-btn").forEach((btn) => {
    const activo = (!!btn.dataset.buscar && btn.dataset.buscar.toLowerCase() === q) ||
      (ruta.tipo === "club" && btn.dataset.slug === ruta.slug);
    btn.classList.toggle("escudo-activo", activo);
    if (btn.tagName === "BUTTON") btn.setAttribute("aria-pressed", activo ? "true" : "false");
  });
}
/* --- Vistas detalle: artículo y ficha de club (hash routing) --- */
let navegacionesInternas = 0; // cambios de hash dentro de la web (para «Volver»)
let bajarAlMercado = false;   // «Ver en el mercado»: bajar a los filtros al llegar
function irA(hash) {
  if (window.location.hash === hash) pintarVista(true);
  else window.location.hash = hash;
}
function botonVolver() {
  return `<button type="button" class="boton-volver" data-volver>${esc(t().volver)}</button>`;
}
function vistaNoEncontrada() {
  return `${botonVolver()}
    <div class="no-encontrada"><h2>${esc(t().noEncontrada)}</h2><p>${esc(t().noEncontradaTexto)}</p></div>`;
}
function filaEtiquetas(m, conFechaLarga) {
  return `<div class="fila-etiquetas-articulo">
    <span class="etiqueta ${claseEstado(m.estado)}">${esc(t().estados[m.estado] || m.estado)}</span>
    <span class="etiqueta etiqueta-liga">${esc(m.liga)}</span>
    <span class="etiqueta etiqueta-tipo">${esc(t().tipos[m.tipo] || m.tipo)}</span>
    <span class="fecha-articulo">${esc(conFechaLarga ? fechaLarga(m.fecha) : fechaBonita(m.fecha))}</span>
  </div>`;
}
function huecoPublicidadArticulo() {
  // Contenedor que consentimiento.js rellena solo tras aceptar las cookies
  // (window.MF_ads.pintarNativoArticulo). Sin consentimiento queda vacío.
  return `<aside class="slot-publicidad slot-articulo" aria-label="${esc(t().publicidadAria)}">
    <span class="slot-etiqueta">${esc(t().publicidad)}</span>
    <div class="slot-banner" data-adsterra-nativo-articulo></div>
  </aside>`;
}

/* Compartir + YouTube (2026-12-31): el enlace compartido es la página
   estática de la noticia (indexable y con foto al compartir), no el hash. */
const MF_COMPARTIR = { es:["Compartir","Copiar enlace"], en:["Share","Copy link"],
  fr:["Partager","Copier le lien"], de:["Teilen","Link kopieren"],
  ca:["Comparteix","Copia l'enllaç"], it:["Condividi","Copia il link"], zh:["分享","复制链接"] };
function botonesCompartir(m, titular) {
  const prefijo = idioma === "es" ? "" : idioma + "/";
  const url = `https://mundofichaje.github.io/${prefijo}noticia/${m.id}.html`;
  const texto = encodeURIComponent(titular), enlace = encodeURIComponent(url);
  const [compartir, copiar] = MF_COMPARTIR[idioma] || MF_COMPARTIR.es;
  return `<nav class="compartir" aria-label="${esc(compartir)}">
    <span class="compartir-etiqueta">${esc(compartir)}</span>
    <a class="compartir-boton" target="_blank" rel="noopener" href="https://wa.me/?text=${texto}%20${enlace}">WhatsApp</a>
    <a class="compartir-boton" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${texto}&url=${enlace}">X</a>
    <a class="compartir-boton" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enlace}">Facebook</a>
    <a class="compartir-boton" target="_blank" rel="noopener" href="https://t.me/share/url?url=${enlace}&text=${texto}">Telegram</a>
    <button type="button" class="compartir-boton" data-copiar-spa="${esc(url)}">${esc(copiar)}</button>
    <a class="compartir-boton" target="_blank" rel="noopener" href="https://www.youtube.com/@FichajesdeInvierno">▶ YouTube</a>
  </nav>`;
}

function vistaArticulo(m) {
  const a = articuloDe(m) || { titular: "", entradilla: "", cuerpo: [] };
  const titular = a.titular || m.jugador;
  const entradilla = a.entradilla || detalleDe(m);
  const archivo = String(m.foto || "").split("/").pop();
  const parrafos = a.cuerpo.filter((p) => String(p).trim()).map((p) => `<p>${esc(p)}</p>`);
  // Publicidad dentro del artículo: tras el segundo párrafo si hay cuerpo
  // suficiente; si no, tras la entradilla.
  const corte = parrafos.length >= 3 ? 2 : 0;
  const cuerpoHtml = parrafos.slice(0, corte).join("") + huecoPublicidadArticulo() + parrafos.slice(corte).join("");
  return `${botonVolver()}
  <article class="articulo">
    ${esUltimaHoraVigente(m) ? `<p class="cartel-ultima-hora cartel-articulo" role="status">${esc(t().ultimaHora)}</p>` : ""}
    <figure class="foto-articulo">
      ${imgFoto(m, "(max-width:860px) 100vw, 820px", ENCUADRE[archivo] || "50% 18%", false)}
      <figcaption class="credito">${creditoFoto(m)}</figcaption>
    </figure>
    ${bandaRuta(m, true, true)}
    ${filaEtiquetas(m, true)}
    <h2>${esc(titular)}</h2>
    ${entradilla ? `<p class="entradilla">${esc(entradilla)}</p>` : ""}
    ${botonesCompartir(m, titular)}
    <div class="cuerpo-articulo">${cuerpoHtml}</div>
    <p class="fuente fuente-articulo">${t().fuente}: ${esc(m.fuente)}${m.url ? ` · <a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${t().leerNoticia} ↗</a>` : ""}</p>
    ${botonesCompartir(m, titular)}
  </article>`;
}
/* Ficha de club: clubes.js (window.CLUBES_FICHA) manda; escudos.js aporta
   escudo/colores y, si clubes.js aún no existe, nombre/buscar/liga. Los
   campos null o vacíos se omiten: nunca se inventan datos. */
function escudoEquipoPorSlug(slug) {
  const equipos = (window.ESCUDOS && window.ESCUDOS.equipos) || {};
  for (const lista of Object.values(equipos)) {
    const e = lista.find((x) => slugClub(x.nombre) === slug || slugClub(x.buscar) === slug);
    if (e) return e;
  }
  return null;
}
function fichaClub(slug) {
  const fichas = (typeof window.CLUBES_FICHA === "object" && window.CLUBES_FICHA) || {};
  let ficha = fichas[slug] || null;
  if (!ficha) {
    // Por si el slug de clubes.js sale de «buscar» y no del nombre completo.
    ficha = Object.values(fichas).find((f) => f && (f.slug === slug ||
      slugClub(f.nombre || "") === slug || slugClub(f.buscar || "") === slug)) || null;
  }
  const escudo = escudoEquipoPorSlug(slug) ||
    (ficha ? escudoEquipoPorSlug(slugClub(ficha.nombre || "")) || escudoEquipoPorSlug(slugClub(ficha.buscar || "")) : null);
  if (!ficha && !escudo) return null;
  return {
    slug: (ficha && ficha.slug) || slug,
    nombre: (ficha && ficha.nombre) || escudo.nombre,
    buscar: (ficha && ficha.buscar) || (escudo && escudo.buscar) || (ficha && ficha.nombre),
    liga: (ficha && ficha.liga) || (escudo && escudo.liga) || null,
    fundacion: ficha ? ficha.fundacion : null,
    estadio: ficha ? ficha.estadio : null,
    aforo: ficha ? ficha.aforo : null,
    ciudad: ficha ? ficha.ciudad : null,
    pais: ficha ? ficha.pais : null,
    fuente: ficha ? ficha.fuente : null,
    escudo,
  };
}
function terminosClub(ficha) {
  const nombres = [ficha.buscar, ficha.nombre,
    ficha.escudo && ficha.escudo.buscar, ficha.escudo && ficha.escudo.nombre];
  return [...new Set(nombres.filter(Boolean).map(normalizar))].filter((x) => x.length >= 3);
}
function listaMovimientosClub(lista) {
  if (!lista.length) return `<p class="club-vacio">${esc(t().sinMovimientosClub)}</p>`;
  return `<ul class="club-lista">${lista.map((m) => `<li>
    <a href="${esc(enlaceNoticia(m))}">${esc(titularDe(m))}</a>
    <span class="club-lista-meta"><span class="etiqueta ${claseEstado(m.estado)}">${esc(t().estados[m.estado] || m.estado)}</span>
    ${rutaMini(m.desde, m.hacia)}${esc(rutaTexto(m.desde, m.hacia))} · ${esc(fechaBonita(m.fecha))}</span>
  </li>`).join("")}</ul>`;
}
/* --- Equipaciones, lesionados y clasificación (data/equipos.json y
   data/clasificaciones.json; si no cargan, la ficha sigue como antes) --- */
function nombreColor(codigo) {
  return (t().colores && t().colores[codigo]) || codigo || "";
}
function muestraColor(hex, codigo) {
  return `<span class="muestra-color" style="background:${esc(hex)}" title="${esc(nombreColor(codigo))}"></span>`;
}
function seccionEquipaciones(ficha) {
  const equipo = datosEquipos && datosEquipos.equipos && datosEquipos.equipos[ficha.slug];
  if (!equipo || !equipo.equipaciones) return "";
  const nombres = { primera: t().primeraEquipacion, segunda: t().segundaEquipacion,
                    tercera: t().terceraEquipacion };
  const tarjetas = ["primera", "segunda", "tercera"].map((clave) => {
    const eq = equipo.equipaciones[clave];
    if (!eq) {
      return clave === "tercera"
        ? `<div class="equipacion equipacion-vacia"><h4>${esc(nombres[clave])}</h4><p>${esc(t().sinTercera)}</p></div>`
        : "";
    }
    const colores = (eq.colores || []).map((c) => muestraColor(c.hex, c.color)).join("");
    const nombresColores = (eq.colores || []).map((c) => nombreColor(c.color)).join(" / ");
    const pieza = (etiqueta, p) => p
      ? `<li>${muestraColor(p.hex, p.color)}<span>${esc(etiqueta)}: ${esc(nombreColor(p.color))}</span></li>` : "";
    return `<div class="equipacion"><h4>${esc(nombres[clave])}</h4>
      <div class="equipacion-muestras">${colores}</div>
      <ul class="equipacion-detalle">
        <li><span class="equipacion-camiseta">${esc(t().camiseta)}: ${esc(nombresColores)}</span></li>
        ${pieza(t().pantalon, eq.pantalon)}${pieza(t().medias, eq.medias)}
      </ul></div>`;
  }).join("");
  if (!tarjetas) return "";
  return `<section class="club-seccion"><h3>${esc(t().equipaciones)}</h3>
    <div class="equipaciones-rejilla">${tarjetas}</div></section>`;
}
function seccionLesionados(ficha) {
  const equipo = datosEquipos && datosEquipos.equipos && datosEquipos.equipos[ficha.slug];
  const lista = (equipo && equipo.lesionados) || [];
  if (!lista.length) {
    return `<section class="club-seccion"><h3>${esc(t().lesionados)}</h3>
      <p class="club-vacio">${esc(t().sinBajas)}</p></section>`;
  }
  const items = lista.map((les) => {
    const meta = [];
    if (les.desde) meta.push(`${esc(t().desdeFecha)} ${esc(fechaLarga(les.desde))}`);
    if (les.vuelta_estimada) meta.push(`${esc(t().vueltaEstimada)}: ${esc(les.vuelta_estimada)}`);
    if (les.fuente) meta.push(les.url
      ? `<a href="${esc(les.url)}" target="_blank" rel="noopener noreferrer">${esc(les.fuente)}</a>`
      : esc(les.fuente));
    return `<li><strong>${esc(les.jugador)}</strong>${les.lesion ? ` — ${esc(les.lesion)}` : ""}
      ${meta.length ? `<span class="club-lista-meta">${meta.join(" · ")}</span>` : ""}</li>`;
  }).join("");
  return `<section class="club-seccion"><h3>${esc(t().lesionados)} (${lista.length})</h3>
    <ul class="club-lista lesionados-lista">${items}</ul></section>`;
}
function tablaClasificacion(liga, slugDestacado) {
  const datos = datosClasificaciones && datosClasificaciones.ligas &&
    datosClasificaciones.ligas[liga];
  if (!datos || !datos.filas || !datos.filas.length) return "";
  const cab = t().tablaCabecera.map((c, i) =>
    `<th scope="col"${i === 1 ? ' class="tabla-equipo"' : ""}>${esc(c)}</th>`).join("");
  const filas = datos.filas.map((f) => {
    const zona = f.zona ? ` zona-${f.zona}` : "";
    const propio = f.slug === slugDestacado ? " fila-propia" : "";
    const dg = f.dg > 0 ? `+${f.dg}` : String(f.dg);
    return `<tr class="fila-clasificacion${zona}${propio}">
      <td>${f.posicion}</td>
      <th scope="row" class="tabla-equipo"><a href="${esc(enlaceClub(f.slug))}">${escudoMini(nombreCortoClub(f.slug))}${esc(f.nombre)}</a></th>
      <td>${f.pj}</td><td>${f.g}</td><td>${f.e}</td><td>${f.p}</td>
      <td>${f.gf}</td><td>${f.gc}</td><td>${dg}</td><td class="tabla-puntos">${f.puntos}${f.nota ? `<sup title="${esc(f.nota)}">*</sup>` : ""}</td></tr>`;
  }).join("");
  const leyenda = [...new Set(datos.filas.map((f) => f.zona).filter(Boolean))]
    .map((z) => `<span class="leyenda-zona zona-${z}">${esc(t().zonas[z] || z)}</span>`).join("");
  return `<div class="tabla-clasificacion-caja"><table class="tabla-clasificacion">
    <thead><tr>${cab}</tr></thead><tbody>${filas}</tbody></table></div>
    ${leyenda ? `<p class="leyenda-clasificacion">${leyenda}</p>` : ""}`;
}
function seccionClasificacionClub(ficha) {
  if (!ficha.liga) return "";
  const tabla = tablaClasificacion(ficha.liga, ficha.slug);
  if (!tabla) return "";
  const datos = datosClasificaciones.ligas[ficha.liga];
  const fila = datos.filas.find((f) => f.slug === ficha.slug);
  return `<section class="club-seccion"><h3>${esc(t().clasificacionDe(ficha.liga))}</h3>
    ${fila ? `<p class="posicion-club">${esc(t().posicionClub(fila.posicion))} · ${fila.puntos} pts</p>` : ""}
    ${tabla}
    <p class="club-fuente"><a href="${esc(enlaceClasificacion(ficha.liga))}">${esc(t().verClasificacion)}</a>
    ${datos.fuente ? ` · ${esc(t().fuente)}: ${datos.url ? `<a href="${esc(datos.url)}" target="_blank" rel="noopener noreferrer">${esc(datos.fuente)}</a>` : esc(datos.fuente)}` : ""}
    ${datos.actualizado ? ` · ${esc(fechaLarga(datos.actualizado))}` : ""}</p></section>`;
}
/* --- Calendario, directo e historial (data/calendarios.json y
   data/historial-equipos.json; directo.js consulta ESPN en ventana) --- */
function partidosDe(slug) {
  return ((datosCalendarios && datosCalendarios.partidos) || [])
    .filter((p) => p.local === slug || p.visitante === slug);
}
function nombreCortoClub(slug) {
  const f = fichaClub(slug);
  return (f && (f.buscar || f.nombre)) || slug;
}
function fechaHoraPartido(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString(LOCALES[idioma], { timeZone: "Europe/Madrid",
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit" });
}
function seccionDirectoClub(ficha) {
  const equipo = datosCalendarios && datosCalendarios.equipos &&
    datosCalendarios.equipos[ficha.slug];
  const partidos = partidosDe(ficha.slug);
  if (!equipo || !partidos.length) return "";
  const ahora = new Date().toISOString();
  const proximo = partidos.find((p) => p.fecha >= ahora) || null;
  const jugados = partidos.filter((p) => p.fecha < ahora);
  const ultimo = jugados.length ? jugados[jugados.length - 1] : null;
  const destacado = proximo || ultimo;
  if (!destacado) return "";
  const local = nombreCortoClub(destacado.local);
  const visitante = nombreCortoClub(destacado.visitante);
  const marcador = destacado.estado === "jugado"
    ? ` <strong>${destacado.goles_local}-${destacado.goles_visitante}</strong>` : "";
  const urlEscudo = (slug) => { const e = escudoPorNombre(nombreCortoClub(slug)); return e ? e.escudo : ""; };
  let attrs = `data-mf-directo data-codigo="${esc(equipo.codigo)}" data-espn-id="${esc(equipo.espn_id)}" data-idioma="${idioma}" data-local="${esc(local)}" data-visitante="${esc(visitante)}" data-escudo-local="${esc(urlEscudo(destacado.local))}" data-escudo-visitante="${esc(urlEscudo(destacado.visitante))}"`;
  if (proximo) attrs += ` data-evento="${esc(proximo.id)}" data-fecha-evento="${esc(proximo.fecha)}" data-escudo-local-proximo="${esc(urlEscudo(proximo.local))}" data-escudo-visitante-proximo="${esc(urlEscudo(proximo.visitante))}"`;
  if (ultimo) attrs += ` data-evento-anterior="${esc(ultimo.id)}" data-fecha-anterior="${esc(ultimo.fecha)}" data-local-anterior="${esc(nombreCortoClub(ultimo.local))}" data-visitante-anterior="${esc(nombreCortoClub(ultimo.visitante))}" data-escudo-local-anterior="${esc(urlEscudo(ultimo.local))}" data-escudo-visitante-anterior="${esc(urlEscudo(ultimo.visitante))}"`;
  return `<section class="club-seccion seccion-directo" ${attrs}>
    <h3>${esc(t().directoTitulo)}</h3>
    <div data-directo-cuerpo>
      <p class="directo-proximo"><strong>${esc(proximo ? t().proximoPartido : t().ultimoPartido)}:</strong>
      ${escudoMini(local)}${esc(local)} - ${escudoMini(visitante)}${esc(visitante)}${marcador} · ${esc(fechaHoraPartido(destacado.fecha))}${destacado.estadio ? " · " + esc(destacado.estadio) : ""}</p>
      <p class="club-vacio">${esc(t().directoNota)}</p>
    </div></section>`;
}
function seccionCalendarioClub(ficha) {
  const partidos = partidosDe(ficha.slug);
  if (!partidos.length) return "";
  const ahora = new Date().toISOString();
  let proximoMarcado = false;
  const filas = partidos.map((partido) => {
    const rival = partido.local === ficha.slug ? partido.visitante : partido.local;
    const conEscudo = (slug) => `${escudoMini(nombreCortoClub(slug))}${esc(nombreCortoClub(slug))}`;
    const enlaceRival = `<a href="${esc(enlaceClub(rival))}">${conEscudo(rival)}</a>`;
    const textoLocal = partido.local === rival ? enlaceRival : conEscudo(partido.local);
    const textoVisitante = partido.visitante === rival ? enlaceRival : conEscudo(partido.visitante);
    let clase = "", centro;
    if (partido.estado === "jugado") {
      const propios = partido.local === ficha.slug ? partido.goles_local : partido.goles_visitante;
      const ajenos = partido.local === ficha.slug ? partido.goles_visitante : partido.goles_local;
      clase = propios > ajenos ? "cal-ganado" : propios < ajenos ? "cal-perdido" : "cal-empatado";
      centro = `<b class="cal-marcador">${partido.goles_local}-${partido.goles_visitante}</b>`;
    } else if (partido.estado === "aplazado" || partido.estado === "suspendido") {
      clase = "cal-aplazado";
      centro = `<span class="cal-estado">${esc(t()[partido.estado])}</span>`;
    } else {
      if (!proximoMarcado && partido.fecha >= ahora) { clase = "cal-proximo"; proximoMarcado = true; }
      centro = '<span class="cal-vs">-</span>';
    }
    return `<li class="cal-partido ${clase}"><time datetime="${esc(partido.fecha)}">${esc(fechaHoraPartido(partido.fecha))}</time><span class="cal-equipos">${textoLocal} ${centro} ${textoVisitante}</span></li>`;
  }).join("");
  return `<section class="club-seccion"><h3>${esc(t().calendario)}</h3>
    <ol class="calendario-lista">${filas}</ol>
    <p class="club-fuente">${esc(t().calendarioNota)}</p></section>`;
}
function seccionNoticiasClub(ficha, noticias) {
  // Una sola sección (Jose 2026-12-30): noticias actuales + historial
  // acumulado + novedades de plantilla, sin repetir la misma historia.
  const idsActuales = new Set(noticias.map((m) => idMovimiento(m)));
  const items = noticias.map((m) => ({ fecha: m.fecha, html: `<li>
    <a href="${esc(enlaceNoticia(m))}">${esc(titularDe(m))}</a>
    <span class="club-lista-meta"><span class="etiqueta ${claseEstado(m.estado)}">${esc(t().estados[m.estado] || m.estado)}</span>
    ${rutaMini(m.desde, m.hacia)}${esc(rutaTexto(m.desde, m.hacia))} · ${esc(fechaBonita(m.fecha))}</span></li>` }));
  for (const e of ((datosHistorial && datosHistorial.entradas) || [])) {
    if (!(e.equipos || []).includes(ficha.slug) || idsActuales.has(e.id)) continue;
    const titular = (e.titular && (e.titular[idioma] || e.titular.es)) || e.jugador;
    const etiqueta = e.tipo === "Plantilla" ? (t().tipos.Plantilla || e.tipo)
      : (t().estados[e.estado] || e.estado);
    const cabecera = e.url
      ? `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(titular)}</a>`
      : `<span>${esc(titular)}</span>`;
    items.push({ fecha: e.fecha, html: `<li>${cabecera}<span class="club-lista-meta"><span class="etiqueta ${claseEstado(e.estado)}">${esc(etiqueta)}</span> ${rutaMini(e.desde, e.hacia)}${esc(rutaTexto(e.desde, e.hacia))} · ${esc(fechaBonita(e.fecha))}</span></li>` });
  }
  items.sort((a, b) => b.fecha.localeCompare(a.fecha));
  const cuerpo = items.length ? `<ul class="club-lista">${items.map((i) => i.html).join("")}</ul>`
    : `<p class="club-vacio">${esc(t().sinHistorial)}</p>`;
  return `<section class="club-seccion"><h3>${esc(t().noticiasClub)}</h3>${cuerpo}</section>`;
}
function seccionResumenPlantilla(titulo, lista, vacio) {
  // Altas/bajas: solo oficiales, resumen breve de plantilla (Jose 2026-12-30).
  const oficiales = lista.filter((m) => m.estado === "Oficial");
  const cuerpo = oficiales.length
    ? `<ul class="club-lista lista-resumen">${oficiales.map((m) => `<li><a href="${esc(enlaceNoticia(m))}">${esc(m.jugador)}</a> <span class="club-lista-meta">${rutaMini(m.desde, m.hacia)}${esc(rutaTexto(m.desde, m.hacia))} · ${esc(fechaBonita(m.fecha))}</span></li>`).join("")}</ul>`
    : `<p class="club-vacio">${esc(vacio)}</p>`;
  return `<section class="club-seccion"><h3>${esc(titulo)}</h3>${cuerpo}</section>`;
}
function vistaClub(ficha) {
  const terminos = terminosClub(ficha);
  const desde = movimientos.filter((m) => mencionaClub(m.desde, terminos));
  const hacia = movimientos.filter((m) => mencionaClub(m.hacia, terminos));
  const noticias = movimientos.filter((m) =>
    mencionaClub(m.desde, terminos) || mencionaClub(m.hacia, terminos) ||
    mencionaClub((m.articulo && m.articulo.titular) || "", terminos.filter((x) => x !== "como")) ||
    mencionaClub(m.detalle || "", terminos.filter((x) => x !== "como")));
  const dato = (etiqueta, valor) => (valor === null || valor === undefined || valor === "")
    ? "" : `<div><dt>${esc(etiqueta)}</dt><dd>${esc(valor)}</dd></div>`;
  const aforo = typeof ficha.aforo === "number" && isFinite(ficha.aforo)
    ? ficha.aforo.toLocaleString(LOCALES[idioma]) : ficha.aforo;
  const datos = [
    dato(t().clubLiga, ficha.liga),
    dato(t().clubFundacion, ficha.fundacion),
    dato(t().clubEstadio, ficha.estadio),
    dato(t().clubAforo, aforo),
    dato(t().clubCiudad, ficha.ciudad),
    dato(t().clubPais, ficha.pais),
  ].join("");
  const e = ficha.escudo;
  const disco = e
    ? `<span class="escudo-disco escudo-grande"><img class="club-escudo-img" src="${esc(e.escudo)}" alt="${esc(ficha.nombre)}" referrerpolicy="no-referrer"
        data-iniciales="${esc(e.iniciales)}" data-color1="${esc(e.color1)}" data-color2="${esc(e.color2)}"></span>`
    : (() => { const c = datosClub(ficha.nombre);
        return `<span class="escudo-disco escudo-grande"><span class="escudo-fallback" style="background:linear-gradient(135deg,${c.c1} 58%,${c.c2} 58%);color:${c.fg}">${esc(c.ini)}</span></span>`; })();
  const seccion = (titulo, lista) => `<section class="club-seccion"><h3>${esc(titulo)}</h3>${listaMovimientosClub(lista)}</section>`;
  return `${botonVolver()}
  <article class="ficha-club">
    <header class="club-cabecera">
      ${disco}
      <div>
        <h2>${esc(ficha.nombre)}</h2>
        ${ficha.liga ? `<p class="club-liga">${esc(ficha.liga)}</p>` : ""}
        <button type="button" class="boton-mercado" data-ver-mercado data-buscar="${esc(ficha.buscar || ficha.nombre)}" data-liga="${esc(ficha.liga || "")}">${esc(t().verEnMercado)}</button>
      </div>
    </header>
    ${datos ? `<dl class="club-datos">${datos}</dl>` : ""}
    ${ficha.fuente ? `<p class="club-fuente"><a href="${esc(ficha.fuente)}" target="_blank" rel="noopener noreferrer">${esc(t().datosFuente)}</a></p>` : ""}
    ${seccionDirectoClub(ficha)}
    ${seccionEquipaciones(ficha)}
    ${seccionLesionados(ficha)}
    ${seccionClasificacionClub(ficha)}
    ${seccionCalendarioClub(ficha)}
    ${seccionNoticiasClub(ficha, noticias)}
    ${seccionResumenPlantilla(t().altas, hacia, t().sinAltasOficiales)}
    ${seccionResumenPlantilla(t().bajas, desde, t().sinBajasOficiales)}
  </article>`;
}
function pintarVista(subir) {
  const ruta = parseRuta(window.location.hash);
  const detalle = $("vistaDetalle");
  if (ruta.tipo === "portada") {
    document.body.dataset.vista = "portada";
    detalle.hidden = true;
    detalle.innerHTML = "";
    document.title = t().titulo;
    if (subir) {
      if (bajarAlMercado) { bajarAlMercado = false; $("filtros").scrollIntoView({ block: "start" }); }
      else window.scrollTo(0, 0);
    }
    marcarEscudoActivo();
    return;
  }
  document.body.dataset.vista = "detalle";
  detalle.hidden = false;
  if (!datosMercado) {
    // Enlace compartido abierto antes de cargar los datos: se repinta al
    // llegar el JSON (aplicarIdioma llama aquí de nuevo).
    detalle.innerHTML = `<p class="cargando-detalle">${esc(t().cargandoMov)}</p>`;
  } else if (ruta.tipo === "noticia") {
    const m = movimientos.find((x) => idMovimiento(x) === ruta.id);
    detalle.innerHTML = m ? vistaArticulo(m) : vistaNoEncontrada();
    if (m) document.title = `${titularDe(m)} — Mundo Fichaje`;
  } else if (ruta.tipo === "club") {
    const ficha = fichaClub(ruta.slug);
    detalle.innerHTML = ficha ? vistaClub(ficha) : vistaNoEncontrada();
    if (window.MFDirecto) window.MFDirecto.iniciar(detalle);
    if (ficha) document.title = `${ficha.nombre} — Mundo Fichaje`;
  } else {
    detalle.innerHTML = vistaNoEncontrada();
  }
  if (ruta.tipo !== "noticia" && ruta.tipo !== "club") document.title = t().titulo;
  // Botón volver: historial interno si lo hay; si se aterrizó directo en el
  // enlace compartido, a la portada.
  const volver = detalle.querySelector("[data-volver]");
  if (volver) volver.addEventListener("click", () => {
    if (navegacionesInternas > 0) window.history.back();
    else irA("#/");
  });
  const mercado = detalle.querySelector("[data-ver-mercado]");
  if (mercado) mercado.addEventListener("click", () => {
    $("buscador").value = mercado.dataset.buscar || "";
    const liga = mercado.dataset.liga;
    if (liga && [...$("filtroLiga").options].some((o) => o.value === liga)) $("filtroLiga").value = liga;
    pintarEscudos();
    pintar();
    bajarAlMercado = true;
    irA("#/");
  });
  const imgEscudo = detalle.querySelector(".club-escudo-img");
  if (imgEscudo) imgEscudo.addEventListener("error", () => {
    const span = document.createElement("span");
    span.className = "escudo-fallback";
    span.textContent = imgEscudo.dataset.iniciales || "?";
    span.style.background = `linear-gradient(135deg, ${imgEscudo.dataset.color1} 58%, ${imgEscudo.dataset.color2} 58%)`;
    span.style.color = textoSobre(imgEscudo.dataset.color1 || "#333333");
    imgEscudo.replaceWith(span);
  }, { once: true });
  const huecoAd = detalle.querySelector("[data-adsterra-nativo-articulo]");
  if (huecoAd && window.MF_ads && window.MF_ads.pintarNativoArticulo) {
    window.MF_ads.pintarNativoArticulo(huecoAd);
  }
  if (subir) window.scrollTo(0, 0);
  marcarEscudoActivo();
}
function pintarResumenYCinta() {
  if (!datosMercado) return;
  $("cuentaAtras").innerHTML = cuentaAtras(datosMercado.mercado);
  arrancarRelojCuenta();
  // Cinta: titular completo (Jose 2026-12-30), lo más reciente primero.
  const cinta = movimientos.slice().sort((a, b) =>
    String(b.ultima_hora_en || b.fecha).localeCompare(String(a.ultima_hora_en || a.fecha))).slice(0, 10);
  $("cintaTexto").innerHTML = cinta
    .map((m) => `<span><a href="${esc(enlaceNoticia(m))}" data-mf-popunder><b>${esc(t().estados[m.estado] || m.estado)}</b> · ${esc(titularDe(m))}</a></span>`).join("");
  const act = new Date(datosMercado.actualizado);
  $("actualizado").textContent = t().actualizado +
    act.toLocaleString(LOCALES[idioma], { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) +
    " · " + (idioma === "es" && datosMercado.mercado.nota ? datosMercado.mercado.nota : t().notaMercado);
}
function aplicarIdioma() {
  document.documentElement.lang = idioma;
  document.title = t().titulo;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", t().descripcion);
  const ogT = document.querySelector('meta[property="og:title"]');
  if (ogT) ogT.setAttribute("content", t().titulo);
  const ogD = document.querySelector('meta[property="og:description"]');
  if (ogD) ogD.setAttribute("content", t().descripcion);
  $("lema").textContent = t().lema;
  $("cintaEtiqueta").textContent = t().ultimaHora;
  $("cinta").setAttribute("aria-label", t().ultimaHora);
  if (!datosMercado) {
    $("cuentaAtras").textContent = t().cargandoMercado;
    $("cintaTexto").textContent = t().cargandoMov;
  }
  document.querySelectorAll(".slot-etiqueta").forEach((el) => { el.textContent = t().publicidad; });
  document.querySelectorAll(".slot-publicidad").forEach((el) => el.setAttribute("aria-label", t().publicidadAria));
  $("avisoTitulo").textContent = t().avisoTitulo;
  $("avisoTexto").innerHTML = t().avisoTexto;
  $("pie1").innerHTML = t().pie1;
  $("pieNota1").textContent = t().pieNota1;
  $("pieNota2").textContent = t().pieNota2;
  $("enlacePrivacidad").textContent = t().privacidad;
  $("enlaceCookies").textContent = t().cookies;
  $("botonCookies").textContent = t().configurarCookies;
  $("sinResultados").textContent = t().sinResultados;
  if (!$("error").hidden) $("error").textContent = t().error;
  $("selectorIdioma").value = idioma;
  $("selectorIdioma").setAttribute("aria-label", t().idiomaAria);
  etiquetarFiltros();
  pintarResumenYCinta();
  pintarEscudos();
  pintar();
  pintarVista(false); // el cambio de idioma repinta también artículo/ficha
  window.dispatchEvent(new CustomEvent("mf-idioma", { detail: idioma }));
}
async function cargar() {
  try {
    const r = await fetch("data/movimientos.json?v=" + Date.now());
    if (!r.ok) throw new Error("HTTP " + r.status);
    datosMercado = await r.json();
    // Equipaciones/lesionados y clasificaciones: si fallan, la web sigue
    // sin esas secciones en vez de quedarse en blanco.
    const cargarExtra = async (ruta) => {
      try {
        const rx = await fetch(ruta + "?v=" + Date.now());
        return rx.ok ? await rx.json() : null;
      } catch (e) { return null; }
    };
    [datosEquipos, datosClasificaciones, datosCalendarios, datosHistorial] = await Promise.all([
      cargarExtra("data/equipos.json"), cargarExtra("data/clasificaciones.json"),
      cargarExtra("data/calendarios.json"), cargarExtra("data/historial-equipos.json")]);
    movimientos = (datosMercado.movimientos || []).slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
    rellenarFiltro("filtroEstado", movimientos.map((m) => m.estado));
    rellenarFiltro("filtroLiga", movimientos.map((m) => m.liga));
    rellenarFiltro("filtroTipo", movimientos.map((m) => m.tipo));
    // Las fichas estáticas enlazan «Ver en el mercado» a /?buscar=<club>.
    const buscar = new URLSearchParams(window.location.search).get("buscar");
    if (buscar) $("buscador").value = buscar;
    aplicarIdioma();
  } catch (e) {
    $("error").hidden = false;
    $("error").textContent = t().error;
    $("cuentaAtras").textContent = t().mercadoNombre;
    if (parseRuta(window.location.hash).tipo !== "portada") {
      $("vistaDetalle").innerHTML = `${botonVolver()}<p class="error">${esc(t().error)}</p>`;
      const volver = $("vistaDetalle").querySelector("[data-volver]");
      if (volver) volver.addEventListener("click", () => irA("#/"));
    }
  }
}
$("buscador").addEventListener("input", () => { pintar(); marcarEscudoActivo(); });
$("filtroEstado").addEventListener("input", pintar);
$("filtroTipo").addEventListener("input", pintar);
$("filtroLiga").addEventListener("input", () => { pintarEscudos(); pintar(); });
$("volverLigas").addEventListener("click", () => {
  $("filtroLiga").value = "";
  $("buscador").value = "";
  pintarEscudos();
  pintar();
  if (parseRuta(window.location.hash).tipo !== "portada") irA("#/");
});
$("selectorIdioma").addEventListener("change", (e) => {
  idioma = IDIOMAS.includes(e.target.value) ? e.target.value : "es";
  try { window.localStorage.setItem("mf-idioma", idioma); } catch (err) { /* sin almacenamiento */ }
  aplicarIdioma();
});
window.addEventListener("hashchange", () => {
  navegacionesInternas += 1;
  pintarVista(true);
});
// Popunder (preparado en consentimiento.js): primer clic en imagen/titular
// de tarjeta. No bloquea la navegación; sin código pegado no hace nada.
document.addEventListener("click", (e) => {
  const botonCopiar = e.target.closest && e.target.closest("[data-copiar-spa]");
  if (botonCopiar) {
    const urlCopiar = botonCopiar.getAttribute("data-copiar-spa");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(urlCopiar).catch(() => {});
    }
    const antes = botonCopiar.textContent;
    botonCopiar.textContent = "✓";
    window.setTimeout(() => { botonCopiar.textContent = antes; }, 2000);
  }
  if (e.target.closest && e.target.closest("[data-mf-popunder]") && window.MF_popunderAlClic) {
    window.MF_popunderAlClic();
  }
});
aplicarIdioma();
cargar();
