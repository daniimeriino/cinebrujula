/* ==========================================================================
   CineBrújula — main.js
   Código común a todas las páginas:
     - Objeto CB con funciones reutilizables (datos, listas, cookies, tarjetas).
     - Menú, aviso de cookies, botón "volver arriba", avisos y contador de Mi lista.
   ========================================================================== */

// Objeto global con las utilidades de la web (variable compuesta con funciones)
const CB = {
  // Claves que usamos en localStorage / sessionStorage
  claves: {
    favoritas: "cb_favoritas",
    pendientes: "cb_pendientes",
    valoraciones: "cb_valoraciones",
    recientes: "cb_recientes",
    filtros: "cb_filtros",
    recomendador: "cb_recomendador"
  },

  // Guardamos los datos en memoria para no pedir el JSON dos veces en la misma página
  datosPeliculas: null,

  /* ---------- Carga de datos con AJAX (jQuery) ---------- */

  // Devuelve una promesa con el array de películas leído de data/peliculas.json
  cargarPeliculas: function () {
    const deferred = $.Deferred();

    if (CB.datosPeliculas !== null) {
      deferred.resolve(CB.datosPeliculas);
      return deferred.promise();
    }

    $.ajax({
      url: "data/peliculas.json",
      type: "GET",
      dataType: "json",
      beforeSend: function () {
        console.log("CineBrújula: pidiendo data/peliculas.json…");
      },
      success: function (datos) {
        CB.datosPeliculas = datos.peliculas;
        deferred.resolve(CB.datosPeliculas);
      },
      error: function (xhr, estado) {
        console.error("Error al cargar las películas:", estado);
        deferred.reject(estado);
      },
      complete: function () {
        console.log("CineBrújula: petición AJAX finalizada");
      }
    });

    return deferred.promise();
  },

  // Busca una película por su id dentro de un array
  buscarPorId: function (peliculas, id) {
    for (const pelicula of peliculas) {
      if (pelicula.id === id) {
        return pelicula;
      }
    }
    return null;
  },

  // Mensaje de error que se muestra si no se puede leer el JSON
  htmlErrorCarga: function () {
    let ayuda = "Inténtalo de nuevo en unos segundos.";
    if (window.location.protocol === "file:") {
      ayuda = "Has abierto la página directamente como archivo. Los navegadores bloquean la lectura de archivos JSON en ese caso: " +
        "ábrela con un servidor local (por ejemplo, la extensión Live Server de Visual Studio Code) o desde GitHub Pages.";
    }
    return '<div class="aviso-error"><strong>No hemos podido cargar los datos.</strong><p class="mb-0 mt-2">' + ayuda + "</p></div>";
  },

  /* ---------- localStorage: lectura y escritura con JSON ---------- */

  leer: function (clave, valorPorDefecto) {
    try {
      const texto = localStorage.getItem(clave);
      return texto === null ? valorPorDefecto : JSON.parse(texto);
    } catch (e) {
      return valorPorDefecto; // por ejemplo, si el navegador bloquea el almacenamiento
    }
  },

  guardar: function (clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (e) {
      console.warn("No se ha podido guardar en localStorage", e);
    }
  },

  // sessionStorage: igual que localStorage, pero se borra al cerrar la pestaña
  leerSesion: function (clave, valorPorDefecto) {
    try {
      const texto = sessionStorage.getItem(clave);
      return texto === null ? valorPorDefecto : JSON.parse(texto);
    } catch (e) {
      return valorPorDefecto;
    }
  },

  guardarSesion: function (clave, valor) {
    try {
      sessionStorage.setItem(clave, JSON.stringify(valor));
    } catch (e) {
      console.warn("No se ha podido guardar en sessionStorage", e);
    }
  },

  /* ---------- Listas: favoritas y pendientes ---------- */

  estaEnLista: function (lista, id) {
    return CB.leer(CB.claves[lista], []).includes(id);
  },

  // Añade la película si no está y la quita si ya estaba. Devuelve true si queda dentro.
  alternarLista: function (lista, id) {
    let ids = CB.leer(CB.claves[lista], []);
    let queda;
    if (ids.includes(id)) {
      ids = ids.filter((otroId) => otroId !== id);
      queda = false;
    } else {
      ids.push(id);
      queda = true;
    }
    CB.guardar(CB.claves[lista], ids);
    CB.actualizarContador(true);
    return queda;
  },

  // Número total de películas distintas en Mi lista (badge del menú)
  actualizarContador: function (animar) {
    const favoritas = CB.leer(CB.claves.favoritas, []);
    const pendientes = CB.leer(CB.claves.pendientes, []);
    const total = new Set(favoritas.concat(pendientes)).size;
    const $contador = $("#contador-lista");
    $contador.text(total);
    if (animar) {
      $contador.removeClass("salto");
      void $contador[0].offsetWidth; // reinicia la animación CSS
      $contador.addClass("salto");
    }
  },

  // Sincroniza el aspecto de todos los botones de favorita/pendiente que haya en la página
  pintarBotones: function () {
    $(".btn-fav").each(function () {
      const activo = CB.estaEnLista("favoritas", Number($(this).data("id")));
      $(this).toggleClass("activo", activo).attr("aria-pressed", activo);
      $(this).attr("title", activo ? "Quitar de favoritas" : "Añadir a favoritas");
      $(this).find(".texto").text(activo ? "En favoritas" : "Añadir a favoritas");
    });
    $(".btn-pend").each(function () {
      const activo = CB.estaEnLista("pendientes", Number($(this).data("id")));
      $(this).toggleClass("activo", activo).attr("aria-pressed", activo);
      $(this).attr("title", activo ? "Quitar de pendientes" : "Ver más tarde");
      $(this).find(".texto").text(activo ? "En pendientes" : "Ver más tarde");
    });
  },

  /* ---------- Cookies ---------- */

  setCookie: function (nombre, valor, dias) {
    const caduca = dias * 24 * 60 * 60; // en segundos
    document.cookie = nombre + "=" + encodeURIComponent(valor) + "; max-age=" + caduca + "; path=/; SameSite=Lax";
  },

  getCookie: function (nombre) {
    const partes = document.cookie.split("; ");
    for (const parte of partes) {
      const [clave, valor] = parte.split("=");
      if (clave === nombre) {
        return decodeURIComponent(valor);
      }
    }
    return null;
  },

  // Solo guardamos el historial de "vistas recientemente" si se aceptaron todas las cookies
  historialPermitido: function () {
    return CB.getCookie("cb_cookies") === "todas";
  },

  /* ---------- Utilidades de formato ---------- */

  formatoDuracion: function (minutos) {
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    return horas > 0 ? horas + " h " + resto + " min" : resto + " min";
  },

  // Nota con coma decimal, como se escribe en español (9.4 -> "9,4")
  formatoNota: function (nota) {
    return nota.toFixed(1).replace(".", ",");
  },

  // Evita que un texto se interprete como HTML al insertarlo en la página
  escapar: function (texto) {
    return $("<div>").text(texto).html();
  },

  /* ---------- Plantillas HTML reutilizables ---------- */

  // Tarjeta de película para las rejillas (catálogo, similares, favoritas)
  tarjetaHTML: function (p, columnas) {
    const clases = columnas || "col-6 col-md-4 col-lg-3";
    const enlace = "pelicula.html?id=" + p.id;
    let generos = "";
    for (const genero of p.generos) {
      generos += '<span class="etiqueta-genero">' + genero + "</span>";
    }
    return (
      '<article class="' + clases + ' columna-tarjeta" data-id="' + p.id + '">' +
        '<div class="tarjeta">' +
          '<a class="tarjeta-imagen" href="' + enlace + '" tabindex="-1" aria-hidden="true">' +
            '<img src="' + p.cartel + '" alt="" width="400" height="600" loading="lazy">' +
            '<span class="tarjeta-nota">★ ' + CB.formatoNota(p.nota) + "</span>" +
          "</a>" +
          '<div class="acciones-tarjeta">' +
            '<button type="button" class="btn-icono btn-fav" data-id="' + p.id + '" aria-pressed="false" title="Añadir a favoritas">' +
              '<span class="material-symbols-outlined" aria-hidden="true">favorite</span><span class="visually-hidden">Favorita: ' + CB.escapar(p.titulo) + "</span></button>" +
            '<button type="button" class="btn-icono btn-pend" data-id="' + p.id + '" aria-pressed="false" title="Ver más tarde">' +
              '<span class="material-symbols-outlined" aria-hidden="true">schedule</span><span class="visually-hidden">Pendiente: ' + CB.escapar(p.titulo) + "</span></button>" +
          "</div>" +
          '<div class="tarjeta-cuerpo">' +
            '<h3><a href="' + enlace + '">' + CB.escapar(p.titulo) + "</a></h3>" +
            '<p class="meta">' + p.anio + " · " + CB.formatoDuracion(p.duracion) + "</p>" +
            generos +
          "</div>" +
        "</div>" +
      "</article>"
    );
  },

  /* ---------- Avisos breves (toasts) ---------- */

  aviso: function (texto) {
    const $aviso = $('<div class="aviso" role="status"></div>').text(texto);
    $("#avisos").append($aviso);
    $aviso.fadeIn(200).delay(2200).fadeOut(400, function () {
      $(this).remove();
    });
  }
};

/* ==========================================================================
   Comportamiento común: se ejecuta cuando el DOM está listo
   ========================================================================== */
$(function () {
  // Si el usuario pide menos movimiento en su sistema, desactivamos las animaciones de jQuery
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  $.fx.off = menosMovimiento;

  // Año actual en el pie de página
  $(".anio-actual").text(new Date().getFullYear());

  // Contador de Mi lista en el menú
  CB.actualizarContador(false);

  // Sombra en la cabecera y botón "volver arriba" según el scroll
  const $cabecera = $(".cabecera-sitio");
  const $volver = $("#volver-arriba");
  $(window).on("scroll", function () {
    const desplazamiento = $(this).scrollTop();
    $cabecera.toggleClass("con-sombra", desplazamiento > 10);
    if (desplazamiento > 500) {
      $volver.stop(true, true).fadeIn(200);
    } else {
      $volver.stop(true, true).fadeOut(200);
    }
  });

  $volver.on("click", function () {
    $("html, body").animate({ scrollTop: 0 }, 500);
  });

  // En móvil, cerrar el menú hamburguesa al pulsar un enlace interno (p. ej., #catalogo)
  $(".navbar .nav-link").on("click", function () {
    const menu = document.getElementById("menu-principal");
    if ($(menu).hasClass("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
  });

  // Botones de favorita y pendiente: delegación de eventos porque muchas tarjetas
  // se crean dinámicamente después de cargar el JSON
  $(document).on("click", ".btn-fav", function () {
    const id = Number($(this).data("id"));
    const queda = CB.alternarLista("favoritas", id);
    CB.pintarBotones();
    CB.aviso(queda ? "Añadida a favoritas" : "Quitada de favoritas");
    $(document).trigger("cb:listaCambiada");
  });

  $(document).on("click", ".btn-pend", function () {
    const id = Number($(this).data("id"));
    const queda = CB.alternarLista("pendientes", id);
    CB.pintarBotones();
    CB.aviso(queda ? "Guardada para ver más tarde" : "Quitada de pendientes");
    $(document).trigger("cb:listaCambiada");
  });

  // Efecto al pasar el ratón por una tarjeta (mouseenter / mouseleave)
  $(document).on("mouseenter", ".columna-tarjeta", function () {
    $(this).find(".tarjeta").addClass("resaltada");
  });
  $(document).on("mouseleave", ".columna-tarjeta", function () {
    $(this).find(".tarjeta").removeClass("resaltada");
  });

  /* ---------- Efectos visuales (el movimiento en sí está en el CSS) ---------- */

  // Tarjetas: pasamos al CSS la posición del ratón (de 0 a 1) para el brillo y la inclinación
  $(document).on("mousemove", ".columna-tarjeta, .destacada, .pasos li", function (evento) {
    const caja = this.getBoundingClientRect();
    this.style.setProperty("--x", (evento.clientX - caja.left) / caja.width);
    this.style.setProperty("--y", (evento.clientY - caja.top) / caja.height);
  });

  // Brújula de la portada: la aguja apunta hacia el ratón
  const $aguja = $(".brujula-aguja");
  let giro = 0;
  if ($aguja.length > 0 && !menosMovimiento) {
    $(document).on("mousemove", function (evento) {
      const caja = $(".brujula svg")[0].getBoundingClientRect();
      const dx = evento.clientX - (caja.left + caja.width / 2);
      const dy = evento.clientY - (caja.top + caja.height / 2);
      const angulo = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      // Diferencia entre -180 y 180 grados, para que gire siempre por el camino más corto
      giro += (((angulo - giro) % 360) + 540) % 360 - 180;
      $aguja.css("--giro", giro + "deg");
    });
  }

  // Los bloques aparecen suavemente la primera vez que entran en pantalla
  if (!menosMovimiento) {
    const observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          $(entrada.target).addClass("visible");
          observador.unobserve(entrada.target);
        }
      });
    });
    $(".seccion-cabecera, .controles-catalogo, .pasos li, .tarjeta-panel").addClass("revelar").each(function () {
      observador.observe(this);
    });
  }

  /* ---------- Aviso de cookies ---------- */
  const $avisoCookies = $("#aviso-cookies");

  if (CB.getCookie("cb_cookies") === null) {
    $avisoCookies.prop("hidden", false).hide().slideDown(300);
  }

  $avisoCookies.find("[data-cookies]").on("click", function () {
    const eleccion = $(this).data("cookies"); // "todas" o "necesarias"
    CB.setCookie("cb_cookies", eleccion, 365);
    if (eleccion === "necesarias") {
      localStorage.removeItem(CB.claves.recientes); // borramos el historial opcional
    }
    $avisoCookies.slideUp(300);
    CB.aviso(eleccion === "todas" ? "Preferencias guardadas: todas las cookies" : "Preferencias guardadas: solo las necesarias");
    $(document).trigger("cb:cookiesCambiadas");
  });

  // Enlaces "Configurar cookies": vuelven a mostrar el aviso
  $(".abrir-cookies").on("click", function (evento) {
    evento.preventDefault();
    $avisoCookies.prop("hidden", false).hide().slideDown(300);
  });

  // Tooltips de jQuery UI para los elementos con atributo title.
  // Bootstrap también define $.fn.tooltip y lo sobrescribe, así que registramos el
  // widget de jQuery UI con otro nombre ("uitooltip") mediante $.widget.bridge.
  $.widget.bridge("uitooltip", $.ui.tooltip);
  $(document).uitooltip({
    items: ".btn-icono[title], .nota-circulo[title], .con-tooltip[title]",
    position: { my: "center bottom-10", at: "center top" },
    show: { duration: 150 },
    hide: { duration: 100 }
  });
});
