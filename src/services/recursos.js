// Las secciones administrables. Cada campo indica cómo se valida.
const { pool } = require("../../db");
const { ErrorPeticion } = require("../utils/errores");
const { limpiarHuerfanos } = require("./archivos");
const c = require("./campos");

const RECURSOS = {
  formacion: {
    conSlug: true,
    orden: "COALESCE(COALESCE(fecha_fin, fecha_inicio) < CURRENT_DATE, false), fecha_inicio ASC NULLS LAST, id DESC",
    campos: {
      tipo: c.opcion("Tipo", ["curso", "diplomado", "maestria"]),
      titulo: c.texto("Título", 250, true),
      resumen: c.texto("Resumen", 500),
      contenido: c.contenido,
      modalidad: c.opcion("Modalidad", ["virtual", "presencial", "hibrida"]),
      fecha_inicio: c.fecha("Fecha de inicio"),
      fecha_fin: c.fecha("Fecha de cierre"),
      duracion: c.texto("Duración", 120),
      docentes: c.texto("Docentes", 500),
      institucion: c.texto("Institución que certifica", 250),
      inversion: c.texto("Inversión", 250),
      url_inscripcion: c.enlace("Enlace de inscripción"),
      id_imagen: c.archivo,
      id_pdf: c.archivo,
      publicado: c.logico,
    },
    revisar(d) {
      if (d.fecha_inicio && d.fecha_fin && d.fecha_fin < d.fecha_inicio) throw new ErrorPeticion("La fecha de cierre no puede ser anterior a la de inicio.");
    },
  },
  publicacion: {
    conSlug: true,
    orden: "fecha DESC, id DESC",
    campos: {
      tipo: c.opcion("Tipo", ["noticia", "editorial", "webinar"]),
      titulo: c.texto("Título", 250, true),
      resumen: c.texto("Resumen", 500),
      contenido: c.contenido,
      autor: c.texto("Autor", 200),
      fecha: c.fecha("Fecha de publicación", true),
      fecha_evento: c.fecha("Fecha del webinar"),
      url_inscripcion: c.enlace("Enlace de inscripción"),
      id_imagen: c.archivo,
      publicado: c.logico,
    },
  },
  album: {
    conSlug: true,
    orden: "fecha DESC, id DESC",
    campos: {
      titulo: c.texto("Título", 250, true),
      descripcion: c.texto("Descripción", 1000),
      fecha: c.fecha("Fecha", true),
      fotos: c.lista("Fotos", { id_imagen: c.obligatorio("Foto", c.archivo), leyenda: c.texto("Leyenda", 300) }, 200),
      publicado: c.logico,
    },
    revisar(d) {
      if (d.publicado && !d.fotos.length) throw new ErrorPeticion("Agrega al menos una foto antes de publicar el álbum.");
      d.fotos = JSON.stringify(d.fotos);
    },
  },
  pagina: {
    conSlug: true,
    orden: "orden, id",
    campos: {
      titulo: c.texto("Título", 250, true),
      resumen: c.texto("Resumen", 500),
      orden: c.entero("Orden"),
      seccion: (v) => c.opcion("Sección", ["menu", "consejo"])(v ?? "menu"),
      id_imagen: c.archivo,
      bloques: c.lista("Bloques", {
        tipo: c.opcion("Tipo de bloque", ["texto", "linea", "personas", "logos", "tarjetas", "videos", "consejos", "articulos"]),
        titulo: c.texto("Título del bloque", 250),
        contenido: c.contenido,
        tema: c.texto("Tema", 80),
        items: c.lista("Elementos", {
          titulo: c.texto("Nombre o título", 400),
          detalle: c.texto("Detalle", 250),
          texto: c.texto("Texto", 3000),
          pais: c.texto("País", 80),
          imagen: c.archivo,
          url: c.enlaceOInterno("Enlace"),
        }, 300),
      }, 40),
      publicado: c.logico,
    },
    revisar(d) {
      if (d.publicado && !d.bloques.length) throw new ErrorPeticion("Agrega al menos un bloque antes de publicar la página.");
      d.bloques = JSON.stringify(d.bloques);
    },
  },
  articulo: {
    conSlug: true,
    orden: "fecha DESC, id DESC",
    campos: {
      titulo: c.texto("Título", 250, true),
      resumen: c.texto("Resumen", 500),
      contenido: c.contenido,
      autor: c.texto("Autor", 200),
      fecha: c.fecha("Fecha de publicación", true),
      temas: c.etiquetas("Temas", 15),
      id_imagen: c.archivo,
      publicado: c.logico,
    },
    revisar(d) { d.temas = JSON.stringify(d.temas); },
  },
  evento: {
    conSlug: true,
    orden: "fecha_inicio DESC, id DESC",
    campos: {
      titulo: c.texto("Título", 250, true),
      tipo: c.texto("Tipo", 80),
      fecha_inicio: c.fecha("Fecha de inicio", true),
      fecha_fin: c.fecha("Fecha de cierre"),
      lugar: c.texto("Lugar", 250),
      url: c.enlaceOInterno("Enlace del evento"),
      contenido: c.contenido,
      id_imagen: c.archivo,
      publicado: c.logico,
    },
    revisar(d) {
      if (d.fecha_fin && d.fecha_fin < d.fecha_inicio) throw new ErrorPeticion("La fecha de cierre no puede ser anterior a la de inicio.");
    },
  },
  miembro: {
    orden: "directiva DESC, orden, id",
    campos: {
      nombre: c.texto("Nombre", 160, true),
      cargo: c.texto("Cargo", 120, true),
      pais: c.texto("País", 80, true),
      directiva: c.logico,
      orden: c.entero("Orden"),
      id_imagen: c.archivo,
    },
  },
  pregunta: {
    orden: "orden, id",
    campos: {
      categoria: c.texto("Tema", 80, true),
      pregunta: c.texto("Pregunta", 250, true),
      variantes: c.etiquetas("Otras formas de preguntarlo", 30, 200),
      respuesta: c.texto("Respuesta", 3000, true),
      fuente: c.texto("Fuentes", 1500),
      enlace: c.enlaceOInterno("Página relacionada"),
      destacada: c.logico,
      orden: c.entero("Orden"),
    },
    revisar(d) { d.variantes = JSON.stringify(d.variantes); },
  },
};

function crearSlug(titulo) {
  return titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120).replace(/-+$/, "") || "contenido";
}

function validar(r, datos) {
  const limpio = {};
  for (const [campo, regla] of Object.entries(r.campos)) limpio[campo] = regla(datos?.[campo]);
  r.revisar?.(limpio);
  return limpio;
}

async function transaccion(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const v = await fn(client);
    await client.query("COMMIT");
    return v;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    if (e.code === "23503") throw new ErrorPeticion("Uno de los archivos ya no existe. Vuelve a subirlo.");
    throw e;
  } finally { client.release(); }
}

const PESADOS = ["contenido"];
/** En listados se omite el contenido completo; de los bloques queda solo lo que muestran las fichas de los consejos. */
async function listar(tabla, { soloPublicados }) {
  const r = RECURSOS[tabla];
  const columnas = ["id::integer", ...(r.conSlug ? ["slug"] : []), ...Object.keys(r.campos).filter((k) => !PESADOS.includes(k))];
  const bloques = columnas.indexOf("bloques");
  if (bloques >= 0) columnas[bloques] = "CASE WHEN seccion = 'consejo' THEN (SELECT b->'items'->0 FROM jsonb_array_elements(bloques) b WHERE b->>'tipo' = 'personas' LIMIT 1) END AS autoridad";
  const filtro = soloPublicados && r.campos.publicado ? "WHERE publicado" : "";
  return (await pool.query(`SELECT ${columnas.join(", ")} FROM ${tabla} ${filtro} ORDER BY ${r.orden}`)).rows;
}

async function obtener(tabla, columna, valor, { soloPublicados = false } = {}) {
  const r = (await pool.query(`SELECT *, id::integer AS id FROM ${tabla} WHERE ${columna}=$1 ${soloPublicados ? "AND publicado" : ""}`, [valor])).rows[0];
  if (!r) throw new ErrorPeticion("No encontramos este contenido.", 404);
  return r;
}

async function crear(tabla, datos) {
  const r = RECURSOS[tabla];
  const d = validar(r, datos);
  return transaccion(async (client) => {
    if (r.conSlug) {
      const base = crearSlug(d.titulo);
      const usados = new Set((await client.query(`SELECT slug FROM ${tabla} WHERE slug LIKE $1`, [`${base}%`])).rows.map((x) => x.slug));
      d.slug = base;
      for (let n = 2; usados.has(d.slug); n++) d.slug = `${base}-${n}`;
    }
    const k = Object.keys(d);
    return (await client.query(`INSERT INTO ${tabla} (${k.join(", ")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id::integer`, Object.values(d))).rows[0];
  });
}

/** El slug no cambia al editar el título: los enlaces ya compartidos siguen funcionando. */
async function actualizar(tabla, id, datos) {
  const d = validar(RECURSOS[tabla], datos);
  return transaccion(async (client) => {
    const k = Object.keys(d);
    const r = await client.query(`UPDATE ${tabla} SET ${k.map((x, i) => `${x}=$${i + 1}`).join(", ")} WHERE id=$${k.length + 1} RETURNING id::integer`, [...Object.values(d), id]);
    if (!r.rowCount) throw new ErrorPeticion("Este contenido ya no existe.", 404);
    await limpiarHuerfanos(client);
    return r.rows[0];
  });
}

async function eliminar(tabla, id) {
  return transaccion(async (client) => {
    const r = await client.query(`DELETE FROM ${tabla} WHERE id=$1`, [id]);
    if (!r.rowCount) throw new ErrorPeticion("Este contenido ya no existe.", 404);
    await limpiarHuerfanos(client);
  });
}

module.exports = { listar, obtener, crear, actualizar, eliminar, crearSlug };
