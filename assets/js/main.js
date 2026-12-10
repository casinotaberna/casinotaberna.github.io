/* =========================================================
   Casino Taberna · comportamiento de la página
   Sin librerías. Todo es opcional: sin JS la web se ve igual.
   ========================================================= */
(function () {
  'use strict';

  /* Idioma de la página: los textos que escribe este archivo van en español o en inglés */
  var EN = document.documentElement.lang === 'en';
  var T = EN ? {
    abierto: 'Open now, until ', cerrado: 'Closed now', hoyCerrado: 'Closed today', abre: 'Closed now. Opens today at ',
    ampliar: 'Enlarge photo: ', mapa: 'Map of the area around Casino Taberna', creditos: ['Map: © ', 'OpenStreetMap', ' contributors']
  } : {
    abierto: 'Abierto ahora, hasta las ', cerrado: 'Cerrado ahora', hoyCerrado: 'Hoy cerrado', abre: 'Cerrado ahora. Hoy abre a las ',
    ampliar: 'Ampliar foto: ', mapa: 'Mapa de la zona de Casino Taberna', creditos: ['Mapa: © colaboradores de ', 'OpenStreetMap', '']
  };

  /* Seguridad: el visor y el mapa solo cargan direcciones que esperamos.
     Así, aunque alguien cambiara un atributo del HTML, no se cargaría nada de fuera. */
  var FOTO_PROPIA = /^assets\/img\/[a-z0-9-]+\.(jpg|webp)$/;
  var MAPA_OSM = /^https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?[\w%.,=&-]+$/;

  /* ---- Horario: el mismo que en la tabla de index.html ----
     Clave: día de la semana (0 domingo … 6 sábado).
     Cada tramo en minutos desde medianoche. null = no se sabe. */
  var HORARIO = {
    0: [[9 * 60, 17 * 60]],
    1: [],
    2: null, // martes: por confirmar con el local
    3: [[13 * 60, 17 * 60]],
    4: [[13 * 60, 17 * 60], [21 * 60, 23 * 60]],
    5: [[13 * 60, 17 * 60], [21 * 60, 23 * 60]],
    6: [[13 * 60, 17 * 60], [21 * 60, 23 * 60]]
  };

  /* Hora actual en Écija (zona Europe/Madrid), aunque el visitante esté fuera */
  function ahoraEnEcija() {
    var partes = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    var dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var d = {}, i;
    for (i = 0; i < partes.length; i++) d[partes[i].type] = partes[i].value;
    return { dia: dias[d.weekday], min: (parseInt(d.hour, 10) % 24) * 60 + parseInt(d.minute, 10) };
  }

  function horaTexto(m) { return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); }

  /* Marca el día de hoy en la tabla y escribe si está abierto */
  function pintarHorario() {
    var ahora = ahoraEnEcija();
    var fila = document.querySelector('.horario tr[data-dia="' + ahora.dia + '"]');
    if (fila) fila.classList.add('hoy');

    var estado = document.getElementById('estado');
    var tramos = HORARIO[ahora.dia];
    if (tramos === null) return; // si no sabemos el horario de hoy, no decimos nada

    // Sin tramos hoy: "Hoy cerrado". Con tramos ya pasados: "Cerrado ahora".
    var texto = tramos.length ? T.cerrado : T.hoyCerrado, abierto = false, i;
    for (i = 0; i < tramos.length; i++) {
      if (ahora.min >= tramos[i][0] && ahora.min < tramos[i][1]) {
        texto = T.abierto + horaTexto(tramos[i][1]);
        abierto = true;
        break;
      }
      if (ahora.min < tramos[i][0]) { texto = T.abre + horaTexto(tramos[i][0]); break; }
    }
    if (!estado) return;
    estado.textContent = texto;
    estado.classList.toggle('abierto', abierto);
    estado.hidden = false;

    // Lo mismo, más corto, en la portada
    var enPortada = document.getElementById('estado-portada');
    if (enPortada) {
      enPortada.querySelector('span').textContent = texto.replace(/, (hasta|until)/, ' · $1').replace('. Hoy abre', ' · hoy abre').replace('. Opens today', ' · opens today');
      enPortada.classList.toggle('abierto', abierto);
      enPortada.hidden = false;
    }
  }

  /* ---- Menú: botón en móvil y nombre visible al bajar ---- */
  var menu = document.querySelector('.menu');
  var boton = document.querySelector('.menu__boton');
  if (boton) {
    boton.addEventListener('click', function () {
      var abierto = menu.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    menu.querySelectorAll('ul a').forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('abierto');
        boton.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---- Al bajar: menú "fijo", botón de llamada y apartado activo ---- */
  var portada = document.querySelector('.portada');
  var llamar = document.querySelector('.llamar-fijo');
  // Zona con botones de reserva: en la portada, "Horario y reservas"; en la carta, el bloque final
  var horario = document.getElementById('horario') || document.getElementById('reservar');
  var horarioVisible = false;
  if ('IntersectionObserver' in window) {
    if (portada) {
      new IntersectionObserver(function (e) {
        var fuera = !e[0].isIntersecting;
        menu.classList.toggle('fijo', fuera);
        if (llamar) llamar.classList.toggle('visible', fuera && !horarioVisible);
      }, { threshold: 0.15 }).observe(portada);
    } else if (llamar) {
      llamar.classList.add('visible'); // páginas sin portada (la carta): botón a mano desde el principio
    }

    // El botón fijo se esconde en la sección de reservas, donde ya hay botón
    if (horario) {
      new IntersectionObserver(function (e) {
        horarioVisible = e[0].isIntersecting;
        if (llamar) llamar.classList.toggle('visible', !horarioVisible && menu.classList.contains('fijo'));
      }).observe(horario);
    }

    // Apartado activo en el menú
    var enlaces = {};
    menu.querySelectorAll('ul a[href^="#"]').forEach(function (a) { enlaces[a.getAttribute('href').slice(1)] = a; });
    var vigia = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && enlaces[e.target.id]) {
          Object.keys(enlaces).forEach(function (k) { enlaces[k].classList.remove('activo'); });
          enlaces[e.target.id].classList.add('activo');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { vigia.observe(s); });

    // Entrada suave de los bloques
    var aparecer = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); aparecer.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.aparece').forEach(function (el) { aparecer.observe(el); });
  } else {
    document.querySelectorAll('.aparece').forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---- Visor de fotos de la galería ----
     Sin JS, cada foto abre la imagen grande. Con JS, se abre el visor:
     flechas del teclado, Esc para cerrar y deslizar el dedo en móvil. */
  var visor = document.querySelector('.visor');
  var fotos = Array.prototype.slice.call(document.querySelectorAll('.galeria .ampliar'));
  if (visor && fotos.length && typeof visor.showModal === 'function') {
    var vImg = visor.querySelector('img');
    var vWebp = visor.querySelector('source');
    var vPie = visor.querySelector('figcaption');
    var vCuenta = visor.querySelector('.visor__cuenta');
    var actual = 0;
    var origen = null; // enlace que abrió el visor, para devolverle el foco

    function mostrar(i) {
      actual = (i + fotos.length) % fotos.length;
      var a = fotos[actual];
      var miniatura = a.querySelector('img');
      var pie = a.parentNode.querySelector('figcaption');
      var webp = a.getAttribute('data-webp') || '';
      var jpg = a.getAttribute('href') || '';
      if (!FOTO_PROPIA.test(jpg)) return;
      vWebp.srcset = FOTO_PROPIA.test(webp) ? webp : '';
      vImg.src = jpg;
      vImg.alt = miniatura ? miniatura.alt : '';
      vPie.textContent = pie ? pie.textContent : '';
      vCuenta.textContent = (actual + 1) + ' / ' + fotos.length;
    }

    fotos.forEach(function (a, i) {
      var miniatura = a.querySelector('img');
      if (miniatura) a.setAttribute('aria-label', T.ampliar + miniatura.alt);
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        origen = a;
        mostrar(i);
        visor.showModal();
        document.body.style.overflow = 'hidden';
      });
    });

    visor.querySelector('.visor__cerrar').addEventListener('click', function () { visor.close(); });
    visor.querySelector('.visor__flecha--ant').addEventListener('click', function () { mostrar(actual - 1); });
    visor.querySelector('.visor__flecha--sig').addEventListener('click', function () { mostrar(actual + 1); });
    visor.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') mostrar(actual - 1);
      if (ev.key === 'ArrowRight') mostrar(actual + 1);
    });
    // Clic en el fondo oscuro (fuera de la foto y los botones) cierra
    visor.addEventListener('click', function (ev) {
      if (ev.target === visor || ev.target.classList.contains('visor__marco')) visor.close();
    });
    visor.addEventListener('close', function () {
      document.body.style.overflow = '';
      if (origen) origen.focus();
    });

    // Deslizar en móvil
    var x0 = null;
    visor.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    visor.addEventListener('touchend', function (ev) {
      if (x0 === null) return;
      var dx = ev.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });
  }

  /* ---- Mapa: se carga al pulsar, no antes ---- */
  var cargar = document.querySelector('.mapa__cargar');
  if (cargar) {
    cargar.addEventListener('click', function (ev) {
      var url = cargar.getAttribute('data-embed') || '';
      if (!MAPA_OSM.test(url)) return; // si no es el mapa esperado, el enlace abre OpenStreetMap normal
      ev.preventDefault();
      var marco = document.createElement('iframe');
      marco.src = url;
      marco.title = T.mapa;
      marco.loading = 'lazy';
      marco.referrerPolicy = 'no-referrer';
      // El mapa va aislado: puede funcionar, pero no puede cambiar ni redirigir esta página
      marco.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
      var caja = document.getElementById('mapa');
      caja.replaceChildren();
      caja.appendChild(marco);
      var pie = document.createElement('p');
      pie.className = 'mapa__creditos';
      var enlace = document.createElement('a');
      enlace.href = 'https://www.openstreetmap.org/copyright';
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      enlace.textContent = T.creditos[1];
      pie.append(T.creditos[0], enlace, T.creditos[2]);
      caja.appendChild(pie);
    });
  }

  /* ---- Año del pie ---- */
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();

  pintarHorario();
})();
