/* Mundo Fichaje — marcador en directo, alineaciones y retransmisión en
   texto en la ficha de cada equipo (Jose, 2026-12-30).

   Cómo funciona sin publicar snapshots cada pocos minutos (cada publicación
   pide una tarjeta de aprobación a Jose): el navegador del visitante
   consulta directamente los endpoints públicos de ESPN
   (site.api.espn.com, sin clave y con CORS abierto
   «Access-Control-Allow-Origin: *», comprobado el 2026-12-30 en las cinco
   ligas). Solo se consulta cuando hay partido en ventana: desde 90 minutos
   antes del saque inicial hasta unas horas después del final, según el
   próximo/último partido incrustado en la ficha desde
   data/calendarios.json. Fuera de esa ventana no se hace ninguna petición
   y se ve el próximo partido en estático.

   Cadencia: marcador y acontecimientos cada 60 segundos durante el
   partido; alineaciones cada 5 minutos antes del inicio (suelen salir
   ~1 hora antes) y con cada refresco durante el partido. Con la pestaña
   oculta se pausa. La retransmisión se genera con frases nuestras desde
   los eventos estructurados de la fuente (keyEvents: gol, penalti,
   amarilla, roja, cambio, parada por lesión, inicio/descanso/final);
   nunca se reproduce el comentario textual de ESPN. Las faltas
   ordinarias y el VAR no vienen en esos eventos: no se inventan.
   Atribución visible: «Datos en directo: ESPN» enlazado. */
(function () {
  "use strict";
  var BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer";
  var VENTANA_ANTES = 90 * 60 * 1000;      // alineaciones desde -90 min
  var VENTANA_DESPUES = 5 * 60 * 60 * 1000; // final y retransmisión visibles

  var T = {
    es: { enDirecto: "EN DIRECTO", final: "FINAL", descanso: "DESCANSO",
      proximo: "Próximo partido", alineaciones: "Alineaciones",
      once: "Once inicial", suplentes: "Suplentes", formacion: "Formación",
      sinAlineaciones: "Las alineaciones aparecerán aquí cuando se publiquen, normalmente una hora antes del partido.",
      retransmision: "Retransmisión minuto a minuto",
      sinEventos: "Cuando ruede el balón, aquí irá la retransmisión: goles, tarjetas, penaltis, cambios y lesiones, minuto a minuto.",
      datos: "Datos en directo: ESPN", actualiza: "Se actualiza cada minuto",
      gol: "Gol", lesion: "Lesión", entra: "Entra", sale: "Sale",
      amarilla: "Amarilla", roja: "Roja",
      f: {
        saque: "¡Arranca el partido! {local} y {visitante} ya juegan. Esto promete.",
        gol: "¡GOOOL del {equipo}! {jugador} marca y pone el {marcador}.",
        golAsist: "¡GOOOL del {equipo}! {jugador} marca, con asistencia de {asistente}. {marcador}.",
        golCabeza: "¡GOOOL del {equipo}! {jugador} cabecea a la red. {marcador}.",
        golFalta: "¡GOOOL del {equipo}! {jugador} la clava de falta directa. {marcador}.",
        golVolea: "¡GOOOL del {equipo}! {jugador} engancha la volea y la manda dentro. {marcador}.",
        golPenalti: "¡GOOOL de penalti del {equipo}! {jugador} no perdona desde los once metros. {marcador}.",
        golPropia: "¡Gol en propia puerta! {jugador} ({equipo}) se la mete en su portería. {marcador}.",
        penaltiParado: "¡Penalti parado! {jugador} ({equipo}) se topa con el portero.",
        penaltiFallado: "¡Penalti fallado! {jugador} ({equipo}) lo manda fuera.",
        amarilla: "Tarjeta amarilla para {jugador} ({equipo}). A jugar con cuidado.",
        amarillaFalta: "Amarilla para {jugador} ({equipo}) por una falta fea. El árbitro no se lo piensa.",
        roja: "¡TARJETA ROJA! {jugador} ({equipo}) se va a la calle. Su equipo se queda con uno menos.",
        rojaSegunda: "¡Segunda amarilla y a la calle! {jugador} ({equipo}) deja a los suyos con diez.",
        cambio: "Cambio en el {equipo}: entra {entra} y sale {sale}.",
        cambioLesion: "Cambio obligado en el {equipo}: {sale} se marcha lesionado y entra {entra}.",
        paradaLesion: "Partido detenido: atienden a un jugador del {equipo} sobre el césped.",
        parada: "Partido detenido unos instantes.",
        reanuda: "Se reanuda el juego. A seguir.",
        descanso: "Descanso. {marcador} al llegar al vestuario.",
        segundaParte: "Arranca la segunda parte. {marcador}.",
        final: "¡Final del partido! {marcador}.",
        falta: "Falta de {jugador} ({equipo}).", mano: "Mano de {jugador} ({equipo}).", tiroPuerta: "¡Ocasión! {jugador} ({equipo}) prueba a puerta y obliga a intervenir al portero.", tiroFuera: "{jugador} ({equipo}) lo intenta y se le va fuera.", tiroBloqueado: "{jugador} ({equipo}) dispara y la defensa lo bloquea.", corner: "Córner para el {equipo}."
      } },
    en: { enDirecto: "LIVE", final: "FULL TIME", descanso: "HALF TIME",
      proximo: "Next match", alineaciones: "Line-ups",
      once: "Starting XI", suplentes: "Substitutes", formacion: "Formation",
      sinAlineaciones: "Line-ups will appear here when published, usually an hour before kick-off.",
      retransmision: "Minute-by-minute commentary",
      sinEventos: "Once the ball rolls, the commentary will run here: goals, cards, penalties, substitutions and injuries, minute by minute.",
      datos: "Live data: ESPN", actualiza: "Updates every minute",
      gol: "Goal", lesion: "Injury", entra: "On", sale: "Off",
      amarilla: "Yellow card", roja: "Red card",
      f: {
        saque: "We're under way! {local} and {visitante} are playing.",
        gol: "GOAL for {equipo}! {jugador} scores. {marcador}.",
        golAsist: "GOAL for {equipo}! {jugador} scores, assisted by {asistente}. {marcador}.",
        golCabeza: "GOAL for {equipo}! {jugador} heads it in. {marcador}.",
        golFalta: "GOAL for {equipo}! {jugador} curls in the free-kick. {marcador}.",
        golVolea: "GOAL for {equipo}! {jugador} volleys it home. {marcador}.",
        golPenalti: "Penalty GOAL for {equipo}! {jugador} makes no mistake from the spot. {marcador}.",
        golPropia: "Own goal! {jugador} ({equipo}) puts it into his own net. {marcador}.",
        penaltiParado: "Penalty saved! {jugador} ({equipo}) is denied by the keeper.",
        penaltiFallado: "Penalty missed! {jugador} ({equipo}) puts it wide.",
        amarilla: "Yellow card for {jugador} ({equipo}).",
        amarillaFalta: "Yellow card for {jugador} ({equipo}) for a bad foul.",
        roja: "RED CARD! {jugador} ({equipo}) is sent off.",
        rojaSegunda: "Second yellow and off! {jugador} ({equipo}) leaves his team with ten men.",
        cambio: "Substitution for {equipo}: {entra} comes on for {sale}.",
        cambioLesion: "Forced change for {equipo}: {sale} goes off injured, {entra} comes on.",
        paradaLesion: "Play stopped: a {equipo} player is receiving treatment.",
        parada: "Play is stopped for a moment.",
        reanuda: "Play resumes.",
        descanso: "Half time. {marcador}.",
        segundaParte: "The second half is under way. {marcador}.",
        final: "Full time! {marcador}.",
        falta: "Foul by {jugador} ({equipo}).", mano: "Handball by {jugador} ({equipo}).", tiroPuerta: "Chance! {jugador} ({equipo}) tests the keeper.", tiroFuera: "{jugador} ({equipo}) tries his luck and puts it wide.", tiroBloqueado: "{jugador} ({equipo}) shoots and the defence blocks it.", corner: "Corner for {equipo}."
      } },
    fr: { enDirecto: "EN DIRECT", final: "TERMINÉ", descanso: "MI-TEMPS",
      proximo: "Prochain match", alineaciones: "Compositions",
      once: "Onze de départ", suplentes: "Remplaçants", formacion: "Formation",
      sinAlineaciones: "Les compositions apparaîtront ici dès leur publication, en général une heure avant le match.",
      retransmision: "Commentaire minute par minute",
      sinEventos: "Dès le coup d'envoi, le commentaire défilera ici : buts, cartons, penalties, changements et blessures, minute par minute.",
      datos: "Données en direct : ESPN", actualiza: "Actualisé chaque minute",
      gol: "But", lesion: "Blessure", entra: "Entrée", sale: "Sortie",
      amarilla: "Carton jaune", roja: "Carton rouge",
      f: {
        saque: "C'est parti ! {local} et {visitante} sont lancés.",
        gol: "BUUUT pour {equipo} ! {jugador} marque. {marcador}.",
        golAsist: "BUUUT pour {equipo} ! {jugador} marque, passe de {asistente}. {marcador}.",
        golCabeza: "BUUUT pour {equipo} ! {jugador} marque de la tête. {marcador}.",
        golFalta: "BUUUT pour {equipo} ! {jugador} transforme le coup franc direct. {marcador}.",
        golVolea: "BUUUT pour {equipo} ! {jugador} reprend de volée. {marcador}.",
        golPenalti: "BUUUT sur penalty pour {equipo} ! {jugador} ne tremble pas. {marcador}.",
        golPropia: "But contre son camp ! {jugador} ({equipo}) trompe son propre gardien. {marcador}.",
        penaltiParado: "Penalty arrêté ! {jugador} ({equipo}) bute sur le gardien.",
        penaltiFallado: "Penalty manqué ! {jugador} ({equipo}) tire à côté.",
        amarilla: "Carton jaune pour {jugador} ({equipo}).",
        amarillaFalta: "Carton jaune pour {jugador} ({equipo}) pour une grosse faute.",
        roja: "CARTON ROUGE ! {jugador} ({equipo}) est expulsé.",
        rojaSegunda: "Deuxième jaune, expulsion ! {jugador} ({equipo}) laisse son équipe à dix.",
        cambio: "Changement pour {equipo} : {entra} remplace {sale}.",
        cambioLesion: "Changement forcé pour {equipo} : {sale} sort blessé, {entra} entre.",
        paradaLesion: "Jeu arrêté : un joueur de {equipo} est soigné sur la pelouse.",
        parada: "Le jeu est arrêté un instant.",
        reanuda: "Le jeu reprend.",
        descanso: "Mi-temps. {marcador}.",
        segundaParte: "La seconde période commence. {marcador}.",
        final: "Fin du match ! {marcador}.",
        falta: "Faute de {jugador} ({equipo}).", mano: "Main de {jugador} ({equipo}).", tiroPuerta: "Occasion ! {jugador} ({equipo}) oblige le gardien à s'employer.", tiroFuera: "{jugador} ({equipo}) tente sa chance, à côté.", tiroBloqueado: "{jugador} ({equipo}) frappe, la défense contre.", corner: "Corner pour {equipo}."
      } },
    de: { enDirecto: "LIVE", final: "ABPFIFF", descanso: "HALBZEIT",
      proximo: "Nächstes Spiel", alineaciones: "Aufstellungen",
      once: "Startelf", suplentes: "Ersatzspieler", formacion: "Formation",
      sinAlineaciones: "Die Aufstellungen erscheinen hier, sobald sie veröffentlicht sind, meist eine Stunde vor Anpfiff.",
      retransmision: "Live-Ticker Minute für Minute",
      sinEventos: "Sobald der Ball rollt, läuft hier der Ticker: Tore, Karten, Elfmeter, Wechsel und Verletzungen, Minute für Minute.",
      datos: "Live-Daten: ESPN", actualiza: "Aktualisierung jede Minute",
      gol: "Tor", lesion: "Verletzung", entra: "Einwechslung", sale: "Auswechslung",
      amarilla: "Gelbe Karte", roja: "Rote Karte",
      f: {
        saque: "Anpfiff! {local} gegen {visitante} läuft.",
        gol: "TOOOR für {equipo}! {jugador} trifft. {marcador}.",
        golAsist: "TOOOR für {equipo}! {jugador} trifft nach Vorlage von {asistente}. {marcador}.",
        golCabeza: "TOOOR für {equipo}! {jugador} köpft ein. {marcador}.",
        golFalta: "TOOOR für {equipo}! {jugador} verwandelt den Freistoß direkt. {marcador}.",
        golVolea: "TOOOR für {equipo}! {jugador} trifft per Volley. {marcador}.",
        golPenalti: "Elfmeter-TOOOR für {equipo}! {jugador} bleibt eiskalt. {marcador}.",
        golPropia: "Eigentor! {jugador} ({equipo}) trifft ins eigene Netz. {marcador}.",
        penaltiParado: "Elfmeter gehalten! {jugador} ({equipo}) scheitert am Torwart.",
        penaltiFallado: "Elfmeter verschossen! {jugador} ({equipo}) schießt vorbei.",
        amarilla: "Gelbe Karte für {jugador} ({equipo}).",
        amarillaFalta: "Gelbe Karte für {jugador} ({equipo}) nach einem üblen Foul.",
        roja: "ROTE KARTE! {jugador} ({equipo}) muss runter.",
        rojaSegunda: "Gelb-Rot! {jugador} ({equipo}) lässt sein Team zu zehnt zurück.",
        cambio: "Wechsel bei {equipo}: {entra} kommt für {sale}.",
        cambioLesion: "Verletzungsbedingter Wechsel bei {equipo}: {sale} muss raus, {entra} kommt.",
        paradaLesion: "Spiel unterbrochen: Ein Spieler von {equipo} wird behandelt.",
        parada: "Das Spiel ist kurz unterbrochen.",
        reanuda: "Es geht weiter.",
        descanso: "Halbzeit. {marcador}.",
        segundaParte: "Die zweite Halbzeit läuft. {marcador}.",
        final: "Abpfiff! {marcador}.",
        falta: "Foul von {jugador} ({equipo}).", mano: "Handspiel von {jugador} ({equipo}).", tiroPuerta: "Chance! {jugador} ({equipo}) prüft den Torwart.", tiroFuera: "{jugador} ({equipo}) versucht es, vorbei.", tiroBloqueado: "{jugador} ({equipo}) schießt, die Abwehr blockt.", corner: "Ecke für {equipo}."
      } },
    ca: { enDirecto: "EN DIRECTE", final: "FINAL", descanso: "DESCANS",
      proximo: "Proper partit", alineaciones: "Alineacions",
      once: "Onze inicial", suplentes: "Suplents", formacion: "Formació",
      sinAlineaciones: "Les alineacions apareixeran aquí quan es publiquin, normalment una hora abans del partit.",
      retransmision: "Retransmissió minut a minut",
      sinEventos: "Quan rodi la pilota, aquí anirà la retransmissió: gols, targetes, penals, canvis i lesions, minut a minut.",
      datos: "Dades en directe: ESPN", actualiza: "S'actualitza cada minut",
      gol: "Gol", lesion: "Lesió", entra: "Entra", sale: "Surt",
      amarilla: "Targeta groga", roja: "Targeta vermella",
      f: {
        saque: "Comença el partit! {local} i {visitante} ja juguen.",
        gol: "GOOOL del {equipo}! {jugador} marca i posa el {marcador}.",
        golAsist: "GOOOL del {equipo}! {jugador} marca, amb assistència de {asistente}. {marcador}.",
        golCabeza: "GOOOL del {equipo}! {jugador} remata de cap a la xarxa. {marcador}.",
        golFalta: "GOOOL del {equipo}! {jugador} la clava de falta directa. {marcador}.",
        golVolea: "GOOOL del {equipo}! {jugador} enganxa la volea i la mana dins. {marcador}.",
        golPenalti: "GOOOL de penal del {equipo}! {jugador} no perdona des dels onze metres. {marcador}.",
        golPropia: "Gol en pròpia porta! {jugador} ({equipo}) se la fica a la seva porteria. {marcador}.",
        penaltiParado: "Penal aturat! {jugador} ({equipo}) es topa amb el porter.",
        penaltiFallado: "Penal fallat! {jugador} ({equipo}) el mana fora.",
        amarilla: "Targeta groga per a {jugador} ({equipo}).",
        amarillaFalta: "Groga per a {jugador} ({equipo}) per una falta lletja.",
        roja: "TARGETA VERMELLA! {jugador} ({equipo}) se'n va al carrer.",
        rojaSegunda: "Segona groga i al carrer! {jugador} ({equipo}) deixa els seus amb deu.",
        cambio: "Canvi al {equipo}: entra {entra} i surt {sale}.",
        cambioLesion: "Canvi obligat al {equipo}: {sale} marxa lesionat i entra {entra}.",
        paradaLesion: "Partit aturat: atenen un jugador del {equipo} sobre la gespa.",
        parada: "Partit aturat uns instants.",
        reanuda: "Es reprèn el joc.",
        descanso: "Descans. {marcador} en arribar al vestidor.",
        segundaParte: "Arrenca la segona part. {marcador}.",
        final: "Final del partit! {marcador}.",
        falta: "Falta de {jugador} ({equipo}).", mano: "Mà de {jugador} ({equipo}).", tiroPuerta: "Ocasió! {jugador} ({equipo}) prova a porta i obliga el porter.", tiroFuera: "{jugador} ({equipo}) ho intenta i se li va fora.", tiroBloqueado: "{jugador} ({equipo}) dispara i la defensa ho bloqueja.", corner: "Córner per al {equipo}."
      } },
    it: { enDirecto: "IN DIRETTA", final: "FINALE", descanso: "INTERVALLO",
      proximo: "Prossima partita", alineaciones: "Formazioni",
      once: "Undici iniziale", suplentes: "Panchina", formacion: "Modulo",
      sinAlineaciones: "Le formazioni appariranno qui appena pubblicate, di solito un'ora prima della partita.",
      retransmision: "Diretta minuto per minuto",
      sinEventos: "Quando il pallone rotolerà, qui scorrerà la diretta: gol, cartellini, rigori, cambi e infortuni, minuto per minuto.",
      datos: "Dati in diretta: ESPN", actualiza: "Aggiornamento ogni minuto",
      gol: "Gol", lesion: "Infortunio", entra: "Entra", sale: "Esce",
      amarilla: "Cartellino giallo", roja: "Cartellino rosso",
      f: {
        saque: "Si parte! {local} e {visitante} sono in campo.",
        gol: "GOOOL del {equipo}! {jugador} segna. {marcador}.",
        golAsist: "GOOOL del {equipo}! {jugador} segna su assist di {asistente}. {marcador}.",
        golCabeza: "GOOOL del {equipo}! {jugador} insacca di testa. {marcador}.",
        golFalta: "GOOOL del {equipo}! {jugador} la mette su punizione diretta. {marcador}.",
        golVolea: "GOOOL del {equipo}! {jugador} colpisce al volo e segna. {marcador}.",
        golPenalti: "GOOOL su rigore del {equipo}! {jugador} non sbaglia dagli undici metri. {marcador}.",
        golPropia: "Autogol! {jugador} ({equipo}) la mette nella propria porta. {marcador}.",
        penaltiParado: "Rigore parato! {jugador} ({equipo}) si fa ipnotizzare dal portiere.",
        penaltiFallado: "Rigore sbagliato! {jugador} ({equipo}) la manda fuori.",
        amarilla: "Cartellino giallo per {jugador} ({equipo}).",
        amarillaFalta: "Giallo per {jugador} ({equipo}) per un brutto fallo.",
        roja: "CARTELLINO ROSSO! {jugador} ({equipo}) viene espulso.",
        rojaSegunda: "Secondo giallo ed espulsione! {jugador} ({equipo}) lascia i suoi in dieci.",
        cambio: "Cambio nel {equipo}: entra {entra}, esce {sale}.",
        cambioLesion: "Cambio forzato nel {equipo}: {sale} esce infortunato, entra {entra}.",
        paradaLesion: "Gioco fermo: un giocatore del {equipo} viene soccorso in campo.",
        parada: "Gioco fermo per qualche istante.",
        reanuda: "Si riprende a giocare.",
        descanso: "Intervallo. {marcador}.",
        segundaParte: "Inizia il secondo tempo. {marcador}.",
        final: "Fischio finale! {marcador}.",
        falta: "Fallo di {jugador} ({equipo}).", mano: "Mano di {jugador} ({equipo}).", tiroPuerta: "Occasione! {jugador} ({equipo}) impegna il portiere.", tiroFuera: "{jugador} ({equipo}) ci prova e manda fuori.", tiroBloqueado: "{jugador} ({equipo}) tira, la difesa mura.", corner: "Calcio d'angolo per il {equipo}."
      } },
    zh: { enDirecto: "直播中", final: "全场结束", descanso: "中场休息",
      proximo: "下一场比赛", alineaciones: "首发阵容",
      once: "首发十一人", suplentes: "替补", formacion: "阵型",
      sinAlineaciones: "阵容公布后会出现在这里，通常在开球前一小时。",
      retransmision: "逐分钟文字直播",
      sinEventos: "比赛开始后，这里将逐分钟直播：进球、红黄牌、点球、换人和伤病。",
      datos: "实时数据：ESPN", actualiza: "每分钟更新",
      gol: "进球", lesion: "受伤", entra: "替补登场", sale: "被换下",
      amarilla: "黄牌", roja: "红牌",
      f: {
        saque: "比赛开始！{local} 对阵 {visitante}。",
        gol: "{equipo}进球了！{jugador}破门，比分{marcador}。",
        golAsist: "{equipo}进球了！{jugador}接{asistente}助攻破门，比分{marcador}。",
        golCabeza: "{equipo}进球了！{jugador}头球破门，比分{marcador}。",
        golFalta: "{equipo}进球了！{jugador}任意球直接破门，比分{marcador}。",
        golVolea: "{equipo}进球了！{jugador}凌空抽射破门，比分{marcador}。",
        golPenalti: "{equipo}点球进球！{jugador}主罚命中，比分{marcador}。",
        golPropia: "乌龙球！{jugador}（{equipo}）自摆乌龙，比分{marcador}。",
        penaltiParado: "点球被扑出！{jugador}（{equipo}）的主罚被门将化解。",
        penaltiFallado: "点球罚丢！{jugador}（{equipo}）将球打偏。",
        amarilla: "{jugador}（{equipo}）吃到黄牌。",
        amarillaFalta: "{jugador}（{equipo}）因恶劣犯规吃到黄牌。",
        roja: "红牌！{jugador}（{equipo}）被罚下场。",
        rojaSegunda: "两黄变一红！{jugador}（{equipo}）被罚下，球队少一人作战。",
        cambio: "{equipo}换人：{entra}登场，换下{sale}。",
        cambioLesion: "{equipo}被迫换人：{sale}受伤下场，{entra}登场。",
        paradaLesion: "比赛暂停：{equipo}一名球员在场上接受治疗。",
        parada: "比赛暂时中断。",
        reanuda: "比赛恢复进行。",
        descanso: "中场休息，比分{marcador}。",
        segundaParte: "下半场开始，比分{marcador}。",
        final: "全场结束！比分{marcador}。",
        falta: "{jugador}（{equipo}）犯规。", mano: "{jugador}（{equipo}）手球。", tiroPuerta: "机会！{jugador}（{equipo}）射门考验门将。", tiroFuera: "{jugador}（{equipo}）尝试射门，偏出。", tiroBloqueado: "{jugador}（{equipo}）射门被防守封堵。", corner: "{equipo}获得角球。"
      } }
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Escudo real del equipo (URL en data-* desde escudos.js); si no carga,
     se retira y queda el nombre. */
  function imgEscudo(url, nombre, clase) {
    if (!url) return "";
    return '<img class="' + (clase || "escudo-mini-img") + '" src="' + esc(url) +
      '" alt="' + esc(nombre) + '" loading="lazy" referrerpolicy="no-referrer" ' +
      'onerror="this.remove()">';
  }
  function rellenar(plantilla, valores) {
    return plantilla.replace(/\{(\w+)\}/g, function (_m, clave) {
      return valores[clave] != null ? valores[clave] : "";
    });
  }

  /* Contexto de un partido: nombres nuestros de local/visitante e ids ESPN. */
  function contexto(resumen, nombres) {
    var comp = (((resumen.header || {}).competitions) || [])[0] || {};
    var ctx = { local: nombres.local, visitante: nombres.visitante,
                escudoLocal: nombres.escudoLocal || "",
                escudoVisitante: nombres.escudoVisitante || "",
                idLocal: null, idVisitante: null, golesLocal: 0, golesVisitante: 0 };
    (comp.competitors || []).forEach(function (c) {
      if (c.homeAway === "home") ctx.idLocal = String(c.team.id);
      if (c.homeAway === "away") ctx.idVisitante = String(c.team.id);
    });
    return ctx;
  }
  function nombreEquipo(ctx, idEquipo) {
    if (String(idEquipo) === ctx.idLocal) return ctx.local;
    if (String(idEquipo) === ctx.idVisitante) return ctx.visitante;
    return "";
  }
  function marcador(ctx) {
    return ctx.local + " " + ctx.golesLocal + "-" + ctx.golesVisitante + " " + ctx.visitante;
  }

  /* Una frase nuestra por acontecimiento estructurado. Devuelve null para
     eventos que no contamos (p. ej. fin de una parada sin lesión previa ya
     se cuenta como reanudación; el resto se ignora sin inventar). */
  function fraseEvento(e, ctx, idioma) {
    var t = T[idioma] || T.es;
    var tipo = (e.type && e.type.text) || "";
    var texto = e.text || "";
    var participantes = (e.participants || []).map(function (p) {
      return p.athlete && p.athlete.displayName;
    }).filter(Boolean);
    var equipo = nombreEquipo(ctx, e.team && e.team.id);
    var v = { local: ctx.local, visitante: ctx.visitante, equipo: equipo,
              jugador: participantes[0] || "", asistente: participantes[1] || "",
              entra: participantes[0] || "", sale: participantes[1] || "",
              marcador: marcador(ctx) };
    if (e.scoringPlay) {  // el marcador de la frase ya incluye este gol
      if (String(e.team && e.team.id) === ctx.idLocal) ctx.golesLocal += 1;
      else if (String(e.team && e.team.id) === ctx.idVisitante) ctx.golesVisitante += 1;
      v.marcador = marcador(ctx);
    }
    var clave = null;
    if (tipo === "Kickoff") clave = "saque";
    else if (tipo === "Goal") clave = participantes[1] ? "golAsist" : "gol";
    else if (tipo === "Goal - Header") clave = "golCabeza";
    else if (tipo === "Goal - Free-kick") clave = "golFalta";
    else if (tipo === "Goal - Volley") clave = "golVolea";
    else if (tipo === "Penalty - Scored") clave = "golPenalti";
    else if (tipo === "Own Goal") clave = "golPropia";
    else if (tipo === "Penalty - Saved") clave = "penaltiParado";
    else if (tipo === "Penalty - Missed") clave = "penaltiFallado";
    else if (tipo === "Yellow Card") clave = /bad foul/i.test(texto) ? "amarillaFalta" : "amarilla";
    else if (tipo === "Red Card") clave = /second yellow/i.test(texto) ? "rojaSegunda" : "roja";
    else if (tipo === "Substitution") clave = /because of an injury/i.test(texto) ? "cambioLesion" : "cambio";
    else if (tipo === "Start Delay") clave = /injur/i.test(texto) && equipo ? "paradaLesion" : "parada";
    else if (tipo === "End Delay") clave = "reanuda";
    else if (tipo === "Halftime") clave = "descanso";
    else if (tipo === "Start 2nd Half") clave = "segundaParte";
    else if (tipo === "End Regular Time") clave = "final";
    if (!clave) return null;
    return rellenar(t.f[clave], v);
  }

  /* Anotaciones por jugador (id ESPN) para las alineaciones:
     gol con minuto, amarilla, roja, lesión y entrada/salida en cambios. */
  function anotaciones(eventos, idioma) {
    var t = T[idioma] || T.es;
    var porJugador = {};
    function anade(id, clase, titulo, textoChip) {
      if (!id) return;
      (porJugador[id] = porJugador[id] || []).push(
        '<span class="chip-jugador ' + clase + '" title="' + esc(titulo) + '">' +
        esc(textoChip) + "</span>");
    }
    (eventos || []).forEach(function (e) {
      var tipo = (e.type && e.type.text) || "";
      var minuto = (e.clock && e.clock.displayValue) || "";
      var p = (e.participants || []).map(function (x) { return x.athlete || {}; });
      if (e.scoringPlay && tipo !== "Own Goal") {
        anade(p[0] && p[0].id, "chip-gol", t.gol + " " + minuto, "⚽ " + minuto);
      } else if (tipo === "Own Goal") {
        anade(p[0] && p[0].id, "chip-gol-propia", t.gol + " " + minuto, "⚽ " + minuto);
      } else if (tipo === "Yellow Card") {
        anade(p[0] && p[0].id, "chip-amarilla", t.amarilla + " " + minuto, minuto);
      } else if (tipo === "Red Card") {
        anade(p[0] && p[0].id, "chip-roja", t.roja + " " + minuto, minuto);
      } else if (tipo === "Substitution") {
        anade(p[0] && p[0].id, "chip-entra", t.entra + " " + minuto, "↑ " + minuto);
        var lesion = /because of an injury/i.test(e.text || "");
        anade(p[1] && p[1].id, lesion ? "chip-lesion" : "chip-sale",
              (lesion ? t.lesion : t.sale) + " " + minuto,
              (lesion ? "✚ " : "↓ ") + minuto);
      }
    });
    return porJugador;
  }

  function listaJugadores(jugadores, chips) {
    return '<ul class="alineacion-lista">' + jugadores.map(function (j) {
      var id = j.athlete && j.athlete.id;
      var pos = (j.position && j.position.abbreviation) || "";
      return "<li>" +
        (j.jersey ? '<span class="dorsal">' + esc(j.jersey) + "</span>" : "") +
        '<span class="jugador-nombre">' + esc(j.athlete.displayName) + "</span>" +
        (pos ? '<span class="jugador-pos">' + esc(pos) + "</span>" : "") +
        ((chips[id] || []).join("")) + "</li>";
    }).join("") + "</ul>";
  }

  function htmlAlineaciones(resumen, ctx, idioma) {
    var t = T[idioma] || T.es;
    var chips = anotaciones(resumen.keyEvents, idioma);
    var bloques = (resumen.rosters || []).map(function (r) {
      var jugadores = r.roster || [];
      if (!jugadores.length) return "";
      var nombre = nombreEquipo(ctx, r.team && r.team.id) ||
        (r.team && r.team.displayName) || "";
      var titulares = jugadores.filter(function (j) { return j.starter; });
      var suplentes = jugadores.filter(function (j) { return !j.starter; });
      var urlEscudo = String(r.team && r.team.id) === ctx.idLocal ? ctx.escudoLocal
        : String(r.team && r.team.id) === ctx.idVisitante ? ctx.escudoVisitante : "";
      return '<div class="alineacion-equipo"><h4>' + imgEscudo(urlEscudo, nombre) + esc(nombre) +
        (r.formation ? ' <span class="formacion">' + esc(t.formacion) + " " +
          esc(r.formation) + "</span>" : "") + "</h4>" +
        "<h5>" + esc(t.once) + "</h5>" + listaJugadores(titulares, chips) +
        (suplentes.length
          ? "<h5>" + esc(t.suplentes) + "</h5>" + listaJugadores(suplentes, chips)
          : "") + "</div>";
    }).join("");
    if (!bloques) return '<p class="club-vacio">' + esc(t.sinAlineaciones) + "</p>";
    return '<div class="alineaciones-rejilla">' + bloques + "</div>";
  }

  function htmlRetransmision(resumen, ctx, idioma) {
    var t = T[idioma] || T.es;
    var ctx2 = { local: ctx.local, visitante: ctx.visitante,
                 escudoLocal: ctx.escudoLocal, escudoVisitante: ctx.escudoVisitante,
                 idLocal: ctx.idLocal, idVisitante: ctx.idVisitante,
                 golesLocal: 0, golesVisitante: 0 };
    var lineas = [];
    var anterior = "";
    /* Jugadas estructuradas extra (commentary.play, nunca su texto):
       faltas, manos, tiros y córners con frases nuestras (Jose
       2026-12-30: faltas y mejores jugadas). El equipo viene por nombre
       ESPN y se mapea al nuestro por los competidores de la cabecera. */
    var nombrePorEspn = {};
    (((resumen.header || {}).competitions || [])[0] || {}).competitors
      .forEach(function (c) {
        nombrePorEspn[c.team.displayName] =
          c.homeAway === "home" ? ctx.local : ctx.visitante;
      });
    var extras = [];
    (resumen.commentary || []).forEach(function (c) {
      var jugada = c.play || {};
      var tipoJ = (jugada.type && jugada.type.text) || "";
      var claveJ = { "Foul": "falta", "Handball": "mano",
        "Shot On Target": "tiroPuerta", "Shot Off Target": "tiroFuera",
        "Shot Blocked": "tiroBloqueado", "Corner Awarded": "corner" }[tipoJ];
      if (!claveJ) return;
      var participante = ((jugada.participants || [])[0] || {}).athlete || {};
      var equipoJ = nombrePorEspn[(jugada.team || {}).displayName] || "";
      if (!equipoJ) return;
      if (claveJ !== "corner" && !participante.displayName) return;
      extras.push({ reloj: (jugada.clock && jugada.clock.value) || 0,
        minuto: (jugada.clock && jugada.clock.displayValue) || "0'",
        frase: rellenar(t.f[claveJ],
          { jugador: participante.displayName || "", equipo: equipoJ }) });
    });
    var entradas = [];
    (resumen.keyEvents || []).forEach(function (e) {
      var frase = fraseEvento(e, ctx2, idioma);
      if (!frase) return;
      var minuto = (e.clock && e.clock.displayValue) || "0'";
      if (minuto + frase === anterior) return;  // paradas duplicadas de la fuente
      anterior = minuto + frase;
      var clase = e.scoringPlay ? " evento-gol"
        : /Card/.test((e.type && e.type.text) || "") ? " evento-tarjeta" : "";
      entradas.push({ reloj: (e.type && e.type.text) === "End Regular Time"
                        ? 1e9 : (e.clock && e.clock.value) || 0, minuto: minuto,
                      frase: frase, clase: clase });
    });
    extras.forEach(function (x) {
      entradas.push({ reloj: x.reloj, minuto: x.minuto, frase: x.frase, clase: "" });
    });
    entradas.sort(function (a, b) { return a.reloj - b.reloj; });
    var vistas = {};
    entradas = entradas.filter(function (x) {
      var clave = x.minuto + "|" + x.frase;
      if (vistas[clave]) return false;
      vistas[clave] = 1; return true;
    });
    entradas.forEach(function (x) {
      lineas.push('<li class="evento' + x.clase + '"><span class="evento-minuto">' +
        esc(x.minuto) + '</span><span class="evento-texto">' + esc(x.frase) +
        "</span></li>");
    });
    if (!lineas.length) return '<p class="club-vacio">' + esc(t.sinEventos) + "</p>";
    return '<ol class="retransmision-lista">' + lineas.reverse().join("") + "</ol>";
  }

  function pedirJson(url) {
    return fetch(url, { headers: { "Accept": "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  /* ESPN indexa el scoreboard por fecha de la costa este de EE. UU. */
  function fechaET(fechaIso) {
    var partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York",
      year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date(fechaIso));
    var v = {};
    partes.forEach(function (p) { v[p.type] = p.value; });
    return v.year + v.month + v.day;
  }

  function iniciarSeccion(seccion) {
    if (seccion.dataset.mfDirectoActivo) return;
    var ahora = Date.now();
    var candidatos = [
      { id: seccion.dataset.evento, fecha: seccion.dataset.fechaEvento,
        local: seccion.dataset.local, visitante: seccion.dataset.visitante,
        escudoLocal: seccion.dataset.escudoLocalProximo || seccion.dataset.escudoLocal,
        escudoVisitante: seccion.dataset.escudoVisitanteProximo || seccion.dataset.escudoVisitante },
      { id: seccion.dataset.eventoAnterior, fecha: seccion.dataset.fechaAnterior,
        local: seccion.dataset.localAnterior || seccion.dataset.local,
        visitante: seccion.dataset.visitanteAnterior || seccion.dataset.visitante,
        escudoLocal: seccion.dataset.escudoLocalAnterior || seccion.dataset.escudoLocal,
        escudoVisitante: seccion.dataset.escudoVisitanteAnterior || seccion.dataset.escudoVisitante }
    ].filter(function (c) { return c.id && c.fecha; });
    var partido = null;
    for (var i = 0; i < candidatos.length; i++) {
      var saque = new Date(candidatos[i].fecha).getTime();
      if (ahora >= saque - VENTANA_ANTES && ahora <= saque + VENTANA_DESPUES) {
        partido = candidatos[i]; break;
      }
    }
    if (!partido) return;  // sin partido en ventana: cero peticiones
    seccion.dataset.mfDirectoActivo = "1";
    var idioma = seccion.dataset.idioma || document.documentElement.lang || "es";
    var t = T[idioma] || T.es;
    var codigo = seccion.dataset.codigo;
    var nombres = { local: partido.local, visitante: partido.visitante,
                    escudoLocal: partido.escudoLocal, escudoVisitante: partido.escudoVisitante };
    var cuerpo = seccion.querySelector("[data-directo-cuerpo]") || seccion;
    var terminado = false;
    var ultimoResumen = 0;

    function pintar(marcadorHtml, resumen, ctx) {
      var desplazamiento = 0;
      var lista = cuerpo.querySelector(".retransmision-lista");
      if (lista) desplazamiento = lista.scrollTop;
      cuerpo.innerHTML = marcadorHtml +
        '<h4 class="directo-subtitulo">' + esc(t.retransmision) + "</h4>" +
        htmlRetransmision(resumen, ctx, idioma) +
        '<h4 class="directo-subtitulo">' + esc(t.alineaciones) + "</h4>" +
        htmlAlineaciones(resumen, ctx, idioma) +
        '<p class="club-fuente directo-fuente"><a href="https://www.espn.com/soccer/" ' +
        'target="_blank" rel="noopener noreferrer">' + esc(t.datos) + "</a> · " +
        esc(t.actualiza) + "</p>";
      var nueva = cuerpo.querySelector(".retransmision-lista");
      if (nueva && desplazamiento) nueva.scrollTop = desplazamiento;
    }

    function refrescar() {
      if (terminado || document.hidden) return;
      var urlMarcador = BASE + "/" + codigo + "/scoreboard?dates=" + fechaET(partido.fecha);
      pedirJson(urlMarcador).then(function (sb) {
        var evento = (sb.events || []).filter(function (e) {
          return String(e.id) === String(partido.id);
        })[0];
        var estado = evento && evento.competitions[0].status;
        var fase = estado && estado.type.state;  // pre | in | post
        var enJuego = fase === "in";
        var esFinal = fase === "post";
        /* Antes del partido, el resumen (alineaciones) cada 5 minutos;
           en juego y al final, con cada refresco de 60 segundos. */
        var tocaResumen = enJuego || esFinal ||
          Date.now() - ultimoResumen >= 5 * 60 * 1000;
        if (!tocaResumen) return null;
        ultimoResumen = Date.now();
        return pedirJson(BASE + "/" + codigo + "/summary?event=" + partido.id)
          .then(function (resumen) {
            var ctx = contexto(resumen, nombres);
            var comp = resumen.header.competitions[0];
            var goles = {};
            comp.competitors.forEach(function (c) {
              goles[c.homeAway] = c.score != null ? c.score : "0";
            });
            var reloj = "";
            var insignia = "";
            if (enJuego) {
              var detalle = (estado.type.name === "STATUS_HALFTIME")
                ? t.descanso : (estado.displayClock || estado.type.shortDetail || "");
              insignia = '<span class="insignia-directo">' + esc(t.enDirecto) + "</span>";
              reloj = '<span class="directo-reloj">' + esc(detalle) + "</span>";
            } else if (esFinal) {
              insignia = '<span class="insignia-final">' + esc(t.final) + "</span>";
            } else {
              var hora = new Date(partido.fecha).toLocaleTimeString(
                idioma === "zh" ? "zh-CN" : idioma,
                { hour: "2-digit", minute: "2-digit" });
              insignia = '<span class="insignia-proximo">' + esc(t.proximo) +
                " · " + esc(hora) + "</span>";
            }
            var marcadorHtml = '<div class="directo-marcador">' + insignia + reloj +
              '<div class="directo-equipos"><span class="directo-equipo">' +
              imgEscudo(nombres.escudoLocal, nombres.local, "escudo-directo-img") +
              esc(nombres.local) + '</span><span class="directo-goles">' +
              esc(goles.home) + " - " + esc(goles.away) +
              '</span><span class="directo-equipo">' +
              imgEscudo(nombres.escudoVisitante, nombres.visitante, "escudo-directo-img") +
              esc(nombres.visitante) + "</span></div></div>";
            pintar(marcadorHtml, resumen, ctx);
            if (esFinal) terminado = true;  // final pintado: se deja de consultar
          });
      }).catch(function () { /* se conserva lo último pintado y se reintenta */ });
    }
    refrescar();
    var temporizador = setInterval(function () {
      if (terminado) { clearInterval(temporizador); return; }
      refrescar();
    }, 60 * 1000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refrescar();
    });
  }

  /* Marcadores de la jornada en la pantalla de liga (Jose 2026-12-30):
     mismo principio, el navegador consulta ESPN cada 60 s solo si algún
     partido de la jornada está en ventana (-90 min a +5 h). */
  function iniciarJornada(seccion) {
    if (seccion.dataset.mfJornadaActiva) return;
    var filas = Array.prototype.slice.call(
      seccion.querySelectorAll("[data-jornada-evento]"));
    if (!filas.length) return;
    var ahora = Date.now();
    var enVentana = filas.some(function (f) {
      var saque = new Date(f.dataset.jornadaFecha).getTime();
      return ahora >= saque - VENTANA_ANTES && ahora <= saque + VENTANA_DESPUES;
    });
    if (!enVentana) return;
    seccion.dataset.mfJornadaActiva = "1";
    var idioma = seccion.dataset.idioma || document.documentElement.lang || "es";
    var t = T[idioma] || T.es;
    var codigo = seccion.dataset.codigo;
    var terminado = false;
    function refrescarJornada() {
      if (terminado || document.hidden) return;
      var fechas = {};
      filas.forEach(function (f) { fechas[fechaET(f.dataset.jornadaFecha)] = 1; });
      Promise.all(Object.keys(fechas).map(function (fecha) {
        return pedirJson(BASE + "/" + codigo + "/scoreboard?dates=" + fecha)
          .catch(function () { return { events: [] }; });
      })).then(function (respuestas) {
        var porId = {};
        respuestas.forEach(function (sb) {
          (sb.events || []).forEach(function (e) { porId[String(e.id)] = e; });
        });
        var quedan = false;
        filas.forEach(function (f) {
          var evento = porId[f.dataset.jornadaEvento];
          if (!evento) return;
          var comp = evento.competitions[0];
          var estado = comp.status;
          var fase = estado.type.state;
          var goles = {};
          comp.competitors.forEach(function (c) {
            goles[c.homeAway] = c.score != null ? c.score : "0";
          });
          var marcadorEl = f.querySelector("[data-jornada-marcador]");
          var estadoEl = f.querySelector("[data-jornada-estado]");
          if (fase === "in") {
            quedan = true;
            if (marcadorEl) marcadorEl.textContent = goles.home + "-" + goles.away;
            if (estadoEl) estadoEl.textContent = t.enDirecto + " " +
              (estado.type.name === "STATUS_HALFTIME" ? t.descanso
                : (estado.displayClock || ""));
            f.classList.add("jornada-en-directo");
          } else if (fase === "post") {
            if (marcadorEl) marcadorEl.textContent = goles.home + "-" + goles.away;
            if (estadoEl) estadoEl.textContent = t.final;
            f.classList.remove("jornada-en-directo");
          } else if (new Date(f.dataset.jornadaFecha).getTime() > Date.now()) {
            quedan = true;
          }
        });
        if (!quedan) terminado = true;
      }).catch(function () { /* se conserva lo pintado */ });
    }
    refrescarJornada();
    var temporizador = setInterval(function () {
      if (terminado) { clearInterval(temporizador); return; }
      refrescarJornada();
    }, 60 * 1000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refrescarJornada();
    });
  }

  function iniciar(raiz) {
    (raiz || document).querySelectorAll("[data-mf-directo]").forEach(iniciarSeccion);
    (raiz || document).querySelectorAll("[data-mf-jornada]").forEach(iniciarJornada);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { iniciar(document); });
  } else {
    iniciar(document);
  }
  window.MFDirecto = { iniciar: iniciar,
    _test: { fraseEvento: fraseEvento, anotaciones: anotaciones,
             htmlRetransmision: htmlRetransmision,
             htmlAlineaciones: htmlAlineaciones, contexto: contexto } };
})();
