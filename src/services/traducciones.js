// Traducciones del contenido, guardadas por párrafo: el texto en español es la clave.
// Al corregir un párrafo en español, solo ese queda pendiente; los demás conservan su traducción.
const { createHash } = require("crypto");
const { query } = require("../../db");
const { ErrorPeticion } = require("../utils/errores");
const { limpiarHtml } = require("../utils/html");

const IDIOMAS = ["en", "pt"];
const clave = (t) => createHash("md5").update(t).digest("hex");
const seTraduce = (t) => /\p{L}{2}/u.test(t.replace(/<[^>]+>|https?:\/\/\S+|\S+@\S+/g, ""));

const texto = (v, fn) => (typeof v === "string" && seTraduce(v) ? fn(v.trim(), false) : v);
const BLOQUE = /(<\/?(?:p|h2|h3|ul|ol|li|blockquote|table|thead|tbody|tr|th|td|figure|figcaption|iframe|img|br)\b[^>]*>)/;
/** Las etiquetas de un fragmento abren y cierran dentro de él. */
function equilibrado(t) {
  const pila = [];
  for (const [, cierra, nombre] of t.matchAll(/<(\/?)(\w+)[^>]*>/g)) {
    if (!cierra) pila.push(nombre);
    else if (pila.pop() !== nombre) return false;
  }
  return !pila.length;
}
/** Traduce el texto de cada bloque y deja intactas las imágenes, las tablas y la estructura. */
function html(v, fn) {
  if (typeof v !== "string") return v;
  return v.split(BLOQUE).map((parte, i) => {
    if (i % 2 || !seTraduce(parte)) return parte;
    let [, antes, centro, despues] = /^([\s\u00a0]*)([^]*?)([\s\u00a0]*)$/.exec(parte);
    // Una negrita o un enlace que envuelve todo el fragmento no forma parte del texto.
    for (;;) {
      const m = /^(<\w+[^>]*>)([^]*)(<\/\w+>)$/.exec(centro);
      if (m && equilibrado(centro) && equilibrado(m[2])) { antes += m[1]; centro = m[2]; despues = m[3] + despues; continue; }
      const suelta = !equilibrado(centro) && (/^(<[^>]+>)([^]+)$/.exec(centro) ?? /^([^]+?)(<[^>]+>)$/.exec(centro));
      if (!suelta) break;
      if (centro.startsWith("<")) { antes += suelta[1]; centro = suelta[2]; } else { centro = suelta[1]; despues = suelta[2] + despues; }
    }
    return antes + fn(centro, true) + despues;
  }).join("");
}
const cada = (campos) => (v, fn) => (Array.isArray(v) ? v.map((f) => aplicarCampos(campos, f, fn)) : v);
const aplicarCampos = (campos, fila, fn) => {
  const r = { ...fila };
  for (const [k, regla] of Object.entries(campos)) if (r[k] !== undefined && r[k] !== null) r[k] = regla(r[k], fn, fila);
  return r;
};
const listaTextos = (v, fn) => (Array.isArray(v) ? v.map((t) => texto(t, fn)) : v);

// Los nombres de personas e instituciones no se traducen. El país lo traduce el sitio.
const PERSONA = { detalle: texto, texto };
const BLOQUES = cada({
  titulo: texto, contenido: html,
  items: (v, fn, b) => cada(["personas", "logos"].includes(b.tipo) ? PERSONA : { titulo: texto, ...PERSONA })(v, fn),
});
const CAMPOS = {
  formacion: { titulo: texto, resumen: texto, duracion: texto, docentes: texto, institucion: texto, inversion: texto, contenido: html },
  publicacion: { titulo: texto, resumen: texto, contenido: html },
  album: { titulo: texto, descripcion: texto, fotos: cada({ leyenda: texto }) },
  pagina: { titulo: texto, resumen: texto, bloques: BLOQUES, autoridad: (v, fn) => aplicarCampos(PERSONA, v, fn) },
  articulo: { titulo: texto, temas_texto: listaTextos, resumen: texto, contenido: html },
  evento: { titulo: texto, tipo: texto, lugar: texto, contenido: html },
  miembro: { cargo: texto },
  pregunta: { categoria: texto, pregunta: texto, respuesta: texto, variantes: listaTextos },
  sitio: { portada_titulo: texto, portada_texto: texto, consejo_intro: texto, mision: texto, vision: texto, plan: cada({ titulo: texto, texto }), actividades: texto, enlaces: cada({ texto }) },
};
/** Los temas se siguen usando en español para filtrar; `temas_texto` es lo que se muestra. */
const preparar = (tabla, fila) => (tabla === "articulo" && fila.temas ? { ...fila, temas_texto: fila.temas } : fila);

function fragmentos(tabla, fila) {
  const vistos = new Map();
  aplicarCampos(CAMPOS[tabla], preparar(tabla, fila), (t, rico) => { if (!vistos.has(t)) vistos.set(t, rico); return t; });
  return [...vistos].map(([original, rico]) => ({ original, rico }));
}

async function buscar(idioma, originales) {
  if (!originales.length) return new Map();
  const { rows } = await query("SELECT original, texto, automatica FROM traduccion WHERE idioma=$1 AND clave = ANY($2::bpchar[])", [idioma, originales.map(clave)]);
  return new Map(rows.map((r) => [r.original, r]));
}

/** Devuelve las filas en el idioma pedido. Lo que no tiene traducción queda en español. */
async function traducir(tabla, filas, idioma) {
  if (!IDIOMAS.includes(idioma)) return filas;
  const hechas = await buscar(idioma, [...new Set(filas.flatMap((f) => fragmentos(tabla, f).map((x) => x.original)))]);
  return filas.map((f) => aplicarCampos(CAMPOS[tabla], preparar(tabla, f), (t) => hechas.get(t)?.texto ?? t));
}

/** Una ficha completa, con cuánto de ella está traducido. */
async function traducirFicha(tabla, fila, idioma) {
  if (!IDIOMAS.includes(idioma)) return fila;
  const partes = fragmentos(tabla, fila);
  const hechas = await buscar(idioma, partes.map((x) => x.original));
  const largo = (l) => l.reduce((s, x) => s + x.original.length, 0);
  const falta = partes.filter((x) => !hechas.has(x.original));
  return {
    ...aplicarCampos(CAMPOS[tabla], preparar(tabla, fila), (t) => hechas.get(t)?.texto ?? t),
    traduccion: { estado: !falta.length ? "completa" : largo(falta) > largo(partes) / 2 ? "pendiente" : "parcial", automatica: [...hechas.values()].some((x) => x.automatica) },
  };
}

/** Para el panel: cada fragmento con sus traducciones. */
async function paraEditar(tabla, fila) {
  const partes = fragmentos(tabla, fila);
  const [en, pt] = await Promise.all(IDIOMAS.map((i) => buscar(i, partes.map((x) => x.original))));
  const dato = (m, t) => { const r = m.get(t); return r ? { texto: r.texto, automatica: r.automatica } : null; };
  return partes.map((x) => ({ ...x, en: dato(en, x.original), pt: dato(pt, x.original) }));
}

async function guardar(idioma, pares, automatica) {
  if (!pares.length) return;
  await query(
    `INSERT INTO traduccion (idioma, clave, original, texto, automatica) SELECT $1, k, o, t, $5 FROM unnest($2::text[], $3::text[], $4::text[]) AS x(k, o, t)
     ON CONFLICT (idioma, clave) DO UPDATE SET texto=EXCLUDED.texto, automatica=EXCLUDED.automatica`,
    [idioma, pares.map((p) => clave(p.original)), pares.map((p) => p.original), pares.map((p) => p.texto), automatica]);
}

/** Carga las traducciones iniciales: { original: [inglés, portugués] }. */
async function sembrarTraducciones(client, semilla) {
  const originales = Object.keys(semilla);
  let nuevas = 0;
  for (const [n, idioma] of IDIOMAS.entries()) {
    nuevas += (await client.query(
      "INSERT INTO traduccion (idioma, clave, original, texto, automatica) SELECT $1, k, o, t, true FROM unnest($2::text[], $3::text[], $4::text[]) AS x(k, o, t) ON CONFLICT DO NOTHING",
      [idioma, originales.map(clave), originales, originales.map((o) => semilla[o][n])])).rowCount;
  }
  return nuevas;
}

/** Guarda lo que escribió una persona. Un texto vacío quita la traducción. */
async function guardarEditadas(tabla, fila, datos) {
  if (!IDIOMAS.includes(datos?.idioma) || !Array.isArray(datos.textos)) throw new ErrorPeticion("Elige un idioma válido.");
  const permitidos = new Map(fragmentos(tabla, fila).map((x) => [x.original, x.rico]));
  const pares = datos.textos.map((p) => {
    if (typeof p?.texto !== "string" || !permitidos.has(p.original)) throw new ErrorPeticion("El texto en español cambió. Vuelve a abrir la traducción.");
    const limpio = permitidos.get(p.original) ? limpiarHtml(p.texto).replace(/<\/?(?:p|h2|h3|ul|ol|li|blockquote|table|thead|tbody|tr|th|td|figure|figcaption|iframe|img|br)\b[^>]*>/g, " ") : p.texto;
    if (limpio.length > 20000) throw new ErrorPeticion("El contenido es demasiado largo.");
    return { original: p.original, texto: limpio.trim() };
  });
  await guardar(datos.idioma, pares.filter((p) => p.texto), false);
  await query("DELETE FROM traduccion WHERE idioma=$1 AND clave = ANY($2::bpchar[])", [datos.idioma, pares.filter((p) => !p.texto).map((p) => clave(p.original))]);
}

/** Fragmentos totales y traducidos de cada ficha, para el resumen del panel. */
async function avance(tabla, filas) {
  const partes = filas.map((f) => fragmentos(tabla, f).map((x) => clave(x.original)));
  const { rows } = await query("SELECT idioma, clave FROM traduccion WHERE clave = ANY($1::bpchar[])", [[...new Set(partes.flat())]]);
  const hechas = Object.fromEntries(IDIOMAS.map((i) => [i, new Set(rows.filter((r) => r.idioma === i).map((r) => r.clave))]));
  return filas.map((f, n) => ({ id: f.id, total: partes[n].length, en: partes[n].filter((k) => hechas.en.has(k)).length, pt: partes[n].filter((k) => hechas.pt.has(k)).length }));
}

module.exports = { IDIOMAS, CAMPOS, fragmentos, traducir, traducirFicha, paraEditar, guardar, guardarEditadas, avance, buscar, sembrarTraducciones };
