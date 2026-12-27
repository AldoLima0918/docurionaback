// Validación de los formularios del panel.
const { ErrorPeticion } = require("../utils/errores");
const { limpiarHtml } = require("../utils/html");

const texto = (nombre, max, obligatorio = false) => (v) => {
  const t = typeof v === "string" ? v.trim() : "";
  if (obligatorio && !t) throw new ErrorPeticion(`Completa el campo «${nombre}».`);
  if (t.length > max) throw new ErrorPeticion(`«${nombre}» admite hasta ${max} caracteres.`);
  return t;
};
const opcion = (nombre, valores) => (v) => {
  if (!valores.includes(v)) throw new ErrorPeticion(`Elige una opción válida en «${nombre}».`);
  return v;
};
const fecha = (nombre, obligatorio = false) => (v) => {
  if (!v) { if (obligatorio) throw new ErrorPeticion(`Completa el campo «${nombre}».`); return null; }
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : new Date(NaN);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw new ErrorPeticion(`«${nombre}» no es una fecha válida.`);
  return v;
};
const enlace = (nombre) => (v) => {
  const t = typeof v === "string" ? v.trim() : "";
  if (!t) return null;
  let u;
  try { u = new URL(t); } catch { u = null; }
  if (!u || !["http:", "https:"].includes(u.protocol) || t.length > 500) throw new ErrorPeticion(`«${nombre}» debe ser un enlace completo, por ejemplo https://ejemplo.org.`);
  return t;
};
/** Enlace completo o ruta de este sitio, como /consejo. */
const enlaceOInterno = (nombre) => (v) => {
  const t = typeof v === "string" ? v.trim() : "";
  return /^\/(?![\/\\])\S*$/.test(t) && t.length <= 500 ? t : enlace(nombre)(v);
};
const archivo = (v) => {
  if (!v) return null;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)) throw new ErrorPeticion("Archivo no válido.");
  return v;
};
const contenido = (v) => {
  const t = limpiarHtml(v);
  if (t.length > 300000) throw new ErrorPeticion("El contenido es demasiado largo.");
  return t;
};
/** Lista de objetos con los mismos campos; descarta las filas vacías. */
const lista = (nombre, campos, max) => (v) => {
  if (v !== undefined && v !== null && !Array.isArray(v)) throw new ErrorPeticion(`«${nombre}» no es válido.`);
  const filas = (v ?? []).filter((f) => f && Object.values(f).some((x) => typeof x === "string" && x.trim()));
  if (filas.length > max) throw new ErrorPeticion(`«${nombre}» admite hasta ${max} elementos.`);
  return filas.map((f) => Object.fromEntries(Object.entries(campos).map(([k, regla]) => [k, regla(f[k])])));
};
/** Lista de textos sin repetir ni vacíos. */
const etiquetas = (nombre, max, largo = 80) => (v) => {
  if (v !== undefined && v !== null && !Array.isArray(v)) throw new ErrorPeticion(`«${nombre}» no es válido.`);
  const t = [...new Set((v ?? []).map(texto(nombre, largo)).filter(Boolean))];
  if (t.length > max) throw new ErrorPeticion(`«${nombre}» admite hasta ${max} elementos.`);
  return t;
};
const obligatorio = (nombre, regla) => (v) => {
  const r = regla(v);
  if (!r) throw new ErrorPeticion(`Completa el campo «${nombre}».`);
  return r;
};
const correo = (nombre) => (v) => {
  const t = texto(nombre, 200, true)(v);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) throw new ErrorPeticion(`«${nombre}» no es un correo válido.`);
  return t;
};
const entero = (nombre) => (v) => {
  const n = Number(v ?? 0);
  if (!Number.isInteger(n) || Math.abs(n) > 100000) throw new ErrorPeticion(`«${nombre}» debe ser un número entero.`);
  return n;
};
const logico = (v) => v === true;

module.exports = { texto, opcion, fecha, enlace, enlaceOInterno, archivo, contenido, entero, logico, lista, etiquetas, obligatorio, correo };
