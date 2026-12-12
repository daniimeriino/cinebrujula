/* ==========================================================================
   CineBrújula — cookies.js (página cookies.html)
   Muestra la elección actual de cookies y permite borrar todos los datos.
   ========================================================================== */

$(function () {
  function mostrarEleccion() {
    const eleccion = CB.getCookie("cb_cookies");
    let texto = "todavía no has elegido";
    if (eleccion === "todas") {
      texto = "aceptar todas las cookies";
    } else if (eleccion === "necesarias") {
      texto = "solo las necesarias";
    }
    $("#eleccion-actual").text(texto);
  }

  mostrarEleccion();
  $(document).on("cb:cookiesCambiadas", mostrarEleccion);

  $("#borrar-datos").on("click", function () {
    // Borramos todas las claves de CineBrújula de localStorage y sessionStorage
    for (const nombre in CB.claves) {
      localStorage.removeItem(CB.claves[nombre]);
      sessionStorage.removeItem(CB.claves[nombre]);
    }
    // Para borrar una cookie se le pone una duración de 0
    document.cookie = "cb_cookies=; max-age=0; path=/";

    CB.actualizarContador(true);
    mostrarEleccion();
    CB.aviso("Se han borrado todos tus datos de CineBrújula");
    $("#aviso-cookies").prop("hidden", false).hide().slideDown(300);
  });
});
