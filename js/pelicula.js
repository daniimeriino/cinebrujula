
$(function () {
  const parametros = new URLSearchParams(window.location.search); // lee ?id= de la URL
  const id = Number(parametros.get("id"));

  CB.cargarPeliculas()
    .done(function (peliculas) {
      const pelicula = CB.buscarPorId(peliculas, id);
      $("#estado-carga").hide();

      if (pelicula === null) {
        $("#no-encontrada").prop("hidden", false);
        $("#miga-titulo").text("No encontrada");
        document.title = "Película no encontrada | CineBrújula";
        return;
      }

      pintarFicha(pelicula);
      pintarEstrellas(pelicula.id);
      pintarSimilares(peliculas, pelicula);
      guardarReciente(pelicula);
    })
    .fail(function () {
      $("#estado-carga").html(CB.htmlErrorCarga());
    });

  function pintarFicha(p) {
    document.title = p.titulo + " (" + p.anio + ") | CineBrújula";
    $('meta[name="description"]').attr("content", "Ficha de " + p.titulo + ": " + p.sinopsis);

    $("#miga-titulo").text(p.titulo);
    $("#ficha-cartel").attr({ src: p.cartel, alt: "Cartel ilustrado de " + p.titulo });
    $("#contenido").prepend('<div class="ficha-ambiente" aria-hidden="true"><img src="' + p.cartel + '" alt=""></div>');
    $("#ficha-generos").text(p.generos.join(" · "));
    $("#ficha-titulo").text(p.titulo);

    if (p.tituloOriginal !== p.titulo) {
      $("#ficha-original").text("Título original: " + p.tituloOriginal);
    } else {
      $("#ficha-original").remove();
    }

    $("#ficha-meta").html(
      "<li><span class='material-symbols-outlined' aria-hidden='true'>calendar_month</span> " + p.anio + "</li>" +
      "<li><span class='material-symbols-outlined' aria-hidden='true'>schedule</span> " + CB.formatoDuracion(p.duracion) + "</li>" +
      "<li><span class='material-symbols-outlined' aria-hidden='true'>public</span> " + CB.escapar(p.pais) + "</li>"
    );

    $("#ficha-nota")
      .html("<span>" + CB.formatoNota(p.nota) + "</span>")
      .css("--porcentaje", p.nota * 10) // variable CSS del círculo
      .attr("aria-label", "Nota de CineBrújula: " + CB.formatoNota(p.nota) + " sobre 10");

    $("#btn-favorita, #btn-pendiente").attr("data-id", p.id).data("id", p.id);
    CB.pintarBotones();

    if (p.trailer) {
      $("#iframe-trailer").attr({ src: "https://www.youtube-nocookie.com/embed/" + p.trailer, title: "Tráiler de " + p.titulo });
      $("#seccion-trailer").prop("hidden", false);
      $("#btn-trailer").attr({ href: "#seccion-trailer", target: "_self" }).contents().last()[0].textContent = "Ver el tráiler";
    } else {
      const busqueda = encodeURIComponent("tráiler " + p.titulo + " " + p.anio);
      $("#btn-trailer").attr("href", "https://www.youtube.com/results?search_query=" + busqueda);
    }

    $("#ficha-sinopsis").text(p.sinopsis);

    const filas = [
      ["Dirección", p.director],
      ["Año", p.anio],
      ["Duración", p.duracion + " minutos"],
      ["Género", p.generos.join(", ")],
      ["País", p.pais],
      ["Idioma original", p.idioma]
    ];
    let htmlTabla = "";
    filas.forEach(function (fila) {
      htmlTabla += '<tr><th scope="row">' + fila[0] + "</th><td>" + CB.escapar(String(fila[1])) + "</td></tr>";
    });
    $("#ficha-tabla").html(htmlTabla);

    let htmlReparto = "";
    for (const actor of p.reparto) {
      const inicial = actor.charAt(0);
      htmlReparto += '<li><span class="inicial" aria-hidden="true">' + inicial + "</span>" + CB.escapar(actor) + "</li>";
    }
    $("#ficha-reparto").html(htmlReparto);

    $("#ficha").prop("hidden", false).hide().fadeIn(300);
    $("#pestanas-ficha").tabs({ heightStyle: "content" });
  }

  function pintarEstrellas(idPelicula) {
    const $contenedor = $("#estrellas");
    const valoraciones = CB.leer(CB.claves.valoraciones, {});
    let valorActual = valoraciones[idPelicula] || 0;

    for (let i = 1; i <= 5; i++) {
      $contenedor.append(
        '<button type="button" class="estrella" data-valor="' + i + '" role="radio" aria-checked="false" ' +
        'aria-label="' + i + (i === 1 ? " estrella" : " estrellas") + '">' +
        '<span class="material-symbols-outlined" aria-hidden="true">star</span></button>'
      );
    }

    function encender(valor, clase) {
      $contenedor.find(".estrella").each(function () {
        $(this).toggleClass(clase, Number($(this).data("valor")) <= valor);
      });
    }

    function marcarSeleccion() {
      encender(valorActual, "encendida");
      $contenedor.find(".estrella").each(function () {
        $(this).attr("aria-checked", Number($(this).data("valor")) === valorActual);
      });
    }
    marcarSeleccion();

    $contenedor.on("mouseenter", ".estrella", function () {
      encender(Number($(this).data("valor")), "hover");
    });
    $contenedor.on("mouseleave", function () {
      $contenedor.find(".estrella").removeClass("hover");
    });

    $contenedor.on("click", ".estrella", function () {
      const valor = Number($(this).data("valor"));
      const todas = CB.leer(CB.claves.valoraciones, {});
      if (valor === valorActual) {
        valorActual = 0;
        delete todas[idPelicula];
        CB.aviso("Valoración borrada");
      } else {
        valorActual = valor;
        todas[idPelicula] = valor;
        CB.aviso("Has valorado la película con " + valor + (valor === 1 ? " estrella" : " estrellas"));
      }
      CB.guardar(CB.claves.valoraciones, todas);
      marcarSeleccion();
    });
  }

  function pintarSimilares(peliculas, actual) {
    const candidatas = peliculas
      .filter((p) => p.id !== actual.id)
      .map(function (p) {
        const comunes = p.generos.filter((g) => actual.generos.includes(g)).length;
        return { pelicula: p, comunes: comunes };
      })
      .filter((c) => c.comunes > 0)
      .sort((a, b) => b.comunes - a.comunes || b.pelicula.nota - a.pelicula.nota)
      .slice(0, 4);

    if (candidatas.length === 0) {
      return;
    }

    let html = "";
    candidatas.forEach(function (c) {
      html += CB.tarjetaHTML(c.pelicula);
    });
    $("#similares").html(html);
    $("#seccion-similares").prop("hidden", false);
    CB.pintarBotones();
  }

  function guardarReciente(p) {
    if (!CB.historialPermitido()) {
      return;
    }
    let recientes = CB.leer(CB.claves.recientes, []);
    recientes = recientes.filter((r) => r.id !== p.id);
    recientes.unshift({ id: p.id, titulo: p.titulo, cartel: p.cartel });
    CB.guardar(CB.claves.recientes, recientes.slice(0, 8));
  }
});
