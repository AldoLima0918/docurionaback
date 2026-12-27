// Crea o actualiza la cuenta del panel con ADMIN_USUARIO y ADMIN_CONTRASENA del archivo .env.
const bcrypt = require("bcryptjs");
const { pool } = require("../db");

(async () => {
  const usuario = process.env.ADMIN_USUARIO?.trim();
  const contrasena = process.env.ADMIN_CONTRASENA;
  if (!usuario || !contrasena || contrasena.length < 10 || Buffer.byteLength(contrasena) > 72) {
    throw new Error("Define ADMIN_USUARIO y ADMIN_CONTRASENA (de 10 a 72 caracteres) en .env.");
  }
  await pool.query(
    "INSERT INTO usuario (usuario, contrasena_hash) VALUES ($1,$2) ON CONFLICT (usuario) DO UPDATE SET contrasena_hash=EXCLUDED.contrasena_hash",
    [usuario, await bcrypt.hash(contrasena, 11)]);
  console.log(`Cuenta «${usuario}» lista.`);
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => pool.end());
