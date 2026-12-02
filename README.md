# Belleza que Decide

Página de Silvia, en Young. No es una tienda: se mira acá y se pide por WhatsApp.

El registro del trato, de lo que ella fue diciendo y de lo que no se reabre está en el repo privado [`macarenanavarro/belleza-que-decide`](https://github.com/macarenanavarro/belleza-que-decide), archivo `CONTEXTO.md`. Si esta nota y ese archivo no coinciden, manda el archivo. Antes de mover una sección, leer `REGLAS-ARMADO.md`.

Trabajá en `main`. Las ramas `aire` y `ritual` del repo privado son el corte del 18 nov. No se mergean sobre `main`.

## Dónde se ve

- Sitio: https://bellezaquedecide.com
- Demo para WhatsApp: https://facundosuarez-46.github.io/belleza-que-decide-demo/
- Ritual, copia congelada: https://facundosuarez-46.github.io/belleza-que-decide-demo/ritual/

Un push a `main` de `macarenanavarro/belleza-que-decide` publica https://bellezaquedecide.com. Un push a este repo solo actualiza la demo de GitHub Pages.

## Cómo verla en local

```bash
npx serve . -p 4173
```

http://127.0.0.1:4173/

La guía con modelo, en otra terminal:

```bash
cd servidor
cp .env.example .env
npm install
npm start
```

Completar `OPENAI_API_KEY` en `servidor/.env`. Ese archivo no se sube. El servidor escucha en `127.0.0.1:8787`. En localhost el chat lo usa solo. Salud: `GET http://127.0.0.1:8787/salud`.

## Qué es la página hoy

Tres puertas. La que se edita es Aire, en la raíz. `ritual/` no se toca.

**Inicio** (`index.html`). Video de la oficina y «Mujeres que deciden.» Facial de una persona, 45 minutos, gratis, en la oficina. Con amigas, de 2 a 6, de una hora a una hora y media, oficina o casa, sin obligación de compra. Anfitriona, con regalo de bienvenida y un beneficio según lo vendido, sin porcentaje. Guía de belleza. Cuatro categorías. Favoritos del mes. Preguntas. Sumate.

**Skincare** (`tocador.html`). El archivo no se renombra: Silvia pidió la palabra Skincare para la puerta. El carrusel de Favoritos y la vitrina muestran las 33 piezas, sin Velvet Scent. Piel, Maquillaje y Manos y cuerpo siguen teniendo sus 16 afiches en la categoría. El precio queda dentro del afiche. La ficha abre con `?pieza=`.

**Novedades** (`novedades.html`). El Look del mes en curso. El nombre del mes lo pone `sitio.js` (`BQD.mesActual`, hora de Uruguay). Las fotos se cambian a mano. No se inventa una nota.

WhatsApp de todos los botones: `+598 99 365 404`. El mensaje ya dice qué quiere la persona.

## Qué ya está hecho

- 11 nov. Demo pública. Salieron de la página Unidad Energía y el nombre de la marca. El enlace de Instagram no muestra el usuario.
- 12 nov. Fotos propias, edades mezcladas, sin las caras del folleto. Entró El tocador: piel, color, perfume y cuerpo.
- 13 nov. La página se salía de la ventana. Las reglas de ancho quedaron en `REGLAS-ARMADO.md`. Salió el PDF del folleto.
- 16 nov. Dejó de ser un solo scroll. Quedaron Inicio, Tocador y Novedades.
- 18 nov. Ritual, al lado, para que ella eligiera. A la noche contestó cómo es la experiencia. El 20 nov eso se publicó: facial, encuentro, anfitriona, edad, envíos y garantía.
- 23 nov. La puerta pasó a llamarse Skincare.
- 24 nov. Galería de 18 afiches en Skincare. Se dejan enteros. El texto de la página no repite la marca.
- 25 nov. Video de Sumate, 3:37, y el kit de $ 1.000 con productos por $ 5.490.
- 26 nov. Ajuste de contraste, experiencias, favoritos, preguntas, video del hero y la barra de instalar. Navidad quedó armada y apagada. Entró la guía. Notas: `DESIGN_REFINEMENT_REPORT.md`, `PREMIUM_EXPERIENCE_REPORT.md`, `BEAUTY_ASSISTANT_REPORT.md`.
- 26 nov al 1 dic. El chat dejó el árbol de palabras. Cada mensaje va a `POST /v1/guia`. El servidor llama a la Responses API, `store: false`, y tira los ids que no estén en `ofertas.js`. Si no responde, el chat ofrece WhatsApp y no inventa una respuesta. Nota: `REAL_AI_INTEGRATION_REPORT.md`.
- 1 dic. `bellezaquedecide.com` ya servía esta página.
- 2 dic. Este README y el código de esa pasada quedan en GitHub. El repo privado de Lara recibe la misma página, más `CONTEXTO.md`.

## Qué queda abierto

- Las descripciones de las 33 piezas. Cuando haya texto, va en `ofertas.js` (`sirve`, `lineas`, `texto`). No inventar ingredientes ni beneficios. Velvet Scent sigue afuera.
- Una foto de una sola persona en el facial. Hoy es la mesa de la rutina, `img/piel-mesa.jpg`.
- El Look nuevo, cuando Silvia lo mande.
- El 2 dic Lara publicó la edición visual de Navidad (`navidad.css`, `navidad.js`, `img/navidad/`). En enero se quitan esas dos líneas en las tres páginas. El recorrido de regalos de `ofertas.js` sigue apagado: `CAMPANA.activa` es `habitual`.
- Subtítulos del video de Sumate.
- Lo que ella dijo y todavía no entra en la página está en `CONTEXTO.md` del repo privado. No completarlo por cuenta propia.
- La clave de la guía, solo en el servidor. Nunca en el JavaScript ni en un commit.

## Archivos

| Archivo | Para qué |
| --- | --- |
| `index.html`, `tocador.html`, `novedades.html`, `instalar.html` | Las páginas. Instalar es el paso a paso del iPhone. |
| `estilos.css` | Aire. Marfil, Fraunces y Manrope. |
| `sitio.js` | Vitrina, ficha, videos, instalar, el recorrido «Ayudame a elegir». |
| `ofertas.js` | Las 33 piezas del carrusel y la campaña. `CAMPANA.activa` es `habitual`. Velvet Scent no está. |
| `asistente.js` | El chat. Habla con el servidor, no con OpenAI directo. |
| `motor.js` | La guía vieja, por palabras. El chat ya no la usa. No volver a presentarla como el modelo. |
| `iconos.js` | Los trazos que ya están. No sumar un set nuevo. |
| `sw.js` | Cache `bqd-aire-v37`. Si cambia el comportamiento offline, subir el número. |
| `img/` | Fotos y videos propios. |
| `img/ofertas/` | Los 33 afiches. Velvet Scent no está. Al cambiar de mes, se cambia la foto y el nombre. |
| `ritual/` | Copia congelada del 18 nov, para el link. No se edita. |
| `servidor/server.js` | `GET /salud` y `POST /v1/guia`. Lee el catálogo de `ofertas.js`. |
| `servidor/.env.example` | Modelo, puerto y orígenes. La clave va en `.env`, al lado, y queda fuera de Git. |

Al cambiar CSS o JS, subir el `?v=` del archivo en las tres páginas. Si no, el teléfono sigue viendo la versión cacheada.

## Reglas al editar

- En el diseño no van el apellido, Mary Kay, Unidad Energía ni la palabra «unidad». El nombre de pila sí, en los mensajes de WhatsApp y en la guía.
- No hay carrito, checkout, precios sueltos ni lista de anotadas. El pedido abre WhatsApp.
- Los afiches se publican enteros, con el precio impreso. No recortarlos para sacar la marca.
- El rosa es acento. El fondo es marfil. Una sola banda oscura, la de las preguntas. No sumar otra familia tipográfica.
- Rutas relativas, para GitHub Pages y para el dominio.
- Mirar 390, 768, 1280 y 1440 antes de dar por cerrado un cambio de layout. `scrollWidth` no puede pasar el ancho de la ventana.
- No desplegar el dominio ni tocar el DNS salvo que Facundo lo pida.

## La guía

Límites de hoy: 8 pedidos por minuto por IP y 80 por día por sesión. CORS acepta localhost, el dominio y GitHub Pages. El modelo sale de `OPENAI_MODEL` en `.env`. Hoy el ejemplo dice `gpt-6.1-terra`.

La pantalla manda el texto, el hilo y los últimos ids mostrados. El servidor devuelve `message`, `quickReplies`, `recommendedProductIds` y, si corresponde, `whatsappDraft`. Un id inventado se descarta. Máximo 3 productos. No hay streaming: la respuesta llega entera para poder validar los ids.

En GitHub Pages no hay meta `bqd-guia-api` y el host es `github.io`, así que el chat no llama a ningún lado y ofrece WhatsApp. Para apuntar la demo a un servidor público, esa meta lleva la URL HTTPS y se vuelve a publicar. La clave no va en ese cambio.
