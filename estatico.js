/* Páginas estáticas SEO (noticia/club generadas por generar_paginas.py).
   Solo dos cosas: guardar el idioma de la página para que la portada abra
   en ese idioma, y mostrar el cartel ÚLTIMA HORA solo si la marca tiene
   menos de 3 horas (solo la ronda actual, Jose 2026-12-30) en el momento de la visita (la página es estática y el
   cartel caduca solo, igual que en la SPA). El texto de la noticia NO
   depende de este script: va entero en el HTML servido. */
(function () {
  "use strict";
  var lang = document.documentElement.lang;
  try { window.localStorage.setItem("mf-idioma", lang); } catch (e) { /* sin almacenamiento */ }
  document.querySelectorAll("[data-mf-idioma]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { window.localStorage.setItem("mf-idioma", a.getAttribute("data-mf-idioma")); } catch (e) { /* sin almacenamiento */ }
    });
  });
  document.querySelectorAll("[data-ultima-hora-en]").forEach(function (el) {
    var cuando = new Date(el.getAttribute("data-ultima-hora-en")).getTime();
    var edad = Date.now() - cuando;
    if (!isNaN(cuando) && edad >= -5 * 60 * 1000 && edad <= 3 * 60 * 60 * 1000) {
      el.hidden = false;
    }
  });
})();
