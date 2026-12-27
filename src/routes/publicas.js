const express = require("express");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");
const { query } = require("../../db");
const { crearToken } = require("../middleware/sesion");
const { listar, obtener } = require("../services/recursos");
const { obtenerSitio } = require("../services/sitio");
const asistente = require("../services/asistente");
const { ErrorPeticion } = require("../utils/errores");
const { asincrono } = require("../utils/asincrono");

const router = express.Router();
const RUTAS = { formacion: "formacion", publicaciones: "publicacion", albumes: "album", paginas: "pagina", articulos: "articulo", eventos: "evento" };

for (const [ruta, tabla] of Object.entries(RUTAS)) {
  router.get(`/${ruta}`, asincrono(async (_req, res) => res.json(await listar(tabla, { soloPublicados: true }))));
  router.get(`/${ruta}/:slug`, asincrono(async (req, res) => {
    const { creado, publicado, ...datos } = await obtener(tabla, "slug", req.params.slug, { soloPublicados: true });
    res.json(datos);
  }));
}
router.get("/sitio", asincrono(async (_req, res) => res.json(await obtenerSitio())));
router.get("/miembros", asincrono(async (_req, res) => res.json(await listar("miembro", { soloPublicados: true }))));

router.get("/archivos/:id", asincrono(async (req, res) => {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw new ErrorPeticion("Archivo no encontrado.", 404);
  const a = (await query("SELECT nombre, mime, datos FROM archivo WHERE id::text=lower($1)", [req.params.id])).rows[0];
  if (!a) throw new ErrorPeticion("Archivo no encontrado.", 404);
  // El contenido de un identificador nunca cambia: se puede guardar en caché para siempre.
  res.set({ "Content-Type": a.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin" });
  if (a.mime === "application/pdf") res.set("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(a.nombre)}`);
  res.end(a.datos);
}));

const limiteAsistente = rateLimit({ windowMs: 10 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: "Hiciste muchas preguntas seguidas. Espera unos minutos y vuelve a intentarlo." } });
router.get("/asistente", asincrono(async (_req, res) => res.json(await asistente.menu())));
router.get("/asistente/:id", asincrono(async (req, res) => res.json(await asistente.elegida(req.params.id))));
router.post("/asistente", limiteAsistente, asincrono(async (req, res) => res.json(await asistente.preguntar(req.body))));

const limiteAcceso = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, message: { message: "Demasiados intentos. Espera 15 minutos y vuelve a probar." } });
router.post("/login", limiteAcceso, asincrono(async (req, res) => {
  const { usuario, contrasena } = req.body ?? {};
  if (typeof usuario !== "string" || typeof contrasena !== "string" || !usuario.trim() || !contrasena) throw new ErrorPeticion("Ingresa tu usuario y tu contraseña.");
  const cuenta = (await query("SELECT id_usuario, usuario, contrasena_hash FROM usuario WHERE usuario=$1", [usuario.trim()])).rows[0];
  if (!cuenta || !(await bcrypt.compare(contrasena, cuenta.contrasena_hash))) throw new ErrorPeticion("Usuario o contraseña incorrectos.", 401);
  await query("UPDATE usuario SET ultimo_acceso=now() WHERE id_usuario=$1", [cuenta.id_usuario]);
  res.json({ token: crearToken(cuenta), usuario: cuenta.usuario });
}));

module.exports = router;
