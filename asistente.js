/* Guía de belleza. La pantalla habla con POST /v1/guia. No llama a OpenAI directo. Si el servidor no responde, ofrece WhatsApp. */
(function () {
  var CLAVE = "bqd-guia-sesion";
  var metaApi = document.querySelector('meta[name="bqd-guia-api"]');
  var API = (metaApi && metaApi.content) || "http://127.0.0.1:8787";
  var pedidoActual = null;
  var borradorPendiente = "";
  var abierto = false;
  var previo = null;
  var turno = 0;
  var estado = {};
  var hilo = [];

  function local() {
    return location.hostname === "localhost" || location.hostname === "127.0.0.1";
  }
  function limpiar(texto) {
    return String(texto || "").replace(/[<>]/g, "").replace(/\b[\w.+-]+@[\w.-]+\b/g, "").replace(/\b\d{8,}\b/g, "").trim();
  }
  function guardar() {
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify({ estado: estado, hilo: hilo.slice(-16) }));
    } catch (err) {}
  }
  function leer() {
    try {
      var dato = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
      if (!dato) return;
      estado = dato.estado || {};
      hilo = dato.hilo || [];
      if (dato.modo) delete dato.modo;
    } catch (err) {}
  }
  function sesion() {
    var id = "";
    try { id = sessionStorage.getItem("bqd-guia-id") || ""; } catch (err) {}
    if (!id) {
      id = Math.random().toString(36).slice(2);
      try { sessionStorage.setItem("bqd-guia-id", id); } catch (err) {}
    }
    return id;
  }

  var raiz = document.createElement("div");
  raiz.className = "asistente";
  raiz.innerHTML = [
    '<button type="button" class="asistente-lanzador" id="asistente-lanzador" aria-expanded="false" aria-controls="asistente-panel" aria-label="Asistente con IA">',
    (window.BQD && BQD.icono ? BQD.icono("sparkles") : ""),
    '<span class="asistente-llama asistente-llama-desk" aria-hidden="true">¿Te ayudo?</span>',
    '<span class="asistente-llama asistente-llama-movil" aria-hidden="true">Asistente con IA</span></button>',
    '<section class="asistente-panel" id="asistente-panel" role="dialog" aria-modal="false" aria-labelledby="asistente-titulo" hidden>',
    '<header class="asistente-cabeza">',
    '<span class="asistente-avatar" aria-hidden="true"></span>',
    '<div><p id="asistente-titulo">Tu guía de belleza</p><p class="asistente-sub" id="asistente-sub">Asistente virtual</p></div>',
    '<div class="asistente-controles">',
    '<button type="button" data-acc="restart" aria-label="Comenzar de nuevo"></button>',
    '<button type="button" data-acc="minus" aria-label="Minimizar"></button>',
    '<button type="button" data-acc="x" aria-label="Cerrar"></button>',
    '</div></header>',
    '<div class="asistente-log" id="asistente-log"></div>',
    '<div class="asistente-vivo" aria-live="polite" id="asistente-vivo"></div>',
    '<form class="asistente-form" id="asistente-form">',
    '<label class="sr" for="asistente-input">Escribí tu consulta</label>',
    '<textarea id="asistente-input" name="consulta" maxlength="400" rows="1" placeholder="Escribí lo que estás buscando"></textarea>',
    '<button type="button" class="asistente-mic" aria-label="Hablar" aria-pressed="false"></button>',
    '<button type="submit" aria-label="Enviar"></button>',
    '</form></section>'
  ].join("");
  document.body.appendChild(raiz);
  if (window.BQD && BQD.icono) {
    raiz.querySelector(".asistente-avatar").innerHTML = BQD.icono("sparkles");
    raiz.querySelector('[data-acc="restart"]').innerHTML = BQD.icono("restart");
    raiz.querySelector('[data-acc="minus"]').innerHTML = BQD.icono("minus");
    raiz.querySelector('[data-acc="x"]').innerHTML = BQD.icono("x");
    raiz.querySelector(".asistente-form button[type='submit']").innerHTML = BQD.icono("send");
    raiz.querySelector(".asistente-mic").innerHTML = BQD.icono("mic");
  }
  var panel = raiz.querySelector("#asistente-panel");
  var log = raiz.querySelector("#asistente-log");
  var vivo = raiz.querySelector("#asistente-vivo");
  var form = raiz.querySelector("#asistente-form");
  var input = raiz.querySelector("#asistente-input");
  var lanzador = raiz.querySelector("#asistente-lanzador");
  var sub = raiz.querySelector("#asistente-sub");

  function notaModo() {
    sub.textContent = "Asistente virtual con IA";
  }

  function burbuja(de, texto) {
    var art = document.createElement("article");
    art.className = "asistente-msg es-" + de;
    var p = document.createElement("p");
    p.textContent = texto;
    art.appendChild(p);
    log.appendChild(art);
    log.scrollTop = log.scrollHeight;
    if (de === "guia") vivo.textContent = texto;
  }

  function chips(lista, cont) {
    if (!lista || !lista.length) return;
    var caja = document.createElement("div");
    caja.className = "asistente-chips";
    lista.forEach(function (texto) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = texto;
      b.addEventListener("click", function () { enviar(texto); });
      caja.appendChild(b);
    });
    (cont || log).appendChild(caja);
  }

  function tarjetas(ids) {
    if (!ids || !ids.length || !window.OFERTAS) return;
    var caja = document.createElement("div");
    caja.className = "asistente-cards";
    ids.forEach(function (id) {
      var item = window.OFERTAS.filter(function (p) { return p.id === id; })[0];
      if (!item) return;
      var card = document.createElement("article");
      card.className = "asistente-card";
      var img = document.createElement("img");
      img.src = item.img;
      img.alt = "";
      var cuerpo = document.createElement("div");
      var nombre = document.createElement("strong");
      nombre.textContent = item.nombre;
      var cat = document.createElement("span");
      cat.textContent = item.campana ? "Campaña" : (item.kicker || item.grupo || "");
      var ver = document.createElement("a");
      ver.href = "./tocador.html?pieza=" + encodeURIComponent(item.id) + "#vitrina";
      ver.textContent = "Ver detalles";
      var wa = document.createElement("a");
      wa.target = "_blank";
      wa.rel = "noopener";
      wa.href = window.BQD.wa("¡Hola! Estuve visitando Belleza que Decide y me interesa conocer más sobre " + item.nombre + ". ¿Podrías asesorarme?");
      wa.textContent = "Consultar";
      var interesa = document.createElement("button");
      interesa.type = "button";
      interesa.textContent = "Me interesa";
      interesa.addEventListener("click", function () {
        estado.productos = estado.productos || [];
        if (estado.productos.indexOf(item.id) === -1) estado.productos.push(item.id);
        estado.pieza = item.id;
        enviar("Me interesa " + item.nombre);
      });
      cuerpo.appendChild(nombre);
      cuerpo.appendChild(cat);
      cuerpo.appendChild(ver);
      cuerpo.appendChild(interesa);
      cuerpo.appendChild(wa);
      card.appendChild(img);
      card.appendChild(cuerpo);
      caja.appendChild(card);
      if (estado.productos.indexOf(item.id) === -1) estado.productos.push(item.id);
    });
    if (caja.childNodes.length) log.appendChild(caja);
    log.scrollTop = log.scrollHeight;
  }

  function vistaWhatsapp() {
    var caja = document.createElement("form");
    caja.className = "asistente-wa";
    var t = document.createElement("p");
    t.textContent = "Continuá con Silvia. Revisá el mensaje antes de abrirlo.";
    var area = document.createElement("textarea");
    area.value = borradorPendiente || "¡Hola, Silvia! Estuve con la guía de belleza y me gustaría seguir la consulta con vos.";
    var abrir = document.createElement("a");
    abrir.className = "btn";
    abrir.target = "_blank";
    abrir.rel = "noopener";
    abrir.textContent = "Abrir WhatsApp";
    function enlace() { abrir.href = window.BQD.wa(area.value); }
    enlace();
    area.addEventListener("input", enlace);
    var volver = document.createElement("button");
    volver.type = "button";
    volver.className = "text-link";
    volver.textContent = "Volver al asistente";
    volver.addEventListener("click", function () { caja.remove(); input.focus(); });
    caja.appendChild(t);
    caja.appendChild(area);
    caja.appendChild(abrir);
    caja.appendChild(volver);
    caja.addEventListener("submit", function (ev) { ev.preventDefault(); });
    log.appendChild(caja);
    log.scrollTop = log.scrollHeight;
  }

  function pintarHilo() {
    log.innerHTML = "";
    var ultimo = -1;
    hilo.forEach(function (m, i) { if (m.de === "guia") ultimo = i; });
    hilo.forEach(function (m, i) {
      burbuja(m.de, m.texto);
      if (m.productos) tarjetas(m.productos);
      if (i === ultimo && m.chips) chips(m.chips);
    });
  }

  function saludar(tema) {
    if (hilo.length) { pintarHilo(); return; }
    var texto = "¡Hola! Soy tu guía de belleza. ¿Buscás un producto, un regalo o una experiencia especial? Estoy acá para ayudarte.";
    var lista = ["Cuidado de la piel", "Maquillaje", "Fragancias", "Encontrar un regalo", "Experiencias gratuitas", "Quiero emprender"];
    if (tema === "experiencias") {
      texto = "¿Preferís un momento para vos o con amigas? El facial es en la oficina. Con amigas puede ser en la oficina o en una casa.";
      lista = ["Un momento para mí", "Con mis amigas", "Quiero ser anfitriona"];
    } else if (tema === "fragancias") {
      texto = "Estás en fragancias. ¿Es para vos o para regalar?";
      lista = ["Para mí", "Para regalar"];
      estado.intencion = "fragancia";
      estado.espera = "para-aroma";
    } else if (tema === "producto" && estado.pieza) {
      var item = (window.OFERTAS || []).filter(function (p) { return p.id === estado.pieza; })[0];
      texto = item ? "Estás mirando " + item.nombre + ". Puedo dejarlo en el mensaje para Silvia o mostrarte otras piezas de " + (item.grupo || "este mes") + "." : texto;
      lista = ["Hablar con Silvia", "Ver otras"];
    } else if (tema === "sumate") {
      texto = "Para empezar, el kit sale $ 1.000, con productos por $ 5.490, catálogo y dos folletos. La capacitación es sin costo. No es una ganancia asegurada.";
      lista = ["Ver el video", "Hablar con Silvia"];
      estado.intencion = "sumate";
    }
    hilo.push({ de: "guia", texto: texto, chips: lista });
    pintarHilo();
    guardar();
  }

  function direccion() {
    if (metaApi && metaApi.content) return metaApi.content.replace(/\/$/, "");
    if (local()) return API.replace(/\/$/, "");
    if ((location.protocol === "http:" || location.protocol === "https:") && location.hostname.indexOf("github.io") === -1) return location.origin;
    return "";
  }

  async function consultar(texto) {
    var url = direccion();
    if (!url) {
      var error = new Error("sin-servidor");
      error.aviso = true;
      throw error;
    }
    var ctrl = new AbortController();
    pedidoActual = ctrl;
    var timer = setTimeout(function () { ctrl.abort(); }, 25000);
    try {
      var mostrados = [];
      for (var i = hilo.length - 1; i >= 0; i--) {
        if (hilo[i].productos && hilo[i].productos.length) { mostrados = hilo[i].productos; break; }
      }
      var res = await fetch(url + "/v1/guia", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Guia-Sesion": sesion() },
        signal: ctrl.signal,
        body: JSON.stringify({
          texto: texto,
          mostrados: mostrados,
          hilo: hilo.filter(function (m) { return m.de === "vos" || m.de === "guia"; }).slice(-12).map(function (m) {
            return { role: m.de === "vos" ? "user" : "assistant", content: m.texto };
          })
        })
      });
      if (!res.ok) throw new Error("respuesta");
      var dato = await res.json();
      if (!dato || typeof dato.message !== "string" || dato.proveedor !== "openai") throw new Error("forma");
      return {
        mensaje: dato.message,
        chips: dato.quickReplies || [],
        productos: dato.recommendedProductIds || [],
        borrador: dato.whatsappDraft || "",
        resumen: dato.conversationSummary || {},
        handoff: Boolean(dato.handoffSuggested),
        respuestaId: dato.respuestaId || ""
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function enviar(texto) {
    texto = limpiar(texto);
    if (!texto || texto.length > 400) return;
    turno += 1;
    var mio = turno;
    hilo.push({ de: "vos", texto: texto });
    burbuja("vos", texto);
    input.value = "";
    var espera = document.createElement("p");
    espera.className = "asistente-espera";
    espera.textContent = "Estoy mirando lo publicado…";
    log.appendChild(espera);
    var dato;
    try {
      dato = await consultar(texto);
    } catch (err) {
      if (mio !== turno) { espera.remove(); return; }
      espera.remove();
      var aviso = "En este momento no puedo responderte. Si querés, podés continuar directamente con Silvia por WhatsApp.";
      hilo.push({ de: "guia", texto: aviso, chips: [] });
      burbuja("guia", aviso);
      var seguir = document.createElement("a");
      seguir.className = "btn";
      seguir.target = "_blank";
      seguir.rel = "noopener";
      seguir.href = window.BQD.wa("¡Hola, Silvia! Quise usar la guía de belleza y no pude continuar. ¿Me ayudás?");
      seguir.textContent = "Continuar con Silvia por WhatsApp";
      log.appendChild(seguir);
      guardar();
      return;
    }
    if (mio !== turno) { espera.remove(); return; }
    espera.remove();
    if (dato.resumen) estado = Object.assign({}, estado, dato.resumen);
    estado.productos = estado.productos || [];
    var ids = (dato.productos || []).filter(function (id) {
      return (window.OFERTAS || []).some(function (p) { return p.id === id; });
    }).slice(0, 3);
    log.querySelectorAll(".asistente-chips").forEach(function (n) { n.remove(); });
    hilo.push({ de: "guia", texto: dato.mensaje, chips: dato.chips || [], productos: ids });
    burbuja("guia", dato.mensaje);
    tarjetas(ids);
    chips(dato.chips || []);
    if (dato.handoff || dato.borrador) {
      borradorPendiente = dato.borrador;
      vistaWhatsapp();
    }
    guardar();
  }

  function abrir(tema) {
    previo = document.activeElement;
    abierto = true;
    panel.hidden = false;
    lanzador.setAttribute("aria-expanded", "true");
    document.body.classList.add("asistente-abierto");
    if (window.matchMedia("(max-width: 899px)").matches) panel.setAttribute("aria-modal", "true");
    if (!hilo.length) saludar(tema || "");
    else pintarHilo();
    input.focus();
  }
  function cerrar() {
    abierto = false;
    panel.hidden = true;
    lanzador.setAttribute("aria-expanded", "false");
    panel.setAttribute("aria-modal", "false");
    document.body.classList.remove("asistente-abierto");
    if (previo && previo.focus) previo.focus();
  }
  function reiniciar() {
    if (hilo.length && !window.confirm("¿Empezamos de nuevo? Se borra esta conversación.")) return;
    estado = {};
    hilo = [];
    borradorPendiente = "";
    turno += 1;
    if (pedidoActual) pedidoActual.abort();
    try { sessionStorage.removeItem(CLAVE); } catch (err) {}
    log.innerHTML = "";
    saludar("");
  }

  function microfono() {
    var boton = raiz.querySelector(".asistente-mic");
    var Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!boton || !Reconocimiento) {
      if (boton) boton.hidden = true;
      return;
    }
    var rec = null;
    var envie = false;
    var aviso = "";
    function soltar() {
      rec = null;
      envie = false;
      boton.classList.remove("is-on");
      boton.setAttribute("aria-pressed", "false");
      input.placeholder = aviso || "Escribí lo que estás buscando";
      aviso = "";
    }
    boton.addEventListener("click", function () {
      if (!abierto) abrir("");
      if (rec) {
        rec.stop();
        return;
      }
      rec = new Reconocimiento();
      rec.lang = "es-UY";
      rec.interimResults = true;
      rec.continuous = false;
      envie = false;
      boton.classList.add("is-on");
      boton.setAttribute("aria-pressed", "true");
      input.placeholder = "Te escucho…";
      rec.onresult = function (evento) {
        var texto = "";
        var listo = false;
        for (var i = 0; i < evento.results.length; i++) {
          texto += evento.results[i][0].transcript;
          if (evento.results[i].isFinal) listo = true;
        }
        input.value = texto.replace(/\s+/g, " ").trim().slice(0, 400);
        if (listo && input.value && !envie) {
          envie = true;
          enviar(input.value);
        }
      };
      rec.onerror = function (evento) {
        if (evento.error === "not-allowed") aviso = "El micrófono no tiene permiso. Podés escribir.";
      };
      rec.onend = soltar;
      try { rec.start(); } catch (err) { soltar(); }
    });
  }

  microfono();
  lanzador.addEventListener("click", function () { abierto ? cerrar() : abrir(""); });
  raiz.querySelector('[data-acc="x"]').addEventListener("click", cerrar);
  raiz.querySelector('[data-acc="minus"]').addEventListener("click", cerrar);
  raiz.querySelector('[data-acc="restart"]').addEventListener("click", reiniciar);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!input.value.trim()) return;
    enviar(input.value);
  });
  input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      if (input.value.trim()) form.requestSubmit();
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && abierto) cerrar();
  });

  window.BQD = window.BQD || {};
  window.BQD.abrirGuia = function (opciones) {
    opciones = opciones || {};
    if (opciones.id) estado.pieza = opciones.id;
    if (!hilo.length) saludar(opciones.tema || "");
    abrir(opciones.tema || "");
  };

  var lanzar = document.getElementById("abrir-guia");
  if (lanzar) lanzar.addEventListener("click", function () { window.BQD.abrirGuia({ tema: "experiencias" }); });
  document.querySelectorAll("[data-guia]").forEach(function (el) {
    el.addEventListener("click", function (ev) {
      ev.preventDefault();
      window.BQD.abrirGuia({ tema: el.getAttribute("data-guia"), id: el.getAttribute("data-guia-id") || "" });
    });
  });
  var fichaGuia = document.getElementById("ficha-guia");
  if (fichaGuia) fichaGuia.addEventListener("click", function () {
    window.BQD.abrirGuia({ tema: "producto", id: window.BQD.piezaAbierta || "" });
  });

  leer();
  notaModo();
})();
