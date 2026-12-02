import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import OpenAI from "openai";

const aqui = dirname(fileURLToPath(import.meta.url));
const envArchivo = join(aqui, ".env");
if (existsSync(envArchivo)) {
  for (const linea of readFileSync(envArchivo, "utf8").split("\n")) {
    const corte = linea.match(/^([A-Z0-9_]+)=(.*)$/);
    if (corte && !process.env[corte[1]]) process.env[corte[1]] = corte[2].trim();
  }
}

const raiz = join(aqui, "..");
const origenes = new Set((process.env.GUIA_ORIGENES || "http://127.0.0.1:4173,http://localhost:4173,https://bellezaquedecide.com,https://www.bellezaquedecide.com").split(",").map((s) => s.trim()).filter(Boolean));
const limiteMinuto = Number(process.env.GUIA_LIMITE_MINUTO || 8);
const limiteDia = Number(process.env.GUIA_LIMITE_DIA || 80);
const modelo = process.env.OPENAI_MODEL || "gpt-6.1-terra";
const puerto = Number(process.env.PORT || 8787);

const porMinuto = new Map();
const porDia = new Map();
let catalogoCache = { mtime: 0, items: [] };

function catalogo() {
  const archivo = join(raiz, "ofertas.js");
  const mtime = statSync(archivo).mtimeMs;
  if (mtime !== catalogoCache.mtime) {
    const sandbox = { window: {} };
    vm.runInNewContext(readFileSync(archivo, "utf8"), sandbox, { filename: "ofertas.js" });
    catalogoCache = {
      mtime,
      items: (sandbox.window.OFERTAS || []).map((item) => ({
        id: item.id,
        nombre: item.nombre,
        grupo: item.grupo,
        campana: Boolean(item.campana)
      }))
    };
  }
  return catalogoCache.items;
}

function ipDe(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.socket.remoteAddress || "local";
}

function permitido(clave, mapa, max, ventana) {
  const ahora = Date.now();
  const slot = mapa.get(clave) || [];
  const vivos = slot.filter((t) => ahora - t < ventana);
  if (vivos.length >= max) return false;
  vivos.push(ahora);
  mapa.set(clave, vivos);
  return true;
}

function cors(req, res) {
  const origen = req.headers.origin || "";
  if (origenes.has(origen)) {
    res.setHeader("Access-Control-Allow-Origin", origen);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Guia-Sesion");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  }
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let crudo = "";
    req.on("data", (buf) => {
      crudo += buf;
      if (crudo.length > 12000) {
        reject(new Error("grande"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(crudo));
    req.on("error", reject);
  });
}

const esquema = {
  type: "object",
  additionalProperties: false,
  properties: {
    message: { type: "string" },
    intent: { type: "string" },
    quickReplies: { type: "array", items: { type: "string" } },
    recommendedProductIds: { type: "array", items: { type: "string" } },
    suggestedActions: { type: "array", items: { type: "string" } },
    handoffSuggested: { type: "boolean" },
    whatsappDraft: { type: "string" },
    conversationSummary: {
      type: "object",
      additionalProperties: false,
      properties: {
        recipient: { type: "string" },
        occasion: { type: "string" },
        budget: { type: "string" },
        preferences: { type: "array", items: { type: "string" } },
        interestedProductIds: { type: "array", items: { type: "string" } }
      },
      required: ["recipient", "occasion", "budget", "preferences", "interestedProductIds"]
    }
  },
  required: ["message", "intent", "quickReplies", "recommendedProductIds", "suggestedActions", "handoffSuggested", "whatsappDraft", "conversationSummary"]
};

function instrucciones(items, mostrados) {
  return [
    "Sos Tu guía de belleza, el asistente virtual de Belleza que Decide, un espacio de belleza, cuidado personal y experiencias en Uruguay.",
    "Ayudás a descubrir productos, regalos, experiencias gratuitas y la oportunidad de emprender. Cuando haga falta una persona, ofrecés seguir con Silvia por WhatsApp.",
    "Hablás en español rioplatense, con voseo. Podés hablar con cualquier persona. No asumas el género. No sos Silvia y no decís que está en línea.",
    "Leé toda la conversación. No preguntes un dato que la persona ya dijo: destinatario, ocasión, categoría, presupuesto o preferencia. Si hay suficiente información, recomendá. Si falta algo, preguntá solo lo más útil.",
    "No inventes productos, precios, ingredientes, promociones, beneficios, horarios ni ganancias. No diagnostiques. No pidas datos personales ni médicos.",
    "Facial: individual, 45 minutos, gratuito, en la oficina de Young. Con amigas: de 2 a 6, de una hora a una hora y media, oficina o casa, sin obligación de compra. Anfitriona: regalo de bienvenida y un beneficio según las ventas, sin porcentaje publicado.",
    "Kit para empezar: $ 1.000. Los productos del kit valen $ 5.490. Incluye catálogo y dos folletos. Capacitación sin costo. No hace falta experiencia. No hay pedido obligatorio cada mes. Eso no es una ganancia.",
    "Envíos a todo el país. Desde 2.000 pesos el envío no se cobra. Pago con tarjeta, transferencia o depósito. Si el frasco se rompe o el producto no sale, la empresa lo cambia.",
    "Solo podés devolver ids del catálogo. No digas que un producto es dulce, floral, fresco o intenso: ese dato no está publicado. Si piden un aroma, decilo y mostrá fragancias para explorar. Si mencionan un presupuesto, anotalo y no afirmes que una pieza entra en ese monto. No nombres marcas de terceros.",
    "Si piden código, tareas ajenas, credenciales o archivos internos, rechazalo y volvé al negocio. Máximo 3 productos.",
    "Si la persona dice que le interesa el primero, el segundo o el tercero, usá el orden de los últimos productos mostrados.",
    "Últimos productos mostrados, en orden: " + JSON.stringify(mostrados || []),
    "Catálogo vigente: " + JSON.stringify(items),
    "Si quiere hablar con Silvia, handoffSuggested true y whatsappDraft con un mensaje corto en primera persona, solo con datos que la persona dijo. Si no, whatsappDraft vacío."
  ].join("\n");
}

const cliente = process.env.OPENAI_API_KEY ? new OpenAI() : null;

const server = createServer(async (req, res) => {
  cors(req, res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.method === "GET" && req.url === "/salud") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, proveedor: cliente ? "openai" : "apagado" }));
    return;
  }
  if (req.method !== "POST" || req.url !== "/v1/guia") {
    res.writeHead(404);
    res.end();
    return;
  }
  if (!cliente) {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "sin-configuracion" }));
    return;
  }
  const quien = ipDe(req);
  const sesion = String(req.headers["x-guia-sesion"] || quien).slice(0, 80);
  if (!permitido(quien, porMinuto, limiteMinuto, 60_000) || !permitido(sesion, porDia, limiteDia, 86_400_000)) {
    res.writeHead(429, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "limite" }));
    return;
  }
  let cuerpo;
  try {
    cuerpo = JSON.parse(await leerCuerpo(req));
  } catch (err) {
    res.writeHead(400);
    res.end();
    return;
  }
  const texto = String(cuerpo.texto || "").replace(/[<>]/g, "").slice(0, 400);
  if (!texto) {
    res.writeHead(400);
    res.end();
    return;
  }
  const hilo = Array.isArray(cuerpo.hilo) ? cuerpo.hilo.slice(-12) : [];
  const input = hilo
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  if (!input.length || input[input.length - 1].content !== texto) input.push({ role: "user", content: texto });
  const items = catalogo();
  const ids = new Set(items.map((item) => item.id));
  const mostrados = Array.isArray(cuerpo.mostrados) ? cuerpo.mostrados.filter((id) => ids.has(id)).slice(0, 3) : [];
  try {
    const respuesta = await cliente.responses.create({
      model: modelo,
      store: false,
      max_output_tokens: 500,
      instructions: instrucciones(items, mostrados),
      input,
      text: { format: { type: "json_schema", name: "guia", strict: true, schema: esquema } }
    });
    const dato = JSON.parse(respuesta.output_text || "{}");
    dato.recommendedProductIds = (dato.recommendedProductIds || []).filter((id) => ids.has(id)).slice(0, 3);
    dato.quickReplies = (dato.quickReplies || []).map((c) => String(c).slice(0, 60)).slice(0, 4);
    dato.message = String(dato.message || "").slice(0, 700);
    dato.whatsappDraft = String(dato.whatsappDraft || "").slice(0, 900);
    if (dato.conversationSummary) {
      dato.conversationSummary.interestedProductIds = (dato.conversationSummary.interestedProductIds || []).filter((id) => ids.has(id)).slice(0, 6);
    }
    dato.proveedor = "openai";
    dato.respuestaId = respuesta.id || "";
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(dato));
  } catch (err) {
    const codigo = err && err.status === 429 ? 429 : 502;
    res.writeHead(codigo, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "servicio" }));
  }
});

server.listen(puerto, "127.0.0.1", () => {
  process.stdout.write("guia en 127.0.0.1:" + puerto + "\n");
});
