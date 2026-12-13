
$(function () {
  const $form = $("#form-contacto");
  const MAX_CARACTERES = 500;

  $("#acordeon-faq").accordion({
    heightStyle: "content",
    collapsible: true
  });

  $("#motivo").on("change", function () {
    if ($(this).val() === "sugerencia") {
      $("#campo-sugerencia").prop("hidden", false).hide().slideDown(250);
    } else {
      $("#campo-sugerencia").slideUp(250);
      $("#pelicula-sugerida").val("").removeClass("is-invalid is-valid");
    }
  });

  $("#mensaje").on("input", function () {
    const longitud = $(this).val().length;
    $("#contador-caracteres")
      .text(longitud + "/" + MAX_CARACTERES)
      .toggleClass("text-warning", longitud > MAX_CARACTERES * 0.9);
  });

  const reglas = {
    nombre: function (valor) {
      return valor.trim().length >= 2;
    },
    email: function (valor) {
      const patron = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      return patron.test(valor.trim());
    },
    motivo: function (valor) {
      return valor !== "";
    },
    "pelicula-sugerida": function (valor) {
      return $("#motivo").val() !== "sugerencia" || valor.trim().length > 0;
    },
    mensaje: function (valor) {
      return valor.trim().length >= 10;
    },
    acepto: function () {
      return $("#acepto").is(":checked");
    }
  };

  function validarCampo(id) {
    const $campo = $("#" + id);
    const correcto = reglas[id]($campo.val());
    $campo.toggleClass("is-invalid", !correcto).toggleClass("is-valid", correcto);
    return correcto;
  }

  // Valida al escribir (con blur se perdían clics)
  $form.on("input change", "input, select, textarea", function () {
    const id = $(this).attr("id");
    if (reglas[id] && $form.hasClass("intentado")) {
      validarCampo(id);
    }
  });

  $form.on("submit", function (evento) {
    evento.preventDefault();
    $form.addClass("intentado");

    let todoCorrecto = true;
    for (const id in reglas) {
      if (!validarCampo(id)) {
        todoCorrecto = false;
      }
    }

    if (!todoCorrecto) {
      $form.find(".is-invalid").first().trigger("focus");
      return;
    }

    const nombre = $("#nombre").val().trim();
    $form.slideUp(300);
    $("#mensaje-enviado")
      .html("<strong>¡Gracias, " + CB.escapar(nombre) + "!</strong> Hemos recibido tu mensaje y te responderemos lo antes posible. " +
        '<button type="button" class="btn btn-link p-0 align-baseline" id="otro-mensaje">Enviar otro mensaje</button>')
      .prop("hidden", false).hide().fadeIn(300);
  });

  $(document).on("click", "#otro-mensaje", function () {
    $form[0].reset();
    $form.removeClass("intentado").find(".is-valid, .is-invalid").removeClass("is-valid is-invalid");
    $("#campo-sugerencia").hide();
    $("#contador-caracteres").text("0/" + MAX_CARACTERES);
    $("#mensaje-enviado").fadeOut(200);
    $form.slideDown(300);
  });
});
