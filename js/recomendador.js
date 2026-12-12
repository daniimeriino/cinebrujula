/* ==========================================================================
   CineBrújula — recomendador.js (página recomendador.html)
   En esta página los datos se cargan con fetch() y promesas (JavaScript "vanilla")
   para comparar con el $.ajax de jQuery del resto de la web.
   El formulario se gestiona con jQuery: validación, eventos y animaciones.
   ========================================================================== */

$(function () {
  let peliculas = [];
  const $form = $("#form-recomendador");

  // Textos legibles para explicar por qué se recomienda cada película
  const nombresAnimo = {
    emocionante: "con adrenalina",
    divertida: "divertida",
    emotiva: "emotiva",
    romantica: "romántica",
    inquietante: "inquietante",
    reflexiva: "reflexiva",
    intensa: "llena de tensión",
    familiar: "para ver en familia"
  };

  /* ---------- Carga de datos con fetch + promesas ---------- */
  fetch("data/peliculas.json")
    .then(function (respuesta) {
      if (!respuesta.ok) {
        throw new Error("HTTP " + respuesta.status);
      }
      return respuesta.json();
    })
    .then(function (datos) {
      peliculas = datos.peliculas;
      rellenarGeneros();
      restaurarRespuestas();
    })
    .catch(function (error) {
      console.error("Error al cargar las películas:", error);
      $("#resultados-vacio").html(CB.htmlErrorCarga());
      $form.find("button[type='submit']").prop("disabled", true);
    });

  // Opciones del desplegable de géneros a partir de los datos
  function rellenarGeneros() {
    const generos = new Set();
    peliculas.forEach((p) => p.generos.forEach((g) => generos.add(g)));
    Array.from(generos)
      .sort((a, b) => a.localeCompare(b, "es"))
      .forEach(function (g) {
        $("#genero").append($("<option></option>").val(g).text(g));
      });
  }

  /* ---------- Control deslizante de nota mínima ---------- */
  $("#nota-minima").on("input", function () {
    $("#valor-nota").text(String($(this).val()).replace(".", ","));
  });

  /* ---------- Envío del formulario ---------- */
  $form.on("submit", function (evento) {
    evento.preventDefault(); // no recargamos la página: todo ocurre en el cliente

    const respuestas = leerRespuestas();

    // Validación: al menos un estado de ánimo o un género
    if (respuestas.animos.length === 0 && respuestas.genero === "") {
      $("#error-recomendador").prop("hidden", false).hide().slideDown(200);
      $("#opciones-animo").effect("shake", { distance: 6, times: 2 }, 350); // efecto de jQuery UI
      return;
    }
    $("#error-recomendador").slideUp(200);

    CB.guardarSesion(CB.claves.recomendador, respuestas);
    const recomendaciones = recomendar(respuestas);
    pintarResultados(recomendaciones);

    // En móvil, bajamos hasta los resultados
    if ($(window).width() < 992) {
      $("html, body").animate({ scrollTop: $("#titulo-resultados").offset().top - 90 }, 500);
    }
  });

  $form.on("reset", function () {
    sessionStorage.removeItem(CB.claves.recomendador);
    $("#error-recomendador").slideUp(200);
    $("#resultados").empty();
    $("#resultados-vacio").show();
    setTimeout(function () {
      $("#valor-nota").text("7,5");
    }, 0);
  });

  function leerRespuestas() {
    const animos = [];
    $form.find("input[name='animo']:checked").each(function () {
      animos.push($(this).val());
    });
    return {
      animos: animos,
      genero: $("#genero").val(),
      duracion: $form.find("input[name='duracion']:checked").val(),
      epoca: $("#epoca").val(),
      notaMinima: Number($("#nota-minima").val())
    };
  }

  // Vuelve a marcar el formulario con las respuestas guardadas en la sesión
  function restaurarRespuestas() {
    const guardadas = CB.leerSesion(CB.claves.recomendador, null);
    if (guardadas === null) {
      return;
    }
    guardadas.animos.forEach((a) => $("#animo-" + a).prop("checked", true));
    $("#genero").val(guardadas.genero);
    $form.find("input[name='duracion'][value='" + guardadas.duracion + "']").prop("checked", true);
    $("#epoca").val(guardadas.epoca);
    $("#nota-minima").val(guardadas.notaMinima).trigger("input");
    pintarResultados(recomendar(guardadas));
  }

  /* ---------- Algoritmo de recomendación ---------- */
  // Cada película suma puntos según coincida con las respuestas.
  // La nota mínima es un filtro obligatorio.
  function recomendar(r) {
    const puntosMaximos = r.animos.length * 2 + (r.genero ? 3 : 0) + (r.duracion ? 1 : 0) + (r.epoca ? 1 : 0);
    const lista = [];

    for (const p of peliculas) {
      if (p.nota < r.notaMinima) {
        continue; // descartada
      }

      let puntos = 0;
      const motivos = [];

      if (r.genero && p.generos.includes(r.genero)) {
        puntos += 3;
        motivos.push("Es del género " + r.genero.toLowerCase());
      }

      r.animos.forEach(function (animo) {
        if (p.animo.includes(animo)) {
          puntos += 2;
          motivos.push("Es " + nombresAnimo[animo]);
        }
      });

      if (r.duracion && encajaDuracion(p.duracion, r.duracion)) {
        puntos += 1;
        motivos.push("Dura " + CB.formatoDuracion(p.duracion));
      }

      if (r.epoca && encajaEpoca(p.anio, r.epoca)) {
        puntos += 1;
        motivos.push("Es de " + p.anio);
      }

      if (puntos > 0) {
        lista.push({
          pelicula: p,
          porcentaje: Math.round((puntos / puntosMaximos) * 100),
          motivos: motivos
        });
      }
    }

    // Más coincidencia primero; en caso de empate, mejor nota
    lista.sort((a, b) => b.porcentaje - a.porcentaje || b.pelicula.nota - a.pelicula.nota);
    return lista.slice(0, 6);
  }

  function encajaDuracion(minutos, tipo) {
    if (tipo === "corta") {
      return minutos < 110;
    } else if (tipo === "media") {
      return minutos >= 110 && minutos <= 140;
    } else {
      return minutos > 140;
    }
  }

  function encajaEpoca(anio, epoca) {
    switch (epoca) {
      case "clasica":
        return anio < 1990;
      case "noventa":
        return anio >= 1990 && anio <= 2009;
      case "reciente":
        return anio >= 2010;
      default:
        return true;
    }
  }

  /* ---------- Pintar resultados ---------- */
  function pintarResultados(lista) {
    const $resultados = $("#resultados").empty();
    $("#resultados-vacio").hide();

    if (lista.length === 0) {
      $resultados.html(
        '<li class="sin-resultados pequeno"><span class="material-symbols-outlined" aria-hidden="true">sentiment_dissatisfied</span>' +
        "<p>No hemos encontrado películas con esos criterios. Prueba a bajar la nota mínima o a elegir otros estados de ánimo.</p></li>"
      );
      return;
    }

    lista.forEach(function (item, indice) {
      const p = item.pelicula;
      let motivos = "";
      item.motivos.forEach((m) => (motivos += "<li>" + CB.escapar(m) + "</li>"));

      const $li = $(
        '<li class="recomendacion">' +
          '<a href="pelicula.html?id=' + p.id + '" tabindex="-1" aria-hidden="true"><img src="' + p.cartel + '" alt="" width="90" height="135"></a>' +
          "<div>" +
            '<h3><a href="pelicula.html?id=' + p.id + '">' + CB.escapar(p.titulo) + "</a></h3>" +
            '<p class="meta">' + p.anio + " · " + CB.formatoDuracion(p.duracion) + " · ★ " + CB.formatoNota(p.nota) + "</p>" +
            '<div class="coincidencia">' +
              '<div class="progress" role="progressbar" aria-label="Coincidencia" aria-valuenow="' + item.porcentaje + '" aria-valuemin="0" aria-valuemax="100">' +
                '<div class="progress-bar" style="width: 0%"></div>' +
              "</div>" +
              "<span>" + item.porcentaje + " % de coincidencia</span>" +
            "</div>" +
            '<ul class="motivos">' + motivos + "</ul>" +
          "</div>" +
        "</li>"
      );

      // Aparición escalonada y barra de progreso animada con jQuery
      $li.hide().appendTo($resultados).delay(indice * 120).fadeIn(300, function () {
        $(this).find(".progress-bar").animate({ width: item.porcentaje + "%" }, 600);
      });
    });
  }
});
