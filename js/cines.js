/* ==========================================================================
   CineBrújula — cines.js (página cines.html)
   - Mapa con Leaflet y teselas de OpenStreetMap.
   - Los cines se cargan desde data/cines.json con $.getJSON (AJAX de jQuery).
   - Marcadores con iconos propios en SVG y popups personalizados.
   - Filtro "solo VOSE" y lista lateral sincronizada con el mapa.
   ========================================================================== */

$(function () {
  let map = null;
  let cines = [];
  const marcadores = {}; // objeto: id del cine -> marcador de Leaflet

  // Iconos propios: una clase base con las opciones comunes (L.Icon.extend)
  const IconoCine = L.Icon.extend({
    options: {
      iconSize: [40, 52],     // tamaño del icono
      iconAnchor: [20, 51],   // punto del icono que coincide con la coordenada
      popupAnchor: [0, -46]   // desde dónde se abre el popup respecto al anclaje
    }
  });
  const iconoNormal = new IconoCine({ iconUrl: "img/marcador-cine.svg" });
  const iconoVose = new IconoCine({ iconUrl: "img/marcador-cine-vose.svg" });

  $.getJSON("data/cines.json")
    .done(function (datos) {
      cines = datos.cines;
      crearMapa(datos.centro);
      crearMarcadores();
      pintarLista();
    })
    .fail(function () {
      $("#map").html(CB.htmlErrorCarga());
    });

  function crearMapa(centro) {
    // Vista inicial del mapa: latitud, longitud y zoom
    map = L.map("map", { scrollWheelZoom: false }).setView([centro.lat, centro.lon], centro.zoom);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    // El zoom con la rueda se activa al hacer clic en el mapa (evita "atrapar" el scroll de la página)
    map.on("click", function () {
      map.scrollWheelZoom.enable();
    });
  }

  function htmlPopup(cine) {
    return (
      "<h3>" + CB.escapar(cine.nombre) + "</h3>" +
      "<p><strong>" + CB.escapar(cine.direccion) + "</strong></p>" +
      "<p>" + CB.escapar(cine.descripcion) + "</p>" +
      (cine.vose ? '<p><span class="etiqueta-vose">VOSE</span> Proyecta en versión original</p>' : "")
    );
  }

  function crearMarcadores() {
    const coordenadas = [];
    cines.map(function (cine) {
      const marcador = L.marker([cine.lat, cine.lon], {
        icon: cine.vose ? iconoVose : iconoNormal,
        title: cine.nombre,
        alt: cine.nombre
      }).addTo(map);

      marcador.bindPopup(htmlPopup(cine));
      marcador.on("click", function () {
        resaltarEnLista(cine.id);
      });

      marcadores[cine.id] = marcador;
      coordenadas.push([cine.lat, cine.lon]);
    });

    // Ajustamos el zoom para que se vean todos los cines
    map.fitBounds(coordenadas, { padding: [40, 40] });
  }

  function pintarLista() {
    const soloVose = $("#solo-vose").is(":checked");
    let html = "";

    cines.forEach(function (cine) {
      if (soloVose && !cine.vose) {
        return; // en forEach, return pasa al siguiente elemento
      }
      html +=
        '<li><button type="button" class="cine-item" data-id="' + cine.id + '">' +
          "<strong>" + CB.escapar(cine.nombre) + (cine.vose ? '<span class="etiqueta-vose">VOSE</span>' : "") + "</strong>" +
          "<small>" + CB.escapar(cine.direccion) + "</small>" +
        "</button></li>";
    });
    $("#lista-cines").html(html);
  }

  function resaltarEnLista(id) {
    $(".cine-item").removeClass("activo");
    $(".cine-item[data-id='" + id + "']").addClass("activo");
  }

  // Clic en un cine de la lista: el mapa vuela hasta él y abre su popup
  $("#lista-cines").on("click", ".cine-item", function () {
    const id = Number($(this).data("id"));
    const cine = cines.find((c) => c.id === id);
    resaltarEnLista(id);
    map.flyTo([cine.lat, cine.lon], 16, { duration: 0.8 });
    map.once("moveend", function () {
      marcadores[id].openPopup();
    });
    // En móvil, subimos hasta el mapa
    if ($(window).width() < 992) {
      $("html, body").animate({ scrollTop: $("#map").offset().top - 90 }, 400);
    }
  });

  // Filtro VOSE: muestra u oculta marcadores y actualiza la lista
  $("#solo-vose").on("change", function () {
    const soloVose = $(this).is(":checked");
    cines.forEach(function (cine) {
      if (soloVose && !cine.vose) {
        map.removeLayer(marcadores[cine.id]);
      } else {
        marcadores[cine.id].addTo(map);
      }
    });
    pintarLista();
  });
});
