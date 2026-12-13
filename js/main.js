
const CB = {
  claves: {
    favoritas: "cb_favoritas",
    pendientes: "cb_pendientes",
    valoraciones: "cb_valoraciones",
    recientes: "cb_recientes",
    filtros: "cb_filtros",
    recomendador: "cb_recomendador"
  },

  datosPeliculas: null,

  cargarPeliculas: function () {
    const deferred = $.Deferred(); // promesa de jQuery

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

  buscarPorId: function (peliculas, id) {
    for (const pelicula of peliculas) {
      if (pelicula.id === id) {
        return pelicula;
      }
    }
    return null;
  },

  htmlErrorCarga: function () {
    let ayuda = "Inténtalo de nuevo en unos segundos.";
    if (window.location.protocol === "file:") {
      ayuda = "Has abierto la página directamente como archivo. Los navegadores bloquean la lectura de archivos JSON en ese caso: " +
        "ábrela con un servidor local (por ejemplo, la extensión Live Server de Visual Studio Code) o desde GitHub Pages.";
    }
    return '<div class="aviso-error"><strong>No hemos podido cargar los datos.</strong><p class="mb-0 mt-2">' + ayuda + "</p></div>";
  },

  leer: function (clave, valorPorDefecto) {
    try {
      const texto = localStorage.getItem(clave);
      return texto === null ? valorPorDefecto : JSON.parse(texto);
    } catch (e) {
      return valorPorDefecto;
    }
  },

  guardar: function (clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (e) {
      console.warn("No se ha podido guardar en localStorage", e);
    }
  },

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

  estaEnLista: function (lista, id) {
    return CB.leer(CB.claves[lista], []).includes(id);
  },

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

  setCookie: function (nombre, valor, dias) {
    const caduca = dias * 24 * 60 * 60;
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

  historialPermitido: function () {
    return CB.getCookie("cb_cookies") === "todas";
  },

  formatoDuracion: function (minutos) {
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    return horas > 0 ? horas + " h " + resto + " min" : resto + " min";
  },

  formatoNota: function (nota) {
    return nota.toFixed(1).replace(".", ",");
  },

  escapar: function (texto) {
    return $("<div>").text(texto).html();
  },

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

  aviso: function (texto) {
    const $aviso = $('<div class="aviso" role="status"></div>').text(texto);
    $("#avisos").append($aviso);
    $aviso.fadeIn(200).delay(2200).fadeOut(400, function () {
      $(this).remove();
    });
  }
};

$(function () {
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches; // accesibilidad
  $.fx.off = menosMovimiento;

  $(".anio-actual").text(new Date().getFullYear());

  CB.actualizarContador(false);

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

  $(".navbar .nav-link").on("click", function () {
    const menu = document.getElementById("menu-principal");
    if ($(menu).hasClass("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
  });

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

  $(document).on("mouseenter", ".columna-tarjeta", function () {
    $(this).find(".tarjeta").addClass("resaltada");
  });
  $(document).on("mouseleave", ".columna-tarjeta", function () {
    $(this).find(".tarjeta").removeClass("resaltada");
  });

  $(document).on("mousemove", ".columna-tarjeta, .destacada, .pasos li", function (evento) {
    const caja = this.getBoundingClientRect();
    // Posición del ratón (0-1) para el brillo en CSS
    this.style.setProperty("--x", (evento.clientX - caja.left) / caja.width);
    this.style.setProperty("--y", (evento.clientY - caja.top) / caja.height);
  });

  const $aguja = $(".brujula-aguja");
  let giro = 0;
  if ($aguja.length > 0 && !menosMovimiento) {
    $(document).on("mousemove", function (evento) {
      const caja = $(".brujula svg")[0].getBoundingClientRect();
      const dx = evento.clientX - (caja.left + caja.width / 2);
      const dy = evento.clientY - (caja.top + caja.height / 2);
      const angulo = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      giro += (((angulo - giro) % 360) + 540) % 360 - 180; // camino más corto
      $aguja.css("--giro", giro + "deg");
    });
  }

  if (!menosMovimiento) {
    // Avisa cuando un elemento entra en pantalla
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

  const $avisoCookies = $("#aviso-cookies");

  if (CB.getCookie("cb_cookies") === null) {
    $avisoCookies.prop("hidden", false).hide().slideDown(300);
  }

  $avisoCookies.find("[data-cookies]").on("click", function () {
    const eleccion = $(this).data("cookies"); // "todas" o "necesarias"
    CB.setCookie("cb_cookies", eleccion, 365);
    if (eleccion === "necesarias") {
      localStorage.removeItem(CB.claves.recientes);
    }
    $avisoCookies.slideUp(300);
    CB.aviso(eleccion === "todas" ? "Preferencias guardadas: todas las cookies" : "Preferencias guardadas: solo las necesarias");
    $(document).trigger("cb:cookiesCambiadas");
  });

  $(".abrir-cookies").on("click", function (evento) {
    evento.preventDefault();
    $avisoCookies.prop("hidden", false).hide().slideDown(300);
  });

  // Bootstrap también define .tooltip(): renombramos el de jQuery UI
  $.widget.bridge("uitooltip", $.ui.tooltip);
  $(document).uitooltip({
    items: ".btn-icono[title], .nota-circulo[title], .con-tooltip[title]",
    position: { my: "center bottom-10", at: "center top" },
    show: { duration: 150 },
    hide: { duration: 100 }
  });
});
