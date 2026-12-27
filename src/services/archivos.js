const sharp = require("sharp");
const { ErrorPeticion } = require("../utils/errores");

async function insertar(client, nombre, mime, datos) {
  const r = await client.query("INSERT INTO archivo (nombre, mime, datos) VALUES ($1,$2,$3) RETURNING id, nombre", [nombre.slice(0, 255), mime, datos]);
  return r.rows[0];
}

/** Convierte cualquier imagen admitida a WebP de 1600 px como máximo. */
async function guardarImagen(client, bytes, nombre) {
  let datos;
  try { datos = await sharp(bytes).rotate().resize({ width: 1600, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(); }
  catch { throw new ErrorPeticion("El archivo no es una imagen válida."); }
  return insertar(client, nombre, "image/webp", datos);
}

async function guardarPdf(client, bytes, nombre) {
  if (bytes.toString("latin1", 0, 5) !== "%PDF-") throw new ErrorPeticion("El archivo no es un PDF válido.");
  return insertar(client, nombre, "application/pdf", bytes);
}

/** Archivos de la semilla: ya están optimizados. */
const guardarOriginal = (client, bytes, nombre) => insertar(client, nombre, nombre.endsWith(".pdf") ? "application/pdf" : "image/webp", bytes);

/** Borra archivos que nadie usa. Los recientes se respetan: pueden ser de un formulario abierto. */
async function limpiarHuerfanos(client) {
  await client.query(`
    DELETE FROM archivo a WHERE a.creado < now() - INTERVAL '1 day'
      AND NOT EXISTS (SELECT 1 FROM formacion f WHERE f.id_imagen=a.id OR f.id_pdf=a.id OR position(a.id::text IN f.contenido) > 0)
      AND NOT EXISTS (SELECT 1 FROM publicacion p WHERE p.id_imagen=a.id OR position(a.id::text IN p.contenido) > 0)
      AND NOT EXISTS (SELECT 1 FROM album g WHERE position(a.id::text IN g.fotos::text) > 0)
      AND NOT EXISTS (SELECT 1 FROM sitio s WHERE position(a.id::text IN s.datos::text) > 0)
      AND NOT EXISTS (SELECT 1 FROM articulo t WHERE t.id_imagen=a.id OR position(a.id::text IN t.contenido) > 0)
      AND NOT EXISTS (SELECT 1 FROM evento e WHERE e.id_imagen=a.id OR position(a.id::text IN e.contenido) > 0)
      AND NOT EXISTS (SELECT 1 FROM pagina q WHERE q.id_imagen=a.id OR position(a.id::text IN q.bloques::text) > 0)
      AND NOT EXISTS (SELECT 1 FROM miembro m WHERE m.id_imagen=a.id)`);
}

module.exports = { guardarImagen, guardarPdf, guardarOriginal, limpiarHuerfanos };
