const { createHash } = require("crypto");
const jwt = require("jsonwebtoken");
const { query } = require("../../db");

const EMISOR = "consejo-rehabilitacion-siac";
function secreto() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_SECRET debe contener al menos 32 caracteres");
  return s;
}
// La huella cambia con la contraseña: al cambiarla se cierran las sesiones abiertas.
const huella = (hash) => createHash("sha256").update(hash).digest("hex").slice(0, 16);
const crearToken = (u) => jwt.sign({ sub: String(u.id_usuario), v: huella(u.contrasena_hash) }, secreto(), { algorithm: "HS256", expiresIn: "8h", issuer: EMISOR });

async function exigirSesion(req, res, next) {
  const clave = secreto();
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? "")?.[1];
  let datos;
  try { datos = jwt.verify(token, clave, { algorithms: ["HS256"], issuer: EMISOR }); }
  catch { return res.status(401).json({ message: "Tu sesión terminó. Vuelve a iniciar sesión." }); }
  const u = (await query("SELECT id_usuario, usuario, contrasena_hash FROM usuario WHERE id_usuario=$1", [datos.sub])).rows[0];
  if (!u || huella(u.contrasena_hash) !== datos.v) return res.status(401).json({ message: "Tu sesión terminó. Vuelve a iniciar sesión." });
  req.usuario = u;
  return next();
}

module.exports = { crearToken, exigirSesion };
