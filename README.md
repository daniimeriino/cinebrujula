# CineBrújula

Plataforma de catálogo y recomendaciones cinematográficas.
Proyecto final de Ingeniería Web I (UAX), realizado por Daniel Merino Ocampos y Daniel Abascal Moreno.

## Cómo abrirla en local

Las películas y los cines se cargan desde archivos JSON con AJAX. Si abres `index.html`
con doble clic (`file://`), el navegador bloquea esas peticiones por seguridad. Para probarla:

1. Abre esta carpeta en Visual Studio Code.
2. Instala la extensión **Live Server**.
3. Pulsa con el botón derecho en `index.html` y elige **Open with Live Server**.

En GitHub Pages funciona sin hacer nada más, porque se sirve desde un servidor web.

## Estructura

```
index.html          Portada, destacadas y catálogo con buscador, filtros y ordenación
pelicula.html       Ficha de detalle (pelicula.html?id=N)
recomendador.html   Formulario que recomienda películas
mi-lista.html       Favoritas, pendientes (ordenables) y valoraciones
cines.html          Mapa de cines de Madrid (Leaflet)
contacto.html       Formulario de contacto, preguntas frecuentes y mapa (iframe)
cookies.html        Política de cookies y borrado de datos
css/style.css       Estilos propios (se cargan después de Bootstrap)
js/main.js          Código común: objeto CB, cookies, Mi lista, avisos
js/*.js             Un archivo por página
data/peliculas.json Datos de las 26 películas
data/cines.json     Datos de los 8 cines
img/                Logo, marcadores del mapa y carteles SVG originales
favicon/            Favicon en .ico, .svg y .png
```

## Tecnologías

HTML5 semántico, CSS3 (Grid, Flexbox, variables, media queries), JavaScript, jQuery 4.0,
jQuery UI 1.14 (Tabs, Accordion, Tooltip, Sortable, efecto Shake), Bootstrap 5.3,
Leaflet 1.9 con OpenStreetMap, JSON, AJAX (`$.ajax`, `$.getJSON` y `fetch`), cookies,
localStorage y sessionStorage.

## Tráileres

Cada película tiene un campo `"trailer"` en `data/peliculas.json`. Si se escribe ahí el
identificador de un vídeo de YouTube (la parte que va después de `watch?v=`), la ficha
mostrará el tráiler incrustado en un `<iframe>`. Si está vacío, aparece un botón que
busca el tráiler en YouTube.
