// Indicadores acumulados de Armonía, con corte a diciembre de cada gestión.
// Cada gestión (año) guarda cuatro cifras; la web muestra la gestión más reciente.
const { pool } = require("../../db");

class ErrorIndicador extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const CAMPOS = ["especies_aves", "plantines", "hectareas", "comunidades"];
const COLUMNAS = `gestion, especies_aves::text AS especies_aves, plantines::text AS plantines,
  hectareas::text AS hectareas, comunidades::text AS comunidades,
  to_char(updated_at, 'YYYY-MM-DD"T"HH24:MI:SS') AS updated_at`;

function validarGestion(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1996 || n > 2100) throw new ErrorIndicador("La gestión debe ser un año entre 1996 y 2100.");
  return n;
}

function validarEntrada(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new ErrorIndicador("Datos de indicadores inválidos.");
  const gestion = validarGestion(data.gestion);
  const valores = {};
  for (const campo of CAMPOS) {
    const v = data[campo];
    if (v === undefined || v === null || String(v).trim() === "") { valores[campo] = null; continue; }
    const n = Number(String(v).replace(/[\s,]/g, ""));
    if (!Number.isFinite(n) || n < 0 || n > 1e12) throw new ErrorIndicador("Cada indicador debe ser un número positivo o quedar vacío.");
    valores[campo] = campo === "hectareas" ? Math.round(n * 100) / 100 : Math.round(n);
  }
  return { gestion, ...valores };
}

async function listar() {
  const r = await pool.query(`SELECT ${COLUMNAS} FROM indicador_gestion ORDER BY gestion DESC`);
  return r.rows;
}

/** Gestión más reciente, o null si todavía no se cargó ninguna. */
async function actual() {
  const r = await pool.query(`SELECT ${COLUMNAS} FROM indicador_gestion ORDER BY gestion DESC LIMIT 1`);
  return r.rows[0] || null;
}

/** Crea o reemplaza las cifras de una gestión. */
async function guardar(data) {
  const v = validarEntrada(data);
  await pool.query(`
    INSERT INTO indicador_gestion (gestion, especies_aves, plantines, hectareas, comunidades)
    VALUES ($1,$2,$3,$4,$5)
    ON CONFLICT (gestion) DO UPDATE SET especies_aves=EXCLUDED.especies_aves, plantines=EXCLUDED.plantines,
      hectareas=EXCLUDED.hectareas, comunidades=EXCLUDED.comunidades, updated_at=TIMEZONE('America/La_Paz', NOW())`,
  [v.gestion, v.especies_aves, v.plantines, v.hectareas, v.comunidades]);
  return v.gestion;
}

async function eliminar(gestion) {
  gestion = validarGestion(gestion);
  const r = await pool.query("DELETE FROM indicador_gestion WHERE gestion=$1", [gestion]);
  if (!r.rowCount) throw new ErrorIndicador("Gestión no encontrada.", 404);
}

module.exports = { listar, actual, guardar, eliminar, ErrorIndicador };
