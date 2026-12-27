// Traduce con IA todo lo que falte. Uso: npm run traducir -- [tabla] [cantidad]
// Se puede interrumpir: al volver a ejecutarlo sigue con lo pendiente.
const { pool } = require("../db");
const { CAMPOS } = require("../src/services/traducciones");
const { crearCliente } = require("../src/services/asistente-ia");
const { traducirPendientes } = require("../src/services/traductor-ia");

(async () => {
  if (!crearCliente()) throw new Error("Falta ANTHROPIC_API_KEY en el archivo .env.");
  const [tabla, tope] = process.argv.slice(2);
  if (tabla && !CAMPOS[tabla]) throw new Error(`Tabla desconocida. Opciones: ${Object.keys(CAMPOS).join(", ")}.`);
  for (const t of tabla ? [tabla] : Object.keys(CAMPOS)) {
    const filas = t === "sitio" ? (await pool.query("SELECT datos FROM sitio")).rows.map((r) => r.datos)
      : (await pool.query(`SELECT * FROM ${t} ORDER BY id DESC LIMIT $1`, [Number(tope) || null])).rows;
    let faltan = 0, hechas = 0;
    const siguiente = filas.values();
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (const f of siguiente) {
        try { faltan += await traducirPendientes(t, [f]); }
        catch (e) { console.error(`${t} ${f.id ?? ""}: ${e.message}`); }
        if (++hechas % 10 === 0) console.log(`${t}: ${hechas} de ${filas.length}`);
      }
    }));
    console.log(`${t}: terminado${faltan ? `, ${faltan} fragmentos quedaron en español para revisar` : ""}.`);
  }
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => pool.end());
