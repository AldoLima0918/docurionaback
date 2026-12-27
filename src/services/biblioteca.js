// Documentos que el asistente consulta para responder preguntas escritas.
const { pool, query } = require("../../db");
const { ErrorPeticion } = require("../utils/errores");

const LARGO = 1800;
/** Las listas de referencias no responden nada y ensucian la búsqueda. */
const esBibliografia = (t) => (t.match(/\bet al\b|doi[:.]|\b(?:19|20)\d\d;\s?\d+/gi) ?? []).length > t.length / 220;

/** Divide el texto de cada página en pasajes de unos 1.800 caracteres que terminan en una frase completa. */
function trocear(paginas) {
  const pasajes = [];
  paginas.forEach((hoja, i) => {
    let t = hoja.replace(/\u0000/g, "").replace(/\u00ad/g, "").replace(/-\n(?=\p{Ll})/gu, "").replace(/\s+/g, " ").trim();
    while (t) {
      let corte = t.length;
      if (corte > LARGO * 1.3) {
        const punto = t.lastIndexOf(". ", LARGO);
        corte = punto > LARGO / 2 ? punto + 1 : LARGO;
      }
      const texto = t.slice(0, corte).trim();
      if (texto.length > 120 && !esBibliografia(texto)) pasajes.push({ pagina: i + 1, texto });
      t = t.slice(corte).trim();
    }
  });
  return pasajes;
}

async function guardarDocumento(client, { titulo, cita = "", idioma, prioridad = 1, pasajes }) {
  const { id } = (await client.query("INSERT INTO documento (titulo, cita, idioma, prioridad) VALUES ($1,$2,$3,$4) RETURNING id::integer", [titulo, cita, idioma, prioridad])).rows[0];
  await client.query(
    `INSERT INTO pasaje (id_documento, pagina, texto, busqueda)
     SELECT $1, p, t, to_tsvector($4::regconfig, t) FROM unnest($2::integer[], $3::text[]) AS x(p, t)`,
    [id, pasajes.map((p) => p.pagina), pasajes.map((p) => p.texto), idioma === "es" ? "spanish" : "english"]);
  return { id, pasajes: pasajes.length };
}

/** Agrega un PDF desde el panel. */
async function agregarPdf(bytes, datos) {
  const titulo = typeof datos?.titulo === "string" ? datos.titulo.trim() : "";
  const cita = typeof datos?.cita === "string" ? datos.cita.trim() : "";
  if (!titulo) throw new ErrorPeticion("Escribe el título del documento.");
  if (titulo.length > 250 || cita.length > 250) throw new ErrorPeticion("El título y la cita admiten hasta 250 caracteres.");
  if (bytes.toString("latin1", 0, 5) !== "%PDF-") throw new ErrorPeticion("El archivo no es un PDF válido.");
  const { extractText, getDocumentProxy } = await import("unpdf");
  let paginas;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: 0 });
    paginas = (await extractText(pdf, { pages: Array.from({ length: Math.min(pdf.numPages, 400) }, (_, i) => i + 1) })).text;
  } catch { throw new ErrorPeticion("No se pudo leer el PDF. Puede estar dañado o protegido con contraseña."); }
  const pasajes = trocear(paginas);
  if (!pasajes.length) throw new ErrorPeticion("El PDF no tiene texto que se pueda leer. Si es un escaneo, sube una versión con texto.");
  const muestra = pasajes.slice(0, 20).map((p) => p.texto).join(" ").toLowerCase();
  const contar = (re) => (muestra.match(re) ?? []).length;
  const idioma = contar(/\b(el|los|las|que|para|con|una)\b/g) > contar(/\b(the|of|and|with|for|was)\b/g) ? "es" : "en";
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const r = await guardarDocumento(client, { titulo, cita, idioma, prioridad: 2, pasajes });
    await client.query("COMMIT");
    return r;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    if (e.code === "23505") throw new ErrorPeticion("Ya hay un documento con ese título.");
    throw e;
  } finally { client.release(); }
}

const listarDocumentos = async () => (await query(
  `SELECT d.id::integer, d.titulo, d.cita, d.idioma, d.creado, (SELECT count(*)::integer FROM pasaje p WHERE p.id_documento=d.id) AS pasajes
   FROM documento d ORDER BY d.prioridad DESC, d.titulo`)).rows;

async function eliminarDocumento(id) {
  if (!(await query("DELETE FROM documento WHERE id=$1", [id])).rowCount) throw new ErrorPeticion("Este documento ya no existe.", 404);
}

/** Los pasajes más cercanos a los términos, con un máximo de tres por documento. */
async function buscarPasajes(es, en, limite = 10) {
  const unir = (t) => t.map((x) => x.replace(/["\\]/g, " ").trim()).filter(Boolean).join(" OR ");
  return (await query(
    `WITH q AS (SELECT websearch_to_tsquery('spanish', $1) AS es, websearch_to_tsquery('english', $2) AS en),
     r AS (
       SELECT p.texto, p.pagina, d.titulo, d.cita,
         ts_rank_cd(p.busqueda, CASE WHEN d.idioma='es' THEN q.es ELSE q.en END, 1) * (1 + 0.35 * d.prioridad) AS puntos,
         d.id AS documento
       FROM pasaje p JOIN documento d ON d.id=p.id_documento, q
       WHERE (d.idioma='es' AND p.busqueda @@ q.es) OR (d.idioma='en' AND p.busqueda @@ q.en)
     ), n AS (SELECT *, row_number() OVER (PARTITION BY documento ORDER BY puntos DESC) AS puesto FROM r)
     SELECT titulo, cita, pagina, texto FROM n WHERE puesto <= 3 ORDER BY puntos DESC LIMIT $3`,
    [unir(es), unir(en), limite])).rows;
}

module.exports = { trocear, guardarDocumento, agregarPdf, listarDocumentos, eliminarDocumento, buscarPasajes };
