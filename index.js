const express = require("express");
const cors = require("cors");
const { pool } = require("./db");

const app = express();
app.disable("x-powered-by");
// Detrás del proxy del alojamiento, para que el límite de intentos use la IP real.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

const origenes = ["http://localhost:8080", ...(process.env.FRONTEND_URL ?? "").split(",").map((u) => u.trim().replace(/\/$/, "")).filter(Boolean)];
app.use(cors({ origin: origenes }));
app.use(express.json({ limit: "2mb" }));

app.use("/api/admin", require("./src/routes/admin"));
app.use("/api", require("./src/routes/publicas"));
app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada." }));

app.use((err, _req, res, _next) => {
  if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "El archivo es demasiado grande." });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "El contenido es demasiado largo." });
  const estado = err.estado ?? (err.status >= 400 && err.status < 500 ? err.status : 500);
  if (estado === 500) console.error(err);
  return res.status(estado).json({ message: err.estado ? err.message : estado === 500 ? "Ocurrió un error en el servidor. Inténtalo de nuevo." : "Solicitud no válida." });
});

if (require.main === module) {
  pool.query("SELECT 1").then(() => {
    const puerto = process.env.PORT || 5000;
    app.listen(puerto, () => console.log(`Servidor del Consejo en el puerto ${puerto}`));
  }).catch((e) => { console.error("No se pudo conectar a PostgreSQL:", e.message); process.exit(1); });
}

module.exports = app;
