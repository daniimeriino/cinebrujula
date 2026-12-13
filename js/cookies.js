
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
    for (const nombre in CB.claves) {
      localStorage.removeItem(CB.claves[nombre]);
      sessionStorage.removeItem(CB.claves[nombre]);
    }
    document.cookie = "cb_cookies=; max-age=0; path=/"; // borra la cookie

    CB.actualizarContador(true);
    mostrarEleccion();
    CB.aviso("Se han borrado todos tus datos de CineBrújula");
    $("#aviso-cookies").prop("hidden", false).hide().slideDown(300);
  });
});
