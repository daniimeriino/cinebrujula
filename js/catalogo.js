
$(function () {
  let peliculas = [];

  const filtros = CB.leerSesion(CB.claves.filtros, { texto: "", genero: "Todos", orden: "nota" });

  const $rejilla = $("#rejilla-peliculas");
  const $contador = $("#contador-resultados");

  CB.cargarPeliculas()
    .done(function (datos) {
      peliculas = datos;
      $("#estado-carga").hide();
      pintarCifras();
      pintarDestacadas();
      crearBotonesGenero();
      $("#buscador").val(filtros.texto);
      $("#ordenar").val(filtros.orden);
      aplicarFiltros();
    })
    .fail(function () {
      $("#estado-carga").html(CB.htmlErrorCarga());
      $contador.text("");
    });

  pintarRecientes();

  function pintarCifras() {
    const generos = obtenerGeneros();
    let suma = 0;
    for (const p of peliculas) {
      suma += p.nota;
    }
    const media = suma / peliculas.length;

    contarHasta("peliculas", peliculas.length, Math.round);
    contarHasta("generos", generos.length, Math.round);
    contarHasta("media", media, CB.formatoNota);
  }

  function contarHasta(nombre, valor, formato) {
    // Anima un número de 0 al valor final
    $({ n: 0 }).animate({ n: valor }, {
      duration: 1200,
      step: function (n) {
        $("[data-cifra='" + nombre + "']").text(formato(n));
      }
    });
  }

  function obtenerGeneros() {
    const conjunto = new Set();
    peliculas.forEach(function (p) {
      p.generos.forEach((g) => conjunto.add(g));
    });
    return Array.from(conjunto).sort((a, b) => a.localeCompare(b, "es"));
  }

  function pintarDestacadas() {
    const destacadas = peliculas.filter((p) => p.destacada);
    let html = "";
    $.each(destacadas, function (indice, p) {
      html +=
        '<a class="destacada" href="pelicula.html?id=' + p.id + '">' +
          '<img class="destacada-fondo" src="' + p.cartel + '" alt="" loading="lazy">' +
          '<img src="' + p.cartel + '" alt="" width="400" height="600" loading="lazy">' +
          '<div class="destacada-info">' +
            '<p class="meta">★ ' + CB.formatoNota(p.nota) + " · " + p.generos.join(" / ") + "</p>" +
            "<h3>" + CB.escapar(p.titulo) + "</h3>" +
            '<p class="sinopsis">' + CB.escapar(p.sinopsis) + "</p>" +
            '<p class="mt-auto"><strong>' + p.anio + "</strong> · " + CB.escapar(p.director) + "</p>" +
          "</div>" +
        "</a>";
    });
    $("#destacadas").html(html);
  }

  function crearBotonesGenero() {
    const $contenedor = $("#filtros-genero");
    const generos = ["Todos"].concat(obtenerGeneros());

    generos.forEach(function (genero) {
      const $boton = $('<button type="button" class="btn btn-chip"></button>')
        .text(genero)
        .attr("data-genero", genero)
        .attr("aria-pressed", genero === filtros.genero);
      if (genero === filtros.genero) {
        $boton.addClass("activo");
      }
      $contenedor.append($boton);
    });

    $contenedor.on("click", ".btn-chip", function () {
      $contenedor.find(".btn-chip").removeClass("activo").attr("aria-pressed", "false");
      $(this).addClass("activo").attr("aria-pressed", "true");
      filtros.genero = $(this).data("genero");
      aplicarFiltros();
    });
  }

  $("#buscador").on("input", function () {
    filtros.texto = $(this).val();
    aplicarFiltros();
  });

  $("#ordenar").on("change", function () {
    filtros.orden = $(this).val();
    aplicarFiltros();
  });

  $("#limpiar-filtros").on("click", function () {
    filtros.texto = "";
    filtros.genero = "Todos";
    $("#buscador").val("");
    $("#filtros-genero .btn-chip").removeClass("activo").attr("aria-pressed", "false")
      .filter("[data-genero='Todos']").addClass("activo").attr("aria-pressed", "true");
    aplicarFiltros();
  });

  function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); // quita tildes
  }

  function aplicarFiltros() {
    const texto = normalizar(filtros.texto.trim());

    let resultado = peliculas.filter(function (p) {
      const coincideGenero = filtros.genero === "Todos" || p.generos.includes(filtros.genero);
      const textoPelicula = normalizar([p.titulo, p.tituloOriginal, p.director, p.reparto.join(" ")].join(" "));
      const coincideTexto = texto === "" || textoPelicula.includes(texto);
      return coincideGenero && coincideTexto;
    });

    switch (filtros.orden) {
      case "anio-desc":
        resultado.sort((a, b) => b.anio - a.anio);
        break;
      case "anio-asc":
        resultado.sort((a, b) => a.anio - b.anio);
        break;
      case "titulo":
        resultado.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
        break;
      case "duracion":
        resultado.sort((a, b) => a.duracion - b.duracion);
        break;
      default:
        resultado.sort((a, b) => b.nota - a.nota);
    }

    let html = "";
    for (const p of resultado) {
      html += CB.tarjetaHTML(p);
    }
    $rejilla.hide().html(html).fadeIn(250);
    CB.pintarBotones();

    $("#sin-resultados").prop("hidden", resultado.length > 0);
    $contador.text(
      resultado.length === peliculas.length
        ? "Mostrando las " + peliculas.length + " películas"
        : "Mostrando " + resultado.length + " de " + peliculas.length + " películas"
    );

    CB.guardarSesion(CB.claves.filtros, filtros);
  }

  function pintarRecientes() {
    const recientes = CB.leer(CB.claves.recientes, []);
    if (!CB.historialPermitido() || recientes.length === 0) {
      $("#seccion-recientes").prop("hidden", true);
      return;
    }
    let html = "";
    recientes.forEach(function (r) {
      html +=
        '<li><a href="pelicula.html?id=' + r.id + '">' +
          '<img src="' + r.cartel + '" alt="" width="34" height="34">' + CB.escapar(r.titulo) +
        "</a></li>";
    });
    $("#lista-recientes").html(html);
    $("#seccion-recientes").prop("hidden", false).show();
  }

  $("#borrar-recientes").on("click", function () {
    localStorage.removeItem(CB.claves.recientes);
    $("#seccion-recientes").slideUp(300);
    CB.aviso("Historial borrado");
  });

  $(document).on("cb:cookiesCambiadas", pintarRecientes);
});
