const { query } = require("../../db");
const c = require("./campos");

const CAMPOS = {
  portada_titulo: c.texto("Título de portada", 120, true),
  portada_texto: c.texto("Texto de portada", 500, true),
  id_portada: c.archivo,
  mision: c.texto("Misión", 3000, true),
  vision: c.texto("Visión", 3000, true),
  consejo_intro: c.texto("Presentación del Consejo", 600),
  plan: c.lista("Plan de trabajo", { titulo: c.texto("Título del plan", 120, true), texto: c.texto("Texto del plan", 1000) }, 30),
  actividades: c.texto("Actividades del año", 3000),
  id_reglamento: c.archivo,
  correo: c.correo("Correo de contacto"),
  telefono: c.texto("Teléfono", 60),
  direccion: c.texto("Dirección", 400),
  enlaces: c.lista("Enlaces de interés", { texto: c.texto("Nombre del enlace", 120, true), url: c.obligatorio("Dirección del enlace", c.enlaceOInterno("Dirección del enlace")) }, 20),
  redes: c.lista("Redes sociales", { texto: c.texto("Nombre de la red", 60, true), url: c.obligatorio("Dirección de la red", c.enlace("Dirección de la red")) }, 12),
};

const obtenerSitio = async () => (await query("SELECT datos FROM sitio")).rows[0]?.datos ?? {};

async function guardarSitio(datos) {
  const limpio = Object.fromEntries(Object.entries(CAMPOS).map(([k, regla]) => [k, regla(datos?.[k])]));
  await query("INSERT INTO sitio (datos) VALUES ($1) ON CONFLICT (id) DO UPDATE SET datos=EXCLUDED.datos", [JSON.stringify(limpio)]);
  return limpio;
}

module.exports = { obtenerSitio, guardarSitio };
