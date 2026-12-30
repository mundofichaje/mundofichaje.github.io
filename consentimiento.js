/* Consentimiento de cookies + publicidad Adsterra.
   Regla: ningún script de Adsterra (bauval.org) se inyecta hasta que el
   visitante acepta. Sin elección o con rechazo, la web funciona igual y
   no se carga publicidad. La elección se guarda en localStorage y puede
   cambiarse desde el botón «Configurar cookies» del pie. Sin librerías. */
(function () {
  "use strict";

  var CLAVE = "mf-consentimiento-cookies";
  var ACEPTADO = "aceptado";
  var RECHAZADO = "rechazado";
  var publicidadCargada = false;
  var banner = null;
  var botonAceptar = null;

  /* ============================================================
     POPUNDER DE ADSTERRA — INSTALADO (código de Jose, 2026-12-29)
     ------------------------------------------------------------
     Se carga de forma diferida solo tras aceptar las cookies,
     como máximo UNA vez por sesión, para que el clic que lo
     dispare sea el de la imagen/noticia en la medida de lo
     posible. Nunca bloquea la apertura del artículo.
     ============================================================ */
  var POPUNDER = {
    codigo: '<script data-cfasync="false" src="https://abscloud.org/1/42078a9ca128c30d4b84fa8cb8ed261e"></script>',
    claveSesion: "mf-popunder-sesion"
  };

  function leerEleccion() {
    try {
      var valor = window.localStorage.getItem(CLAVE);
      return valor === ACEPTADO || valor === RECHAZADO ? valor : null;
    } catch (e) {
      return null;
    }
  }

  function guardarEleccion(valor) {
    try {
      window.localStorage.setItem(CLAVE, valor);
    } catch (e) {
      /* Sin almacenamiento disponible, la elección vale para esta visita. */
    }
  }


  /* --- Idiomas del banner (mismo selector que app.js: mf-idioma) --- */
  var TEXTOS = {
    es: { aria: "Consentimiento de cookies", antes: "Usamos cookies de terceros de Adsterra para mostrar publicidad. Solo se cargan si aceptas; si rechazas, puedes seguir leyendo igual. Más información en la ", enlace: "política de cookies", aceptar: "Aceptar", rechazar: "Rechazar", publicidad: "Publicidad" },
    en: { aria: "Cookie consent", antes: "We use third-party Adsterra cookies to show advertising. They only load if you accept; if you decline, you can keep reading as normal. More information in the ", enlace: "cookie policy", aceptar: "Accept", rechazar: "Decline", publicidad: "Advertisement" },
    fr: { aria: "Consentement aux cookies", antes: "Nous utilisons des cookies tiers d'Adsterra pour afficher de la publicité. Ils ne se chargent que si vous acceptez ; si vous refusez, vous pouvez continuer à lire normalement. Plus d'informations dans la ", enlace: "politique de cookies", aceptar: "Accepter", rechazar: "Refuser", publicidad: "Publicité" },
    de: { aria: "Cookie-Einwilligung", antes: "Wir verwenden Cookies von Drittanbieter Adsterra, um Werbung anzuzeigen. Sie werden nur geladen, wenn du zustimmst; wenn du ablehnst, kannst du normal weiterlesen. Mehr Informationen in der ", enlace: "Cookie-Richtlinie", aceptar: "Akzeptieren", rechazar: "Ablehnen", publicidad: "Werbung" },
    ca: { aria: "Consentiment de galetes", antes: "Fem servir galetes de tercers d'Adsterra per mostrar publicitat. Només es carreguen si acceptes; si rebutges, pots continuar llegint igual. Més informació a la ", enlace: "política de galetes", aceptar: "Accepta", rechazar: "Rebutja", publicidad: "Publicitat" },
    it: { aria: "Consenso ai cookie", antes: "Usiamo cookie di terze parti di Adsterra per mostrare pubblicità. Si caricano solo se accetti; se rifiuti, puoi continuare a leggere normalmente. Maggiori informazioni nell'", enlace: "informativa sui cookie", aceptar: "Accetta", rechazar: "Rifiuta", publicidad: "Pubblicità" },
    zh: { aria: "Cookie 同意", antes: "我们使用 Adsterra 的第三方 Cookie 来展示广告。只有在你接受时才会加载；如果拒绝，你仍可正常阅读。更多信息见", enlace: "Cookie 政策", aceptar: "接受", rechazar: "拒绝", publicidad: "广告" }
  };
  function idiomaActual() {
    // En las páginas estáticas SEO manda el idioma de la propia página
    // (<html lang data-mf-static>), no el guardado de la portada.
    var estatico = document.documentElement.getAttribute("data-mf-static");
    if (estatico && TEXTOS[document.documentElement.lang]) {
      return document.documentElement.lang;
    }
    try {
      var guardado = window.localStorage.getItem("mf-idioma");
      if (TEXTOS[guardado]) return guardado;
    } catch (e) { /* sin almacenamiento */ }
    var langs = navigator.languages || [navigator.language || "es"];
    for (var i = 0; i < langs.length; i++) {
      var codigo = String(langs[i]).toLowerCase().split("-")[0];
      if (TEXTOS[codigo]) return codigo;
    }
    return "es";
  }
  var textos = TEXTOS[idiomaActual()];
  var nodoTexto = null;
  var enlaceCookies = null;
  var botonRechazarRef = null;
  function aplicarTextosBanner() {
    if (!banner) return;
    banner.setAttribute("aria-label", textos.aria);
    if (nodoTexto) nodoTexto.nodeValue = textos.antes;
    if (enlaceCookies) enlaceCookies.textContent = textos.enlace;
    if (botonAceptar) botonAceptar.textContent = textos.aceptar;
    if (botonRechazarRef) botonRechazarRef.textContent = textos.rechazar;
  }
  window.addEventListener("mf-idioma", function (e) {
    if (TEXTOS[e.detail]) {
      textos = TEXTOS[e.detail];
      aplicarTextosBanner();
    }
  });

  /* --- Publicidad: solo se llama tras aceptar --- */

  function cargarNativo() {
    var hueco = document.querySelector("[data-adsterra-nativo]");
    if (!hueco || document.getElementById("container-596a105e22a5edc4692802ff923c898d")) {
      return 0;
    }
    var contenedor = document.createElement("div");
    contenedor.id = "container-596a105e22a5edc4692802ff923c898d";
    hueco.appendChild(contenedor);
    var script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = "https://bauval.org/21/596a105e22a5edc4692802ff923c898d";
    hueco.appendChild(script);
    return 1;
  }

  /* Banner responsive (728x90 si cabe, 320x50 en móvil). Cada banner va en
     un iframe srcdoc aislado, así atOptions nunca es global ni choca entre
     huecos (cabecera, pie y artículo pueden coexistir). */
  function cfgBanner() {
    var ANCHO = { key: "bf398abee24766e74411826d8314db58", width: 728, height: 90, src: "https://bauval.org/22/bf398abee24766e74411826d8314db58" };
    var MOVIL = { key: "31879a672564dfc5dbaf79c114fc4d8d", width: 320, height: 50, src: "https://bauval.org/22/31879a672564dfc5dbaf79c114fc4d8d" };
    return window.matchMedia("(min-width: 768px)").matches ? ANCHO : MOVIL;
  }
  function pintarBannerEn(hueco) {
    if (!hueco || hueco.querySelector("iframe")) {
      return 0;
    }
    var cfg = cfgBanner();
    var f = document.createElement("iframe");
    f.width = cfg.width;
    f.height = cfg.height;
    f.title = textos.publicidad;
    f.setAttribute("scrolling", "no");
    f.style.cssText = "border:0;display:block;margin:0 auto;max-width:100%;overflow:hidden";
    f.srcdoc = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style></head><body>"
      + "<script>atOptions = { 'key' : '" + cfg.key + "', 'format' : 'iframe', 'height' : " + cfg.height + ", 'width' : " + cfg.width + ", 'params' : {} };<\/script>"
      + "<script src=\"" + cfg.src + "\"><\/script>"
      + "</body></html>";
    hueco.appendChild(f);
    return 1;
  }
  function cargarBanners() {
    var inyectados = 0;
    document.querySelectorAll("[data-adsterra-banner]").forEach(function (hueco) {
      inyectados += pintarBannerEn(hueco);
    });
    return inyectados;
  }

  /* Hueco publicitario dentro del artículo (app.js pinta el contenedor
     [data-adsterra-nativo-articulo] y llama a MF_ads.pintarNativoArticulo).
     DECISIÓN: no se duplica el nativo de portada. El nativo de Adsterra
     usa un id de contenedor fijo (container-596a...) y un solo script por
     página; un segundo nativo con el mismo id chocaría con el de portada
     y probablemente no rellenaría. En su lugar, el artículo reutiliza el
     banner responsive de arriba (iframe srcdoc aislado, sin choque de
     atOptions). Idempotente: si el hueco ya tiene iframe, no repite; sin
     consentimiento aceptado no inyecta nada y deja el hueco listo para
     cuando el visitante acepte (cargarPublicidad lo rellena entonces). */
  function pintarNativoArticulo(hueco) {
    if (!hueco || hueco.querySelector("iframe")) {
      return 0;
    }
    if (leerEleccion() !== ACEPTADO) {
      return 0;
    }
    return pintarBannerEn(hueco);
  }
  window.MF_ads = { pintarNativoArticulo: pintarNativoArticulo };

  /* Popunder: lo llama app.js al clic en imagen/titular de tarjeta
     (window.MF_popunderAlClic). Solo actúa si hay código pegado en
     POPUNDER.codigo, el visitante aceptó las cookies y aún no se ha
     inyectado en esta sesión (sessionStorage). Nunca bloquea el clic. */
  var popunderProgramado = false;
  function programarPopunder() {
    /* 2026-12-31: ya NO se inyecta solo tras 1,5 s. El popunder solo se
       arma con el clic real en imagen/titular de una noticia
       (app.js llama a MF_popunderAlClic en [data-mf-popunder]), máximo
       una vez por sesión y tras aceptar cookies. Menos agresivo y sin
       espantar al lector que llega de Google o YouTube. */
    popunderProgramado = true;
  }
  window.MF_popunderAlClic = function () {
    try {
      var codigo = String(POPUNDER.codigo || "").trim();
      if (!codigo || leerEleccion() !== ACEPTADO) {
        return;
      }
      if (window.sessionStorage.getItem(POPUNDER.claveSesion)) {
        return;
      }
      window.sessionStorage.setItem(POPUNDER.claveSesion, "1");
      if (/^https?:\/\/\S+$/.test(codigo)) {
        var s = document.createElement("script");
        s.async = true;
        s.src = codigo;
        document.body.appendChild(s);
        return;
      }
      if (codigo.indexOf("<") === -1) {
        var inline = document.createElement("script");
        inline.textContent = codigo;
        document.body.appendChild(inline);
        return;
      }
      /* Snippet HTML: los <script> metidos con innerHTML no se ejecutan,
         así que se recrean uno a uno copiando src y atributos. */
      var caja = document.createElement("div");
      caja.innerHTML = codigo;
      caja.querySelectorAll("script").forEach(function (viejo) {
        var nuevo = document.createElement("script");
        for (var i = 0; i < viejo.attributes.length; i++) {
          nuevo.setAttribute(viejo.attributes[i].name, viejo.attributes[i].value);
        }
        nuevo.textContent = viejo.textContent;
        document.body.appendChild(nuevo);
      });
    } catch (e) {
      /* El popunder jamás debe romper la navegación. */
    }
  };

  /* Medición: hueco preparado para Google Analytics. Jose debe dar el
     ID de medición (G-...) de su propiedad; mientras esté vacío no se
     carga ningún rastreador. Con ID, solo se carga tras aceptar cookies,
     igual que la publicidad. */
  var GA_ID = "";
  function cargarMedicion() {
    if (!GA_ID || leerEleccion() !== ACEPTADO || document.getElementById("mf-ga")) {
      return;
    }
    var s = document.createElement("script");
    s.id = "mf-ga"; s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { anonymize_ip: true });
  }

  function cargarPublicidad() {
    programarPopunder();
    cargarMedicion();
    var huecoArticulo = document.querySelector("[data-adsterra-nativo-articulo]");
    var enArticulo = huecoArticulo ? pintarNativoArticulo(huecoArticulo) : 0;
    if (publicidadCargada) {
      return;
    }
    if (cargarNativo() + cargarBanners() + enArticulo > 0) {
      publicidadCargada = true;
    }
  }

  /* --- Banner de consentimiento --- */

  function ocultarBanner() {
    if (banner) {
      banner.hidden = true;
    }
  }

  function crearBanner() {
    banner = document.createElement("div");
    banner.className = "consentimiento-cookies";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", textos.aria);
    banner.setAttribute("aria-describedby", "consentimiento-texto");

    var texto = document.createElement("p");
    texto.id = "consentimiento-texto";
    nodoTexto = document.createTextNode(textos.antes);
    texto.appendChild(nodoTexto);
    var enlace = document.createElement("a");
    enlace.href = "/cookies.html";
    enlace.textContent = textos.enlace;
    enlaceCookies = enlace;
    texto.appendChild(enlace);
    texto.appendChild(document.createTextNode("."));
    banner.appendChild(texto);

    var botones = document.createElement("div");
    botones.className = "consentimiento-botones";

    botonAceptar = document.createElement("button");
    botonAceptar.type = "button";
    botonAceptar.className = "consentimiento-aceptar";
    botonAceptar.textContent = textos.aceptar;
    botonAceptar.addEventListener("click", function () {
      guardarEleccion(ACEPTADO);
      ocultarBanner();
      cargarPublicidad();
    });

    var botonRechazar = document.createElement("button");
    botonRechazar.type = "button";
    botonRechazar.className = "consentimiento-rechazar";
    botonRechazar.textContent = textos.rechazar;
    botonRechazarRef = botonRechazar;
    botonRechazar.addEventListener("click", function () {
      guardarEleccion(RECHAZADO);
      ocultarBanner();
      if (publicidadCargada) {
        /* Ya se había aceptado en esta visita: recargar deja la página
           sin ningún script publicitario cargado. */
        window.location.reload();
      }
    });

    botones.appendChild(botonAceptar);
    botones.appendChild(botonRechazar);
    banner.appendChild(botones);
    document.body.appendChild(banner);
  }

  function mostrarBanner(enfocar) {
    if (!banner) {
      crearBanner();
    }
    banner.hidden = false;
    if (enfocar && botonAceptar) {
      botonAceptar.focus();
    }
  }

  document.querySelectorAll("[data-abrir-consentimiento]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      mostrarBanner(true);
    });
  });

  var eleccion = leerEleccion();
  if (eleccion === ACEPTADO) {
    cargarPublicidad();
  } else if (eleccion === null) {
    mostrarBanner(false);
  }
  /* Con RECHAZADO no se muestra el banner ni se carga publicidad. */
})();
