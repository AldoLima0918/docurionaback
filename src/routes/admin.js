const express = require("express");
const multer = require("multer");
const { pool } = require("../../db");
const { crearToken, exigirSesion } = require("../middleware/sesion");
const recursos = require("../services/recursos");
const { guardarImagen, guardarPdf } = require("../services/archivos");
const { guardarSitio, obtenerSitio } = require("../services/sitio");
const cuentas = require("../services/cuentas");
const asistente = require("../services/asistente");
const biblioteca = require("../services/biblioteca");
const traducciones = require("../services/traducciones");
const { traducirPendientes } = require("../services/traductor-ia");
const { ErrorPeticion } = require("../utils/errores");
const { asincrono } = require("../utils/asincrono");

const router = express.Router();
router.use(asincrono(exigirSesion));

router.get("/sesion", (req, res) => res.json({ usuario: req.usuario.usuario }));

const subida = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });
router.post("/archivos", subida.single("archivo"), asincrono(async (req, res) => {
  if (!req.file) throw new ErrorPeticion("Selecciona un archivo.");
  // El navegador envía el nombre en UTF-8 y multer lo lee como latin1.
  const nombre = Buffer.from(req.file.originalname, "latin1").toString("utf8");
  const guardar = req.file.mimetype === "application/pdf" ? guardarPdf : guardarImagen;
  res.status(201).json(await guardar(pool, req.file.buffer, nombre));
}));

router.param("id", (req, _res, next, id) => next(/^[1-9]\d{0,8}$/.test(id) ? undefined : new ErrorPeticion("Contenido no encontrado.", 404)));
const TABLAS = { formacion: "formacion", publicaciones: "publicacion", albumes: "album", paginas: "pagina", articulos: "articulo", eventos: "evento", miembros: "miembro", preguntas: "pregunta" };
/** Con IA, lo que se guarda se traduce solo. La persona no espera: si falla, queda pendiente en Traducciones. */
const traducirLuego = (tabla, id) => { leerFicha(tabla, id).then((f) => traducirPendientes(tabla, [f])).catch((e) => console.error("Traducción automática:", e.message)); };
const leerFicha = async (tabla, id) => (tabla === "sitio" ? obtenerSitio() : recursos.obtener(tabla, "id", id));

for (const [ruta, tabla] of Object.entries(TABLAS)) {
  router.get(`/${ruta}`, asincrono(async (_req, res) => res.json(await recursos.listar(tabla, { soloPublicados: false }))));
  router.get(`/${ruta}/:id`, asincrono(async (req, res) => res.json(await recursos.obtener(tabla, "id", req.params.id))));
  router.post(`/${ruta}`, asincrono(async (req, res) => { const r = await recursos.crear(tabla, req.body); traducirLuego(tabla, r.id); res.status(201).json(r); }));
  router.put(`/${ruta}/:id`, asincrono(async (req, res) => { const r = await recursos.actualizar(tabla, req.params.id, req.body); traducirLuego(tabla, r.id); res.json(r); }));
  router.delete(`/${ruta}/:id`, asincrono(async (req, res) => { await recursos.eliminar(tabla, req.params.id); res.status(204).end(); }));
}

router.get("/consultas", asincrono(async (_req, res) => res.json({ con_ia: asistente.conIa(), consultas: await asistente.listarConsultas() })));
router.delete("/consultas/:id", asincrono(async (req, res) => { await asistente.eliminarConsulta(req.params.id); res.status(204).end(); }));

const subidaBiblioteca = multer({ storage: multer.memoryStorage(), limits: { fileSize: 40 * 1024 * 1024, files: 1 } });
router.get("/biblioteca", asincrono(async (_req, res) => res.json(await biblioteca.listarDocumentos())));
router.post("/biblioteca", subidaBiblioteca.single("archivo"), asincrono(async (req, res) => {
  if (!req.file) throw new ErrorPeticion("Selecciona un PDF.");
  res.status(201).json(await biblioteca.agregarPdf(req.file.buffer, req.body));
}));
router.delete("/biblioteca/:id", asincrono(async (req, res) => { await biblioteca.eliminarDocumento(req.params.id); res.status(204).end(); }));

router.put("/sitio", asincrono(async (req, res) => { const r = await guardarSitio(req.body); traducirLuego("sitio"); res.json(r); }));

const CON_SITIO = { ...TABLAS, sitio: "sitio" };
router.param("ruta", (req, _res, next, ruta) => next(Object.hasOwn(CON_SITIO, ruta) ? undefined : new ErrorPeticion("Contenido no encontrado.", 404)));
router.get("/traducciones", asincrono(async (_req, res) => {
  const listas = await Promise.all(Object.entries(CON_SITIO).map(async ([ruta, tabla]) => {
    const filas = tabla === "sitio" ? [{ id: 1, ...(await obtenerSitio()) }] : (await pool.query(`SELECT *, id::integer AS id FROM ${tabla} ORDER BY ${tabla}.id DESC`)).rows;
    const nombres = new Map(filas.map((f) => [f.id, f.titulo ?? f.pregunta ?? f.nombre ?? ""]));
    return (await traducciones.avance(tabla, filas)).map((a) => ({ ruta, nombre: nombres.get(a.id), ...a }));
  }));
  res.json({ con_ia: asistente.conIa(), fichas: listas.flat().filter((f) => f.total) });
}));
router.get("/traducciones/:ruta/:id", asincrono(async (req, res) => {
  const tabla = CON_SITIO[req.params.ruta], f = await leerFicha(tabla, req.params.id);
  res.json({ nombre: f.titulo ?? f.pregunta ?? f.nombre ?? "", con_ia: asistente.conIa(), fragmentos: await traducciones.paraEditar(tabla, f) });
}));
router.put("/traducciones/:ruta/:id", asincrono(async (req, res) => {
  const tabla = CON_SITIO[req.params.ruta];
  await traducciones.guardarEditadas(tabla, await leerFicha(tabla, req.params.id), req.body);
  res.status(204).end();
}));
router.post("/traducciones/:ruta/:id", asincrono(async (req, res) => {
  const tabla = CON_SITIO[req.params.ruta];
  const faltan = await traducirPendientes(tabla, [await leerFicha(tabla, req.params.id)]);
  if (faltan === null) throw new ErrorPeticion("La traducción automática está desactivada en el servidor.");
  res.json({ faltan });
}));

router.get("/cuentas", asincrono(async (req, res) => res.json(await cuentas.listar(req.usuario))));
router.post("/cuentas", asincrono(async (req, res) => res.status(201).json(await cuentas.crear(req.body))));
router.put("/cuentas/:id/contrasena", asincrono(async (req, res) => {
  const cuenta = await cuentas.cambiarContrasena(req.usuario, req.params.id, req.body);
  // Quien cambia su propia contraseña sigue dentro con una sesión nueva.
  res.json(String(cuenta.id_usuario) === String(req.usuario.id_usuario) ? { token: crearToken(cuenta) } : {});
}));
router.delete("/cuentas/:id", asincrono(async (req, res) => { await cuentas.eliminar(req.usuario, req.params.id); res.status(204).end(); }));

module.exports = router;
