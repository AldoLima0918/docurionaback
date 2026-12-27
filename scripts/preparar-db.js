// Crea la base si no existe, aplica base.sql y carga el contenido inicial en las tablas vacías.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { Client } = require("pg");
const { pool, configuracion } = require("../db");
const { guardarImagen, guardarOriginal } = require("../src/services/archivos");
const { crearSlug } = require("../src/services/recursos");
const { guardarDocumento } = require("../src/services/biblioteca");
const { sembrarTraducciones } = require("../src/services/traducciones");

const raiz = path.join(__dirname, "..");
const leer = (n) => JSON.parse(fs.readFileSync(path.join(raiz, "semilla", n), "utf8"));

async function crearBase() {
  const nombre = configuracion.database;
  if (!/^[a-z_][a-z0-9_]*$/.test(nombre || "")) throw new Error("DB_NAME debe usar solo minúsculas, números y guion bajo.");
  const c = new Client({ ...configuracion, database: "postgres" });
  await c.connect();
  try {
    if (!(await c.query("SELECT 1 FROM pg_database WHERE datname=$1", [nombre])).rowCount) {
      await c.query(`CREATE DATABASE ${nombre}`);
      console.log(`Base ${nombre} creada.`);
    }
  } finally { await c.end(); }
}

async function sembrar(client) {
  const vacia = async (t) => !(await client.query(`SELECT 1 FROM ${t} LIMIT 1`)).rowCount;
  if (await vacia("miembro")) {
    for (const [i, m] of leer("miembros.json").entries()) {
      await client.query("INSERT INTO miembro (nombre, cargo, pais, directiva, orden) VALUES ($1,$2,$3,$4,$5)",
        [m.nombre, m.cargo ?? "Miembro activo", m.pais, m.directiva ?? false, i]);
    }
    console.log("Miembros cargados.");
  }
  if (await vacia("publicacion")) {
    const imagen = async (n) => (await guardarImagen(client, fs.readFileSync(path.join(raiz, "semilla", "img", n)), n)).id;
    for (const p of leer("publicaciones.json")) {
      let contenido = p.contenido;
      for (const n of new Set([...contenido.matchAll(/semilla:([\w.-]+)/g)].map((m) => m[1]))) {
        contenido = contenido.split(`semilla:${n}`).join(`/api/archivos/${await imagen(n)}`);
      }
      await client.query(
        `INSERT INTO publicacion (slug, tipo, titulo, resumen, contenido, autor, fecha, fecha_evento, url_inscripcion, id_imagen, publicado)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)`,
        [p.slug, p.tipo, p.titulo, p.resumen.slice(0, 500), contenido, p.autor, p.fecha, p.fecha_evento, p.url_inscripcion, p.imagen ? await imagen(p.imagen) : null]);
    }
    console.log("Publicaciones cargadas.");
  }
  // Artículos, eventos y páginas comparten imágenes: cada archivo se guarda una sola vez.
  const ids = new Map();
  const archivo = async (n) => {
    if (!n) return null;
    if (!ids.has(n)) {
      const ruta = ["siac", "paginas"].map((d) => path.join(raiz, "semilla", d, n)).find((r) => fs.existsSync(r));
      ids.set(n, ruta ? (await guardarOriginal(client, fs.readFileSync(ruta), n)).id : null);
    }
    return ids.get(n);
  };
  const conArchivos = async (html) => {
    for (const n of new Set([...html.matchAll(/semilla:([\w.-]+)/g)].map((m) => m[1]))) html = html.split(`"semilla:${n}"`).join(`"/api/archivos/${await archivo(n)}"`);
    return html;
  };
  if (await vacia("articulo")) {
    for (const a of leer("articulos.json")) {
      await client.query("INSERT INTO articulo (slug, titulo, resumen, contenido, autor, fecha, temas, id_imagen, publicado) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true)",
        [a.slug, a.titulo, a.resumen, await conArchivos(a.contenido), a.autor, a.fecha, JSON.stringify(a.temas), await archivo(a.imagen)]);
    }
    console.log("Artículos cargados.");
  }
  if (await vacia("evento")) {
    for (const [i, e] of leer("eventos.json").entries()) {
      await client.query("INSERT INTO evento (slug, titulo, tipo, fecha_inicio, fecha_fin, lugar, url, contenido, id_imagen, publicado) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true)",
        [`${crearSlug(e.titulo)}-${i + 1}`, e.titulo, e.tipo, e.fecha_inicio, e.fecha_fin, e.lugar, e.url, await conArchivos(e.contenido), await archivo(e.imagen)]);
    }
    console.log("Calendario cargado.");
  }
  if (await vacia("pagina")) {
    for (const [i, p] of leer("paginas.json").entries()) {
      for (const b of p.bloques) {
        b.contenido = await conArchivos(b.contenido);
        for (const x of b.items) x.imagen = await archivo(x.imagen);
      }
      await client.query("INSERT INTO pagina (slug, titulo, resumen, orden, seccion, id_imagen, bloques, publicado) VALUES ($1,$2,$3,$4,$5,$6,$7,true)",
        [p.slug, p.titulo, p.resumen, (i + 1) * 10, p.seccion, await archivo(p.imagen), JSON.stringify(p.bloques)]);
    }
    console.log("Páginas de la SIAC cargadas.");
  }
  if (await vacia("pregunta")) {
    for (const p of leer("preguntas.json")) {
      await client.query("INSERT INTO pregunta (categoria, pregunta, variantes, respuesta, fuente, enlace, destacada, orden) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
        [p.categoria, p.pregunta, JSON.stringify(p.variantes), p.respuesta, p.fuente, p.enlace, p.destacada, p.orden]);
    }
    console.log("Preguntas del asistente cargadas.");
  }
  if (await vacia("documento")) {
    for (const d of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(raiz, "semilla", "biblioteca.json.gz"))))) await guardarDocumento(client, d);
    console.log("Biblioteca del asistente cargada.");
  }
  // Solo agrega lo que falta: nunca pisa una traducción corregida desde el panel.
  const nuevas = await sembrarTraducciones(client, leer("traducciones.json"));
  if (nuevas) console.log(`Traducciones cargadas: ${nuevas}.`);
}

(async () => {
  await crearBase();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(fs.readFileSync(path.join(raiz, "base.sql"), "utf8"));
    await sembrar(client);
    await client.query("COMMIT");
    console.log("Base lista.");
  } catch (e) { await client.query("ROLLBACK"); throw e; }
  finally { client.release(); }
})().catch((e) => { console.error("No se pudo preparar la base:", e.message); process.exitCode = 1; }).finally(() => pool.end());
