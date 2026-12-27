const { Pool, types } = require("pg");
require("dotenv").config({ quiet: true });

// Las columnas DATE se entregan como "AAAA-MM-DD", sin conversión de zona horaria.
types.setTypeParser(types.builtins.DATE, (v) => v);

const configuracion = {
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
};
const pool = new Pool(configuracion);
pool.on("error", (e) => console.error("Conexión inactiva perdida:", e.message));

module.exports = { pool, configuracion, query: (texto, valores) => pool.query(texto, valores) };
