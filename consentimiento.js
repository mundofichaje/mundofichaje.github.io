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
    if (!hueco || document.getElementById("container-bc51cbdde17d040599f9ba45cf5f8e8a")) {
      return 0;
    }
    var contenedor = document.createElement("div");
    contenedor.id = "container-bc51cbdde17d040599f9ba45cf5f8e8a";
    hueco.appendChild(contenedor);
    var script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = "https://bauval.org/21/bc51cbdde17d040599f9ba45cf5f8e8a";
    hueco.appendChild(script);
    return 1;
  }

  function cargarBanners() {
    /* Un solo tamaño por hueco según el ancho inicial (728x90 si cabe,
       320x50 en móvil). Cada banner va en un iframe srcdoc aislado, así
       atOptions nunca es global ni choca entre cabecera y pie. */
    var ANCHO = { key: "131eb0c3741bc911df95198387ed6a70", width: 728, height: 90, src: "https://bauval.org/22/131eb0c3741bc911df95198387ed6a70" };
    var MOVIL = { key: "2706e0aab79213d5a0964adceef26282", width: 320, height: 50, src: "https://bauval.org/22/2706e0aab79213d5a0964adceef26282" };
    var cfg = window.matchMedia("(min-width: 768px)").matches ? ANCHO : MOVIL;
    var inyectados = 0;
    document.querySelectorAll("[data-adsterra-banner]").forEach(function (hueco) {
      if (hueco.querySelector("iframe")) {
        return;
      }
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
      inyectados += 1;
    });
    return inyectados;
  }

  function cargarPublicidad() {
    if (publicidadCargada) {
      return;
    }
    if (cargarNativo() + cargarBanners() > 0) {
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
    enlace.href = "cookies.html";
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
