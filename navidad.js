/* Edición especial de Navidad 2026. Solo agrega decoración: no toca datos,
   enlaces, videos ni la guía. Va junto con navidad.css. */
(function () {
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pieza(clase, etiqueta) {
    var el = document.createElement(etiqueta || 'span');
    el.className = clase;
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function en(selector, hacer) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), hacer);
  }
  function adornar(selector, clase) {
    en(selector, function (el) { el.appendChild(pieza(clase)); });
  }
  function edicion(antesDe) {
    var p = document.createElement('p');
    p.className = 'nv-edicion';
    p.textContent = 'Edición especial de Navidad';
    antesDe.parentNode.insertBefore(p, antesDe);
  }
  function filete(despuesDe) {
    var f = pieza('nv-filete', 'div');
    f.appendChild(document.createElement('i'));
    despuesDe.parentNode.insertBefore(f, despuesDe.nextSibling);
  }

  var tema = document.querySelector('meta[name="theme-color"]');
  if (tema) tema.setAttribute('content', '#fbf6ee');

  en('.hero-kicker, .tocador > .col > .folio, .look > .col > .folio', edicion);
  en('.tocador > .col > h2, .look > .col > h2', filete);

  adornar('.hero, .equipo, .vitrina, .look', 'nv-guirnalda');
  adornar('.experiencias, .tocador, .universos', 'nv-rama');
  adornar('.exp-casa, .note', 'nv-lazo');

  en('.guia-presentacion', function (caja) {
    var img = document.createElement('img');
    img.className = 'nv-regalos';
    img.src = './img/navidad/regalos.webp?v=1';
    img.alt = '';
    img.width = 900;
    img.height = 600;
    img.loading = 'lazy';
    img.decoding = 'async';
    caja.appendChild(img);
  });

  if (quieto || !('IntersectionObserver' in window)) return;

  /* Nieve: solo en la banda de preguntas, detrás del texto, y quieta fuera de pantalla. */
  var mirarNieve = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) { e.target.classList.toggle('is-activa', e.isIntersecting); });
  });
  en('.antes', function (banda) {
    var nieve = pieza('nv-nieve', 'div');
    var cuantos = window.innerWidth < 700 ? 14 : 28;
    for (var i = 0; i < cuantos; i++) {
      var copo = document.createElement('i');
      copo.style.setProperty('--x', ((i * 61.8) % 100).toFixed(1) + '%');
      copo.style.setProperty('--t', (1.5 + (i % 4) * 0.7) + 'px');
      copo.style.setProperty('--o', (0.25 + (i % 5) * 0.1).toFixed(2));
      copo.style.setProperty('--d', (14 + (i % 7) * 2.5) + 's');
      copo.style.setProperty('--r', '-' + ((i * 3.7) % 22).toFixed(1) + 's');
      nieve.appendChild(copo);
    }
    banda.insertBefore(nieve, banda.firstChild);
    mirarNieve.observe(nieve);
  });

  /* Aparición al bajar. Lo que ya está en pantalla no se oculta. */
  var mirar = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      mirar.unobserve(el);
      el.classList.add('nv-llega');
      el.classList.remove('nv-espera');
      setTimeout(function () { el.classList.remove('nv-llega'); }, 900);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  en('.exp-personal, .exp-amigas, .exp-casa, .guia-presentacion, .sumate-oferta, .sumate-video, .banda, .galeria, .note', function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('nv-espera');
    mirar.observe(el);
  });
})();
