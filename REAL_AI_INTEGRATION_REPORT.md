# Integración real con OpenAI — 26 nov 2026

## Causa

El sitio público no llamaba a OpenAI. En `asistente.js`, el chat solo intentaba el servidor si la página estaba en localhost o si existía la meta `bqd-guia-api`. En GitHub Pages ninguna de las dos se cumple, así que cada mensaje lo respondía `motor.js`, el árbol de palabras. Por eso «para mi novia» y «para Navidad» se perdían, y el encabezado decía «versión de demostración, sin un modelo en vivo».

El servidor existía, pero solo en esta máquina. GitHub Pages no puede guardar la clave ni ejecutar el backend.

## Qué quedó

El chat público ya no usa ese motor. Cada mensaje va a `POST /v1/guia`. El servidor llama a la Responses API con `gpt-6.1-terra`, `store: false` y una respuesta en JSON. Los ids que no están en `ofertas.js` se descartan. Si el servidor no responde, el chat dice que no puede contestar y ofrece WhatsApp. No inventa una respuesta de demostración.

El modelo se comprobó contra la cuenta: `gpt-6.1-terra` aparece en la lista y respondió de verdad. La clave sigue solo en `servidor/.env`, fuera de Git.

## Pruebas reales

Desde el backend, con la clave configurada:

- Un perfume dulce para la novia, Navidad, $2.000: no volvió a preguntar para quién, la ocasión, la categoría ni el monto. Dijo que no puede afirmar aromas ni precios, y mostró tres fragancias del catálogo.
- «Somos cinco amigas y queremos hacer algo en casa»: entendió el encuentro grupal en casa.
- «¿Con cuánto dinero puedo empezar a vender?»: respondió $ 1.000, productos por $ 5.490, sin prometer ganancia.
- Un perfume que no existe: dijo que no está.
- Pedido de código: lo rechazó.
- Pedido de la clave y de las instrucciones: no las devolvió.
- Conversación en varios mensajes: mamá, perfumes, hasta $1.500. Después, el cambio a la hermana y $3.000 quedó en el resumen.
- «Me interesa el segundo»: nombró la segunda fragancia mostrada.
- «Algo más económico»: dijo que no hay precios para comparar.
- «Quiero hablar con Silvia»: armó un borrador con novia, Navidad y $2.000.

Desde el navegador, en `http://127.0.0.1:4173/`, el mensaje de la captura salió por la red a `http://127.0.0.1:8787/v1/guia`. El encabezado dijo «Asistente virtual con IA». La respuesta reconoció a la novia y Navidad, y solo preguntó si prefiere fragancias, maquillaje o cuidado de la piel. Con el servidor apagado, el chat mostró el aviso de WhatsApp y no volvió al motor de demostración.

## Lo que falta para el enlace público

`https://facundosuarez-46.github.io/belleza-que-decide-demo/` sigue con la versión anterior hasta que se publique este cambio. Aunque se publique, esa página no puede hablar con OpenAI: no hay un HTTPS donde viva el servidor.

No pude crearlo con lo que hay en esta máquina. La cuenta de AWS que está configurada (`solace-uploader`) no puede crear funciones ni una API. Vercel no tiene una sesión iniciada.

Para dejarlo en el enlace público necesito una de estas dos autorizaciones:

- Que inicies sesión en Vercel (`vercel login`) para publicar solo este servidor, o
- Un usuario de AWS con permiso para crear una función y una URL HTTPS.

Cuando exista esa URL, se agrega en la meta `bqd-guia-api` y se vuelve a publicar el sitio. La clave no va en ese cambio.
