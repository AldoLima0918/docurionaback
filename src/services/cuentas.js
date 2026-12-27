const bcrypt = require("bcryptjs");
const { query } = require("../../db");
const { ErrorPeticion } = require("../utils/errores");
const { texto } = require("./campos");

function validarContrasena(v) {
  if (typeof v !== "string" || v.length < 10) throw new ErrorPeticion("La contraseña debe tener al menos 10 caracteres.");
  if (Buffer.byteLength(v) > 72) throw new ErrorPeticion("La contraseña es demasiado larga.");
  return bcrypt.hash(v, 11);
}
const esPropia = (yo, id) => String(yo.id_usuario) === String(id);

async function listar(yo) {
  const r = await query("SELECT id_usuario::integer AS id, usuario, ultimo_acceso FROM usuario ORDER BY lower(usuario)");
  return r.rows.map((u) => ({ ...u, propia: esPropia(yo, u.id) }));
}

async function crear(datos) {
  const usuario = texto("Usuario", 80, true)(datos?.usuario);
  const hash = await validarContrasena(datos?.contrasena);
  const r = await query("INSERT INTO usuario (usuario, contrasena_hash) VALUES ($1,$2) ON CONFLICT (usuario) DO NOTHING RETURNING id_usuario::integer AS id", [usuario, hash]);
  if (!r.rowCount) throw new ErrorPeticion("Ya existe una cuenta con ese usuario.");
  return r.rows[0];
}

/** La propia pide la contraseña actual; la de otra persona se puede restablecer si la olvidó. */
async function cambiarContrasena(yo, id, datos) {
  if (esPropia(yo, id) && !(await bcrypt.compare(String(datos?.actual ?? ""), yo.contrasena_hash))) throw new ErrorPeticion("Tu contraseña actual no es correcta.");
  const hash = await validarContrasena(datos?.nueva);
  const r = await query("UPDATE usuario SET contrasena_hash=$1 WHERE id_usuario=$2 RETURNING id_usuario, contrasena_hash", [hash, id]);
  if (!r.rowCount) throw new ErrorPeticion("Esta cuenta ya no existe.", 404);
  return r.rows[0];
}

/** Nadie puede borrar su propia cuenta: así siempre queda al menos una. */
async function eliminar(yo, id) {
  if (esPropia(yo, id)) throw new ErrorPeticion("No puedes eliminar la cuenta con la que ingresaste.");
  if (!(await query("DELETE FROM usuario WHERE id_usuario=$1", [id])).rowCount) throw new ErrorPeticion("Esta cuenta ya no existe.", 404);
}

module.exports = { listar, crear, cambiarContrasena, eliminar };
