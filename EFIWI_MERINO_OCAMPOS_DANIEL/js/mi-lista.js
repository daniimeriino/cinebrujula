/* ==========================================================================
   CineBrújula — mi-lista.js (página mi-lista.html)
   - Muestra favoritas, pendientes y valoraciones guardadas en localStorage.
   - Pestañas (tabs) y ordenación por arrastre (sortable) de jQuery UI.
   ========================================================================== */

$(function () {
  let peliculas = [];

  CB.cargarPeliculas()
    .done(function (datos) {
      peliculas = datos;
      $("#estado-carga").hide();
      $("#pestanas-lista").prop("hidden", false).tabs({ heightStyle: "content" });
      pintarTodo();
      activarOrdenar();
    })
    .fail(function () {
      $("#estado-carga").html(CB.htmlErrorCarga());
    });

  function pintarTodo() {
    pintarFavoritas();
    pintarPendientes();
    pintarValoraciones();
    const hayDatos = CB.leer(CB.claves.favoritas, []).length + CB.leer(CB.claves.pendientes, []).length +
      Object.keys(CB.leer(CB.claves.valoraciones, {})).length > 0;
    $("#zona-vaciar").prop("hidden", !hayDatos);
  }

  // Convierte un array de ids en un array de películas (ignorando ids que ya no existan)
  function idsAPeliculas(ids) {
    const lista = [];
    ids.forEach(function (id) {
      const p = CB.buscarPorId(peliculas, id);
      if (p !== null) {
        lista.push(p);
      }
    });
    return lista;
  }

  function htmlVacio(icono, texto) {
    return (
      '<div class="sin-resultados pequeno"><span class="material-symbols-outlined" aria-hidden="true">' + icono + "</span>" +
      "<p>" + texto + '</p><a class="btn btn-ambar" href="index.html#catalogo">Explorar el catálogo</a></div>'
    );
  }

  /* ---------- Favoritas ---------- */
  function pintarFavoritas() {
    const favoritas = idsAPeliculas(CB.leer(CB.claves.favoritas, []));
    $("#num-favoritas").text(favoritas.length);

    if (favoritas.length === 0) {
      $("#lista-favoritas").html('<div class="col-12">' + htmlVacio("favorite", "Todavía no tienes películas favoritas. Pulsa el corazón de cualquier película para guardarla aquí.") + "</div>");
      return;
    }
    let html = "";
    favoritas.forEach((p) => (html += CB.tarjetaHTML(p)));
    $("#lista-favoritas").html(html);
    CB.pintarBotones();
  }

  /* ---------- Pendientes ---------- */
  function pintarPendientes() {
    const pendientes = idsAPeliculas(CB.leer(CB.claves.pendientes, []));
    $("#num-pendientes").text(pendientes.length);
    $("#ayuda-ordenar").toggle(pendientes.length > 1);

    // Tiempo total de cine pendiente
    let minutos = 0;
    pendientes.forEach((p) => (minutos += p.duracion));
    $("#resumen-pendientes").text(
      pendientes.length > 0 ? "Tienes " + CB.formatoDuracion(minutos) + " de cine pendiente." : ""
    );

    if (pendientes.length === 0) {
      $("#lista-pendientes").html("<li>" + htmlVacio("schedule", "No tienes películas pendientes. Usa el reloj de cada película para apuntarla.") + "</li>");
      return;
    }

    let html = "";
    pendientes.forEach(function (p) {
      html +=
        '<li class="pendiente" data-id="' + p.id + '">' +
          '<img src="' + p.cartel + '" alt="" width="56" height="84">' +
          "<div>" +
            '<h3><a href="pelicula.html?id=' + p.id + '">' + CB.escapar(p.titulo) + "</a></h3>" +
            '<p class="meta">' + p.anio + " · " + CB.formatoDuracion(p.duracion) + " · " + p.generos.join(", ") + "</p>" +
          "</div>" +
          '<div class="pendiente-acciones">' +
            '<button type="button" class="btn-icono marcar-vista con-tooltip" title="Marcar como vista"><span class="material-symbols-outlined" aria-hidden="true">check</span><span class="visually-hidden">Marcar como vista</span></button>' +
            '<span class="btn-icono asa con-tooltip" title="Arrastrar para ordenar"><span class="material-symbols-outlined" aria-hidden="true">drag_indicator</span></span>' +
          "</div>" +
        "</li>";
    });
    $("#lista-pendientes").html(html);
  }

  // jQuery UI Sortable: permite reordenar la lista arrastrando
  function activarOrdenar() {
    $("#lista-pendientes").sortable({
      items: "> li.pendiente",
      handle: ".asa",
      placeholder: "hueco-ordenar",
      tolerance: "pointer",
      update: function () {
        const nuevoOrden = [];
        $("#lista-pendientes .pendiente").each(function () {
          nuevoOrden.push(Number($(this).data("id")));
        });
        CB.guardar(CB.claves.pendientes, nuevoOrden);
        CB.aviso("Orden guardado");
      }
    });
  }

  // Marcar como vista: se quita de pendientes con una animación
  $("#lista-pendientes").on("click", ".marcar-vista", function () {
    const $item = $(this).closest(".pendiente");
    const id = Number($item.data("id"));
    $(".ui-tooltip").remove();
    $item.fadeOut(300, function () {
      CB.alternarLista("pendientes", id);
      CB.aviso("¡Una menos! Marcada como vista");
      pintarTodo();
    });
  });

  /* ---------- Valoraciones (tabla) ---------- */
  function pintarValoraciones() {
    const valoraciones = CB.leer(CB.claves.valoraciones, {});
    const ids = Object.keys(valoraciones);
    $("#num-valoraciones").text(ids.length);

    if (ids.length === 0) {
      $("#lista-valoraciones").html(
        '<tr><td colspan="4" class="text-center text-secondary py-4">Aún no has valorado ninguna película. Hazlo con las estrellas de cada ficha.</td></tr>'
      );
      return;
    }

    let html = "";
    // for...in recorre las claves de un objeto
    for (const id in valoraciones) {
      const p = CB.buscarPorId(peliculas, Number(id));
      if (p === null) {
        continue;
      }
      const estrellas = valoraciones[id];
      const tuNota = estrellas * 2; // 5 estrellas = 10
      const diferencia = tuNota - p.nota;
      let textoDiferencia = "Coincidís";
      let claseDiferencia = "";
      if (diferencia > 0) {
        textoDiferencia = "Le das " + CB.formatoNota(diferencia) + " más";
        claseDiferencia = "diferencia-positiva";
      } else if (diferencia < 0) {
        textoDiferencia = "Le das " + CB.formatoNota(-diferencia) + " menos";
        claseDiferencia = "diferencia-negativa";
      }

      let iconos = "";
      for (let i = 0; i < estrellas; i++) {
        iconos += '<span class="material-symbols-outlined" aria-hidden="true">star</span>';
      }

      html +=
        "<tr>" +
          '<td><a href="pelicula.html?id=' + p.id + '">' + CB.escapar(p.titulo) + "</a></td>" +
          "<td>" + iconos + ' <small class="text-secondary">(' + tuNota + '/10)</small><span class="visually-hidden">' + estrellas + " de 5 estrellas</span></td>" +
          "<td>" + CB.formatoNota(p.nota) + "</td>" +
          '<td class="' + claseDiferencia + '">' + textoDiferencia + "</td>" +
        "</tr>";
    }
    $("#lista-valoraciones").html(html);
  }

  // Si se quita una favorita desde la propia página, se vuelve a pintar
  $(document).on("cb:listaCambiada", function () {
    pintarTodo();
  });

  /* ---------- Vaciar todo (con ventana modal de Bootstrap) ---------- */
  $("#confirmar-vaciar").on("click", function () {
    localStorage.removeItem(CB.claves.favoritas);
    localStorage.removeItem(CB.claves.pendientes);
    localStorage.removeItem(CB.claves.valoraciones);
    bootstrap.Modal.getInstance(document.getElementById("modal-vaciar")).hide();
    CB.actualizarContador(true);
    pintarTodo();
    CB.aviso("Listas vaciadas");
  });
});
