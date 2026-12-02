# Armado de la página

Leer esto antes de mover una sección, una foto o un margen. El 13 nov la página se abrió más ancha que la ventana: el Look quedó cortado a la izquierda y debajo de la clase apareció un rosa vacío. Estas reglas existen para que eso no vuelva.

La página tiene que verse de una pieza. Mismos márgenes, nada cortado, nada de color sin contenido.

## La estructura de ahora

Desde el 16 nov no es un solo scroll. Hay tres archivos: `index.html` (Inicio), `tocador.html` (en pantalla dice Skincare) y `novedades.html` (el Look). El bloque «Este look» debajo de la clase ya no existe. El labial vive en Skincare y en Novedades.

`ritual/` es una copia congelada. Estas reglas son para Aire, en la raíz. No se usan para rehacer Ritual.

## Una sola medida

- El texto vive en `--col`. El aire de los costados es `--pad`.
- El título y la primera ficha de una fila arrancan en la misma línea. Esa línea es `--edge`, calculada sobre el ancho de la página.
- El encabezado usa `--pad` contra el borde de la ventana. El texto de abajo no se pega a ese borde: va en la columna.
- No alinear un carrusel con `100vw`. `100vw` incluye la barra de scroll y desalinea todo.

## Nada más ancho que la ventana

- Una foto se adapta a su ficha. La ficha no crece al ancho en píxeles de la foto.
- En una grilla, las columnas son `minmax(0, …)`. En un flex, la ficha que tiene una foto lleva `min-width: 0` y un ancho definido.
- Una imagen dentro de grilla o flex no lleva `width: auto` junto con una altura grande. Eso usa el ancho real del archivo y empuja la página.
- Los afiches de `img/ofertas/` se muestran enteros (`object-fit: contain`). No se estiran para llenar la ficha ni se recortan para tapar el precio.
- `overflow-x: clip` en el body es el cinturón. No es el arreglo. Si la página se sale, se corrige el bloque que la empuja.

## Antes de publicar

Mirar Inicio, Skincare y Novedades en 390, 768, 1280 y 1440. En cada una:

- `document.documentElement.scrollWidth` no pasa el ancho de la ventana.
- La primera ficha de Favoritos, de la vitrina y del Look alinea con su título. El resto sigue a la derecha y se desliza.
- Piel, maquillaje, fragancias y cuerpo entran en la ventana. El título de cada uno queda en la columna.
- Arreglar un solo bloque no alcanza. El error del 13 nov fue corregir el tocador y dejar el Look y el labial con la misma falla.

## Qué no entra en una ficha

Una ficha del Look muestra una foto. No una página del folleto, no un párrafo de campaña, no el slogan en inglés. Si el recorte todavía se lee como catálogo, se recorta de nuevo o se cambia la foto.

Los afiches de oferta son la excepción: se publican enteros, porque el precio va dentro del gráfico. El texto de la página no repite la marca.
