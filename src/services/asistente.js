// Asistente de preguntas. Primero revisa señales de urgencia, luego las preguntas frecuentes y, si hay clave de IA, consulta la biblioteca.
const { query } = require("../../db");
const { ErrorPeticion } = require("../utils/errores");
const { listar } = require("./recursos");
const { obtenerSitio } = require("./sitio");
const ia = require("./asistente-ia");
const { traducir } = require("./traducciones");
const { TEXTOS, ALARMA, AUTOLESION, PIDE_DOSIS, VACIAS, IGUALES, SUFIJOS, FINALES, SALUDO, CIERRE, pais } = require("./asistente-idiomas");

const CORREO = "siac@siacardio.com";

const normalizar = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function detectarRiesgo(texto, T) {
  const t = normalizar(texto);
  // «¿Qué pasa si me duele el pecho al entrenar?» también se trata como alarma: es preferible avisar de más.
  if (AUTOLESION.test(t)) return T.crisis;
  return ALARMA.some((r) => r.test(t)) ? T.urgencia : null;
}

const CANON = Object.fromEntries(Object.entries(IGUALES).map(([i, g]) => [i, new Map(Object.entries(g).flatMap(([k, v]) => v.split(" ").map((x) => [x, k])))]));
const raiz = (p, i) => p.length > 5 ? p.replace(SUFIJOS[i], "") : p.length > 4 ? p.replace(FINALES[i], "") : p;
const terminos = (t, i) => [...new Set(normalizar(t).split(" ").filter((p) => p.length > 1 && !VACIAS[i].has(p)).map((p) => raiz(CANON[i].get(p) ?? p, i)))];

/** Una letra cambiada, de más, de menos o dos invertidas. */
function casiIgual(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a.length < 5 || b.length < 5) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

function crearIndice(preguntas, idioma) {
  const filas = preguntas.map((p) => ({ p, frases: [p.pregunta, ...(p.variantes ?? [])].map((t) => terminos(t, idioma)).filter((f) => f.length) }));
  const veces = new Map();
  for (const { frases } of filas) for (const t of new Set(frases.flat())) veces.set(t, (veces.get(t) ?? 0) + 1);
  const peso = (t) => Math.log(1 + filas.length / (veces.get(t) ?? 0.5));
  const suma = (l) => l.reduce((s, t) => s + peso(t), 0);
  return (texto) => {
    // «Hace 3 semanas» sitúa la historia de la persona, no es lo que pregunta.
    const consulta = terminos(normalizar(texto).replace(/\b(hace|ha) (\w+ )?(dias?|semanas?|mes|meses|anos?)\b|\b(\w+ )?(days?|weeks?|months?|years?) ago\b/g, " "), idioma).map((t) => veces.has(t) ? t : [...veces.keys()].find((v) => casiIgual(t, v)) ?? t);
    if (!consulta.length) return [];
    const total = suma(consulta);
    return filas.map(({ p, frases }) => {
      const puntos = Math.max(0, ...frases.map((f) => 2 * suma(consulta.filter((t) => f.includes(t))) / (total + suma(f))));
      return { p, puntos };
    }).filter((x) => x.puntos > 0).sort((a, b) => b.puntos - a.puntos);
  };
}

const fecha = (f, idioma) => new Intl.DateTimeFormat(idioma, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T00:00:00Z`));
const hoy = () => new Date().toISOString().slice(0, 10);

/** Respuestas que salen de lo publicado en el sitio, siempre al día. */
async function preguntasDelSitio(idioma) {
  const T = TEXTOS[idioma];
  const [[sitio], formacion, miembros, eventos] = await Promise.all([
    obtenerSitio().then((s) => traducir("sitio", [s], idioma)),
    ...["formacion", "miembro", "evento"].map((t) => listar(t, { soloPublicados: true }).then((l) => traducir(t, l, idioma))),
  ]);
  const correo = sitio.correo || CORREO;
  const abiertos = formacion.filter((f) => !((f.fecha_fin ?? f.fecha_inicio) < hoy()));
  const proximos = eventos.filter((e) => (e.fecha_fin ?? e.fecha_inicio) >= hoy()).reverse().slice(0, 5);
  const gente = miembros.map((m) => ({ ...m, pais: pais(m.pais, idioma) })).sort((a, b) => a.pais.localeCompare(b.pais, idioma));
  const paises = [...new Set(gente.map((m) => m.pais))];
  const contacto = [`- ${T.correo}: ${correo}`, sitio.telefono && `- ${T.telefono}: ${sitio.telefono}`, sitio.direccion && `- ${T.direccion}: ${sitio.direccion.replace(/\s*\n\s*/g, ", ")}`].filter(Boolean).join("\n");
  const programa = (f) => `- ${f.titulo.startsWith(T.tipos[f.tipo]) ? "" : `${T.tipos[f.tipo]}: `}${f.titulo}${f.fecha_inicio ? T.cursos.desde(fecha(f.fecha_inicio, idioma)) : ""}`;
  const evento = (e) => `- ${e.titulo}: ${fecha(e.fecha_inicio, idioma)}${e.lugar ? `, ${e.lugar}` : ""}`;
  return [
    { id: "sitio-cursos", destacada: true, ...T.cursos, enlace: "/formacion", respuesta: abiertos.length ? T.cursos.lista(abiertos.slice(0, 8).map(programa).join("\n")) : T.cursos.vacia(correo) },
    { id: "sitio-inscripcion", ...T.inscripcion, enlace: "/formacion", respuesta: T.inscripcion.respuesta(correo) },
    { id: "sitio-consejo", ...T.consejo, enlace: "/consejo", respuesta: T.consejo.respuesta(sitio.mision) },
    { id: "sitio-miembros", ...T.miembros, variantes: [...T.miembros.variantes, ...paises.flatMap(T.miembros.porPais)], enlace: "/consejo",
      respuesta: gente.length ? T.miembros.respuesta(gente.length, paises.length, gente.map((m) => `- ${m.pais}: ${m.nombre}${m.directiva ? ` (${m.cargo})` : ""}`).join("\n")) : T.miembros.vacia },
    { id: "sitio-contacto", destacada: true, ...T.contacto, enlace: "/contacto", respuesta: T.contacto.respuesta(contacto) },
    { id: "sitio-eventos", ...T.eventos, enlace: "/siac/calendario", respuesta: proximos.length ? T.eventos.lista(proximos.map(evento).join("\n")) : T.eventos.vacia },
    { id: "sitio-turno", ...T.turno, enlace: "/consejo" },
  ].map((p) => ({ categoria: T.categoria, fuente: "", ...p }));
}

async function todas(idioma) {
  const [banco, sitio] = await Promise.all([listar("pregunta", {}).then((l) => traducir("pregunta", l, idioma)), preguntasDelSitio(idioma)]);
  return [...banco, ...sitio].map((p) => ({ ...p, id: String(p.id) }));
}

const breve = (p) => ({ id: p.id, pregunta: p.pregunta });
const completa = (p) => ({ tipo: "respuesta", respuesta: p.respuesta, fuentes: p.fuente.split("\n").filter(Boolean), enlace: p.enlace ?? null, sugerencias: [] });

/** Preguntas para elegir, agrupadas por tema. */
async function menu(idioma = "es") {
  const lista = await todas(idioma);
  const temas = new Map();
  for (const p of lista) temas.set(p.categoria, [...(temas.get(p.categoria) ?? []), breve(p)]);
  return { con_ia: Boolean(ia.crearCliente()), destacadas: lista.filter((p) => p.destacada).map(breve), temas: [...temas].map(([nombre, preguntas]) => ({ nombre, preguntas })) };
}

async function elegida(id, idioma = "es") {
  const p = (await todas(idioma)).find((x) => x.id === id);
  if (!p) throw new ErrorPeticion("Esta pregunta ya no está disponible.", 404);
  return completa(p);
}

/** Guarda la consulta sin correos ni números largos. */
async function registrar(pregunta, r, conIa) {
  const limpia = pregunta.replace(/\S+@\S+/g, "[correo]").replace(/\+?\d[\d\s().-]{6,}\d/g, "[número]").slice(0, 500);
  await query("INSERT INTO consulta (pregunta, respuesta, resultado, con_ia) VALUES ($1,$2,$3,$4)", [limpia, r.respuesta, { respuesta: "respondida", sugerencias: "sugerencias", sin_respuesta: "sin_respuesta", urgencia: "urgencia" }[r.tipo], conIa]);
  await query("DELETE FROM consulta WHERE creado < now() - INTERVAL '1 year'");
}

async function quedaCupoIa() {
  const tope = Number(process.env.ASISTENTE_LIMITE_DIARIO) || 300;
  return (await query("SELECT count(*)::integer AS n FROM consulta WHERE con_ia AND creado > now() - INTERVAL '1 day'")).rows[0].n < tope;
}

async function resolver(pregunta, historial, cliente, idioma) {
  const T = TEXTOS[idioma];
  const riesgo = detectarRiesgo(pregunta, T);
  if (riesgo) return { r: { tipo: "urgencia", respuesta: riesgo, fuentes: [], enlace: null, sugerencias: [] } };
  if (SALUDO.test(normalizar(pregunta))) {
    return { r: { tipo: "respuesta", respuesta: CIERRE.test(normalizar(pregunta)) ? T.despedida : T.saludo, fuentes: [], enlace: null, sugerencias: [] }, omitir: true };
  }
  if (PIDE_DOSIS.some((r) => r.test(normalizar(pregunta)))) return { r: { tipo: "respuesta", respuesta: T.dosis, fuentes: [], enlace: null, sugerencias: [] } };

  const preguntas = await todas(idioma);
  const buscar = crearIndice(preguntas, idioma);
  const halladas = buscar(pregunta);
  const [mejor, segunda] = halladas;
  if (mejor?.puntos >= 0.9) return { r: completa(mejor.p) };

  if (cliente && await quedaCupoIa()) {
    try {
      const r = await ia.responder(cliente, { pregunta, historial, preguntas, idioma, cercanas: halladas.slice(0, 6).map((x) => x.p) });
      if (r.tipo === "urgencia") r.respuesta = T.urgencia;
      if (r.tipo === "sin_respuesta") r.sugerencias = halladas.filter((x) => x.puntos >= 0.35).slice(0, 3).map((x) => breve(x.p));
      return { r, conIa: true };
    } catch (e) { console.error("Asistente, IA no disponible:", e.message); }
  }
  // Sin IA solo se responde cuando la coincidencia es clara; si no, se ofrecen las preguntas más parecidas.
  if (mejor?.puntos >= 0.62 && mejor.puntos - (segunda?.puntos ?? 0) >= 0.06) return { r: completa(mejor.p) };
  // Puede haber escrito en otro idioma: si allí la coincidencia es clara, se responde en ese idioma.
  for (const otro of Object.keys(TEXTOS).filter((i) => i !== idioma)) {
    const [a, b] = crearIndice(await todas(otro), otro)(pregunta);
    if (a?.puntos >= 0.7 && a.puntos > (mejor?.puntos ?? 0) + 0.1 && a.puntos - (b?.puntos ?? 0) >= 0.06) return { r: completa(a.p) };
  }
  const anterior = historial.filter((m) => m.autor === "persona").at(-1)?.texto;
  const cerca = (halladas[0]?.puntos >= 0.3 || !anterior ? halladas : buscar(`${anterior} ${pregunta}`)).filter((x) => x.puntos >= 0.3).slice(0, 4).map((x) => breve(x.p));
  if (cerca.length) return { r: { tipo: "sugerencias", respuesta: T.opciones, fuentes: [], enlace: null, sugerencias: cerca } };
  const { correo } = await obtenerSitio();
  return { r: { tipo: "sin_respuesta", respuesta: T.nada(correo || CORREO), fuentes: [], enlace: null, sugerencias: [] } };
}

async function preguntar(datos, cliente = ia.crearCliente()) {
  const pregunta = typeof datos?.pregunta === "string" ? datos.pregunta.trim() : "";
  if (!pregunta) throw new ErrorPeticion("Escribe tu pregunta.");
  if (pregunta.length > 500) throw new ErrorPeticion("La pregunta admite hasta 500 caracteres.");
  const historial = (Array.isArray(datos.historial) ? datos.historial : []).slice(-6)
    .filter((m) => ["persona", "asistente"].includes(m?.autor) && typeof m.texto === "string").map((m) => ({ autor: m.autor, texto: m.texto.slice(0, 1500) }));
  const { r, conIa = false, omitir } = await resolver(pregunta, historial, cliente, TEXTOS[datos.idioma] ? datos.idioma : "es");
  if (!omitir) await registrar(pregunta, r, conIa);
  return r;
}

const listarConsultas = async () => (await query("SELECT id::integer, pregunta, respuesta, resultado, con_ia, creado FROM consulta ORDER BY creado DESC, id DESC LIMIT 500")).rows;
async function eliminarConsulta(id) {
  if (!(await query("DELETE FROM consulta WHERE id=$1", [id])).rowCount) throw new ErrorPeticion("Esta consulta ya no existe.", 404);
}

module.exports = { menu, elegida, preguntar, listarConsultas, eliminarConsulta, conIa: () => Boolean(ia.crearCliente()) };
