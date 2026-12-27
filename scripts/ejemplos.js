// Programas, una noticia y un álbum ficticios para ver el sitio completo. No son oferta real del Consejo.
//   npm run ejemplos          los carga (o los vuelve a crear)
//   npm run ejemplos:quitar   los borra
const fs = require("fs");
const path = require("path");
const { pool } = require("../db");
const { guardarImagen, guardarPdf } = require("../src/services/archivos");

const AVISO = "Programa de ejemplo: los datos son ficticios y sirven para mostrar el diseño.";
const IMG = path.join(__dirname, "..", "semilla", "img");

const PROGRAMAS = [
  {
    slug: "ejemplo-curso-prescripcion", tipo: "curso", modalidad: "virtual", imagen: "hiit-versus-mict-en-insuficiencia-cardia.webp",
    titulo: "Prescripción del ejercicio en rehabilitación cardíaca", resumen: "De la evaluación inicial al plan de entrenamiento: intensidad, volumen y progresión para cada paciente.",
    inicio: "2027-02-08", fin: "2027-03-19", duracion: "40 horas, 6 semanas", inversion: "USD 120", url: "https://example.com/inscripcion", pdf: true,
    dirigido: "Cardiólogos, médicos del deporte, fisioterapeutas y enfermeros que trabajan o quieren trabajar en rehabilitación cardíaca.",
    modulos: ["Evaluación clínica y estratificación del riesgo", "Entrenamiento continuo e interválico", "Ejercicio de fuerza", "Progresión, seguimiento y seguridad", "Discusión de casos"],
  },
  {
    slug: "ejemplo-curso-ergoespirometria", tipo: "curso", modalidad: "hibrida", imagen: "webinar-utilidad-de-la-ergoespirometria-.webp",
    titulo: "Ergoespirometría aplicada: de la prueba a la decisión clínica", resumen: "Lectura ordenada de la prueba de esfuerzo cardiopulmonar y su uso para indicar ejercicio.",
    inicio: "2027-04-12", fin: "2027-05-14", duracion: "30 horas, 5 semanas", inversion: "USD 150",
    dirigido: "Profesionales con experiencia básica en pruebas de esfuerzo.",
    modulos: ["Fundamentos fisiológicos", "Preparación y protocolos", "Umbrales ventilatorios", "Interpretación por patrones", "Práctica presencial"],
  },
  {
    slug: "ejemplo-diplomado-rehabilitacion", tipo: "diplomado", modalidad: "virtual", imagen: "el-movimiento-como-medicina-mas-que-una-.webp",
    titulo: "Diplomado en Rehabilitación Cardíaca Integral", resumen: "Los componentes centrales de un programa de rehabilitación, con enfoque de equipo y casos de la región.",
    inicio: "2027-03-15", fin: "2027-09-17", duracion: "240 horas, 6 meses", inversion: "USD 900, en cuotas", url: "https://example.com/inscripcion", pdf: true,
    dirigido: "Equipos de salud que atienden a personas con enfermedad cardiovascular.",
    modulos: ["Bases de la rehabilitación cardíaca", "Evaluación y prescripción del ejercicio", "Nutrición y control de factores de riesgo", "Salud mental y adherencia", "Telerehabilitación y modelos híbridos", "Proyecto final"],
  },
  {
    slug: "ejemplo-diplomado-gestion", tipo: "diplomado", modalidad: "hibrida", imagen: "el-ejercicio-como-medicina-vascular-un-e.webp",
    titulo: "Diplomado en Gestión de Centros de Rehabilitación", resumen: "Cómo planificar, abrir y sostener un centro: equipo, procesos, indicadores y calidad.",
    inicio: null, fin: null, duracion: "180 horas, 5 meses", inversion: "Por confirmar",
    dirigido: "Responsables de servicios de cardiología y profesionales que planean abrir un centro.",
    modulos: ["Modelos de atención", "Infraestructura y equipamiento", "Equipo multidisciplinario", "Indicadores de calidad", "Sostenibilidad del programa"],
  },
  {
    slug: "ejemplo-maestria-ejercicio", tipo: "maestria", modalidad: "hibrida", imagen: "hipertension-pulmonar-inducida-por-el-ej.webp",
    titulo: "Maestría en Rehabilitación Cardiovascular y Ejercicio", resumen: "Formación avanzada en clínica, fisiología del ejercicio e investigación aplicada.",
    inicio: "2027-08-02", fin: "2029-07-27", duracion: "4 semestres", inversion: "Por confirmar",
    dirigido: "Profesionales de la salud con título universitario.",
    modulos: ["Fisiología cardiovascular del ejercicio", "Rehabilitación en poblaciones especiales", "Metodología de la investigación", "Prácticas en centros asociados", "Tesis"],
  },
  {
    slug: "ejemplo-curso-hipertension", tipo: "curso", modalidad: "presencial", imagen: "hipertension-pulmonar-inducida-por-el-ej-4.webp",
    titulo: "Taller de ejercicio en hipertensión pulmonar", resumen: "Jornada práctica sobre evaluación y entrenamiento seguro.",
    inicio: "2026-09-18", fin: "2026-09-19", duracion: "12 horas, 2 días", inversion: "USD 80",
    dirigido: "Profesionales que integran programas de rehabilitación.",
    modulos: ["Evaluación previa al ejercicio", "Demostración práctica", "Casos clínicos"],
  },
];

const NOTICIA = {
  slug: "ejemplo-noticia", titulo: "Así se verán las noticias del Consejo", resumen: "Convocatorias, reuniones, congresos y novedades se publican desde el panel.",
  contenido: `<p><em>${AVISO}</em></p><p>Aquí va el texto de la noticia, con subtítulos, listas, enlaces e imágenes.</p>`, imagen: "el-movimiento-como-medicina-mas-que-una-.webp",
};
const ALBUM = {
  slug: "ejemplo-album", titulo: "Álbum de ejemplo", descripcion: AVISO,
  fotos: [["el-movimiento-como-medicina-mas-que-una-.webp", "Ejercicio supervisado"], ["hiit-versus-mict-en-insuficiencia-cardia.webp", "Entrenamiento al aire libre"], ["webinar-utilidad-de-la-ergoespirometria-.webp", "Prueba de esfuerzo cardiopulmonar"], ["hipertension-pulmonar-inducida-por-el-ej.webp", "Ilustración de un editorial"]],
};

const contenido = (p) => `<p><em>${AVISO}</em></p><h2>A quién está dirigido</h2><p>${p.dirigido}</p><h2>Contenidos</h2><ol>${p.modulos.map((m) => `<li>${m}</li>`).join("")}</ol><h2>Metodología</h2><p>Clases en vivo, material de lectura y discusión de casos. Las sesiones quedan grabadas para quienes no puedan asistir.</p><h2>Certificación</h2><p>Se entrega a quienes completan las actividades y aprueban la evaluación final.</p>`;

/** PDF mínimo de una página, sin librerías. */
function crearPdf(p) {
  const texto = (t) => t.replace(/[\\()]/g, "\\$&");
  const lineas = [[18, p.titulo], [11, AVISO], [14, "Contenidos"], ...p.modulos.map((m, i) => [12, `${i + 1}. ${m}`])];
  const flujo = `BT 60 770 Td 28 TL ${lineas.map(([n, t]) => `/F1 ${n} Tf (${texto(t)}) Tj T*`).join(" ")} ET`;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  let pdf = "%PDF-1.4\n";
  const posiciones = objetos.map((o, i) => { const n = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return n; });
  const inicio = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${posiciones.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${inicio}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Solo borra los que conservan el aviso: si alguien convirtió uno en un programa real, se respeta.
    const r = await client.query("DELETE FROM formacion WHERE slug LIKE 'ejemplo-%' AND position($1 IN contenido) > 0 RETURNING id_imagen, id_pdf", [AVISO]);
    const n = await client.query("DELETE FROM publicacion WHERE slug='ejemplo-noticia' AND position($1 IN contenido) > 0 RETURNING id_imagen", [AVISO]);
    const a = await client.query("DELETE FROM album WHERE slug='ejemplo-album' AND descripcion=$1 RETURNING fotos", [AVISO]);
    await client.query("DELETE FROM archivo WHERE id = ANY($1::uuid[]) AND id NOT IN (SELECT id_imagen FROM formacion WHERE id_imagen IS NOT NULL UNION SELECT id_pdf FROM formacion WHERE id_pdf IS NOT NULL UNION SELECT id_imagen FROM publicacion WHERE id_imagen IS NOT NULL UNION SELECT id_imagen FROM miembro WHERE id_imagen IS NOT NULL)",
      [[...r.rows, ...n.rows, ...a.rows.flatMap((x) => x.fotos)].flatMap((x) => [x.id_imagen, x.id_pdf]).filter(Boolean)]);
    if (process.argv[2] === "quitar") console.log(`Ejemplos borrados: ${r.rowCount + n.rowCount + a.rowCount}.`);
    else {
      for (const p of PROGRAMAS) {
        const imagen = (await guardarImagen(client, fs.readFileSync(path.join(IMG, p.imagen)), p.imagen)).id;
        const pdf = p.pdf ? (await guardarPdf(client, crearPdf(p), `${p.slug}.pdf`)).id : null;
        await client.query(
          `INSERT INTO formacion (slug, tipo, titulo, resumen, contenido, modalidad, fecha_inicio, fecha_fin, duracion, docentes, institucion, inversion, url_inscripcion, id_imagen, id_pdf, publicado)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true) ON CONFLICT (slug) DO NOTHING`,
          [p.slug, p.tipo, p.titulo, p.resumen, contenido(p), p.modalidad, p.inicio, p.fin, p.duracion, "Docentes por confirmar", "Institución por confirmar", p.inversion, p.url ?? null, imagen, pdf]);
      }
      const imagen = async (nombre) => (await guardarImagen(client, fs.readFileSync(path.join(IMG, nombre)), nombre)).id;
      await client.query("INSERT INTO publicacion (slug, tipo, titulo, resumen, contenido, fecha, id_imagen, publicado) VALUES ($1,'noticia',$2,$3,$4,CURRENT_DATE,$5,true) ON CONFLICT (slug) DO NOTHING",
        [NOTICIA.slug, NOTICIA.titulo, NOTICIA.resumen, NOTICIA.contenido, await imagen(NOTICIA.imagen)]);
      const fotos = [];
      for (const [nombre, leyenda] of ALBUM.fotos) fotos.push({ id_imagen: await imagen(nombre), leyenda });
      await client.query("INSERT INTO album (slug, titulo, descripcion, fecha, fotos, publicado) VALUES ($1,$2,$3,CURRENT_DATE,$4,true) ON CONFLICT (slug) DO NOTHING",
        [ALBUM.slug, ALBUM.titulo, ALBUM.descripcion, JSON.stringify(fotos)]);
      console.log(`Ejemplos cargados: ${PROGRAMAS.length} programas, 1 noticia y 1 álbum.`);
    }
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK"); throw e; }
  finally { client.release(); }
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => pool.end());
