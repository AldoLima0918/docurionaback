// Asistente de preguntas. Primero revisa señales de urgencia, luego las preguntas frecuentes y, si hay clave de IA, consulta la biblioteca.
const { query } = require("../../db");
const { ErrorPeticion } = require("../utils/errores");
const { listar } = require("./recursos");
const { obtenerSitio } = require("./sitio");
const ia = require("./asistente-ia");

const CATEGORIA_SITIO = "El Consejo y sus cursos";
const CORREO = "siac@siacardio.com";

const URGENCIA = `Lo que describes puede ser una urgencia. Llama ahora al número de emergencias de tu país.

- No conduzcas por tu cuenta al hospital.
- Deja de hacer esfuerzo y siéntate o recuéstate.
- Avisa a alguien para que se quede contigo.

Este asistente no puede evaluar síntomas. Si no es algo que esté pasando ahora, igual consúltalo pronto con tu médico.`;
const CRISIS = `Siento mucho que estés pasando por esto. No tienes que enfrentarlo a solas.

Si estás en peligro o piensas hacerte daño, llama ahora al número de emergencias de tu país o ve a la urgencia más cercana. Busca también a una persona de confianza y dile cómo te sientes.

Tu equipo de salud puede ayudarte: el apoyo psicológico es parte de la rehabilitación cardíaca.`;
const DOSIS = `No puedo indicar dosis ni decirte qué medicamento tomar, cambiar o suspender: eso depende de tu historia clínica y solo puede decidirlo tu médico.

No cambies tu tratamiento por tu cuenta. Si tienes molestias, olvidaste una toma o dudas de cómo tomarlo, llama a tu médico o consulta a tu farmacéutico.`;

const normalizar = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const ALARMA = [
  /\b(me|le) (esta )?(duele|doliendo|aprieta|oprime|arde)( \w+){0,3} (pecho|corazon)\b/,
  /\b(tengo|siento|tiene|siente|con)( \w+){0,4} (dolor|opresion|presion|punzada|ardor|puntada)s?( \w+){0,3} (pecho|corazon)\b/,
  /\bdolor( \w+){0,2} (de|en el) pecho( \w+){0,3} (ahora|fuerte|intenso|hace)\b/,
  /\b(no puedo|no puede|me cuesta|le cuesta)( \w+){0,2} respirar\b/,
  /\b(me|le) falta( \w+){0,2} (el )?(aire|respiracion)\b/, /\bme (ahogo|estoy ahogando)\b/,
  /\b(me|se) (acabo de |acaba de )?(desmaye|desmayo|desmayando|desvanecio)\b/, /\bperdi(o)? (el conocimiento|la conciencia)\b/,
  /\b(creo que|esta|estoy|parece que)( \w+){0,4} (infarto|infartando|derrame|acv|paro cardiaco)\b/,
  /\b(cara|boca) (caida|torcida|chueca)\b/, /\bno (puedo|puede) (hablar|mover (el|la|un|una) (brazo|pierna|mano))\b/, /\b(tengo|tiene|se me)( \w+){0,2} (dormido|adormecido)( \w+){0,2} (brazo|cara|pierna)\b/, /\bno responde\b.*\b(respira|desmay|inconsciente)/,
];
const AUTOLESION = /\b(suicid\w*|matarme|quitarme la vida|quiero morir(me)?|no quiero (seguir viviendo|vivir)|hacerme dano|acabar con mi vida)\b/;
const PIDE_DOSIS = /\b(que|cual|cuant[oa]s?|cada cuanto)\b.*\b(dosis|miligramos|mg|gotas|pastillas?|comprimidos?|medicamentos?|remedios?|farmacos?)\b|\b(dosis|cuant[oa]s? (mg|miligramos)) (de|del|para)\b|\b(subir|bajar|aumentar|reducir|cambiar|duplicar) (la |mi |el )?(dosis|medicamento|medicacion|pastilla)\b|\b(recetame|recetar|puedo (tomar|dejar|suspender)( \w+){0,2} (ibuprofeno|aspirina|paracetamol|losartan|enalapril|atenolol|metoprolol|bisoprolol|carvedilol|atorvastatina|rosuvastatina|clopidogrel|warfarina|apixaban|rivaroxaban|amiodarona|furosemida|espironolactona|nitroglicerina|insulina|metformina|semaglutida|ozempic))\b/;

function detectarRiesgo(texto) {
  const t = normalizar(texto);
  // «¿Qué pasa si me duele el pecho al entrenar?» también se trata como alarma: es preferible avisar de más.
  if (AUTOLESION.test(t)) return CRISIS;
  return ALARMA.some((r) => r.test(t)) ? URGENCIA : null;
}

const VACIAS = new Set("a al algo ante aqui asi aun cada como con cual cuales cuando cuanto cuanta cuantos cuantas de del desde donde e el ella ellos en era es esa ese eso esta estan estar este esto estoy fue ha hay he la las le les lo los mas me mi mis muy ni no nos o para pero por porque pues que quien quienes se ser si sin sobre solo son soy su sus tambien te tengo tener tiene tienen ti tu tus un una uno unos unas y ya yo puedo puede pueden podria debo debe deberia hacer hago hace hacen haciendo quiero quisiera saber favor gracias hola buenas buenos dias tardes noches necesito persona personas paciente pacientes sirve bueno buena buenos malo mala tan mucho mucha tuve tuvo doctor recomiendan recomendado recomendada tipo decir explicame dime cosa cosas".split(" "));
// Palabras que la gente usa para lo mismo.
const IGUALES = {
  ejercicio: "ejercicios ejercitar ejercitarme entrenar entreno entrenamiento entrenando deporte deportes gimnasio gym actividad", infarto: "infartos infartado ataque", corazon: "cardiaco cardiaca cardiacos cardiacas cardiovascular cardiovasculares cardio",
  presion: "hipertension hipertenso hipertensa tension arterial", fumar: "fumo cigarro cigarros cigarrillo cigarrillos tabaco tabaquismo fumador", sexo: "sexual sexuales relaciones intimidad coito",
  comer: "comida comidas dieta alimentacion alimentarme alimento alimentos alimenticio nutricion como", peso: "adelgazar bajar obesidad obeso sobrepeso kilos", cirugia: "operacion operaron operado operada operarme bypass baipas quirurgica intervencion",
  cafe: "cafeina", alcohol: "vino cerveza beber trago licor", conducir: "manejar auto coche carro conduzco manejo", viajar: "volar avion viaje vuelo viajo", curso: "cursos diplomado diplomados maestria maestrias formacion capacitacion estudiar programa",
  medicamento: "medicamentos medicina medicinas pastilla pastillas remedio remedios medicacion farmaco farmacos", trabajo: "trabajar laboral trabajando empleo", dormir: "sueno duermo insomnio durmiendo", triste: "tristeza deprimido deprimida depresion ansiedad ansioso ansiosa miedo", empezar: "comenzar inicio iniciar empiezo comienzo empiezan empieza",
  mayor: "mayores anciano ancianos viejo vieja edad anos", casa: "hogar domicilio domiciliaria virtual distancia telerrehabilitacion", vapear: "vaper vapeo electronico electronicos", sal: "sodio salado salada", stent: "angioplastia cateterismo", marcapasos: "desfibrilador dai", contacto: "contactar correo telefono email comunicarme direccion escribir", medico: "medicos especialista especialistas cardiologo cardiologos",
  estres: "estresado estresada nervios", precio: "cuesta cuestan costo costos valor inversion", inscripcion: "inscribo inscribirme inscribir matricula matricularme", olvidar: "olvide olvido olvidar",
  sintoma: "sintomas senal senales", evento: "eventos congreso congresos calendario", diabetes: "diabetico diabetica azucar glucosa", durar: "dura duracion duran", cuidar: "cuido cuidado prevenir evitar prevengo prevencion", pesas: "fuerza gimnasio levantar",
};
const CANON = new Map(Object.entries(IGUALES).flatMap(([k, v]) => v.split(" ").map((x) => [x, k])));
CANON.delete("como");

const raiz = (p) => p.length > 5 ? p.replace(/(aciones|acion|amiento|amientos|mente|ando|iendo|ados|adas|idos|idas|ado|ada|ido|ida|es|os|as|ar|er|ir|s|a|o|e)$/, "") : p.length > 4 ? p.replace(/(es|s|a|o)$/, "") : p;
const termino = (p) => { const c = CANON.get(p); return raiz(c ?? p); };
const terminos = (t) => [...new Set(normalizar(t).split(" ").filter((p) => p.length > 1 && !VACIAS.has(p)).map(termino))];

/** Una letra cambiada, de más, de menos o dos invertidas. */
function casiIgual(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a.length < 5 || b.length < 5) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

function crearIndice(preguntas) {
  const filas = preguntas.map((p) => ({ p, frases: [p.pregunta, ...(p.variantes ?? [])].map(terminos).filter((f) => f.length) }));
  const veces = new Map();
  for (const { frases } of filas) for (const t of new Set(frases.flat())) veces.set(t, (veces.get(t) ?? 0) + 1);
  const peso = (t) => Math.log(1 + filas.length / (veces.get(t) ?? 0.5));
  const suma = (l) => l.reduce((s, t) => s + peso(t), 0);
  return (texto) => {
    // «Hace 3 semanas» sitúa la historia de la persona, no es lo que pregunta.
    const consulta = terminos(normalizar(texto).replace(/\bhace (\w+ )?(dias?|semanas?|mes|meses|anos?)\b/g, " ")).map((t) => veces.has(t) ? t : [...veces.keys()].find((v) => casiIgual(t, v)) ?? t);
    if (!consulta.length) return [];
    const total = suma(consulta);
    return filas.map(({ p, frases }) => {
      const puntos = Math.max(0, ...frases.map((f) => 2 * suma(consulta.filter((t) => f.includes(t))) / (total + suma(f))));
      return { p, puntos };
    }).filter((x) => x.puntos > 0).sort((a, b) => b.puntos - a.puntos);
  };
}

const fecha = (f) => new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T00:00:00Z`));
const hoy = () => new Date().toISOString().slice(0, 10);
const TIPOS = { curso: "Curso", diplomado: "Diplomado", maestria: "Maestría" };

/** Respuestas que salen de lo publicado en el sitio, siempre al día. */
async function preguntasDelSitio() {
  const [sitio, formacion, miembros, eventos] = await Promise.all([obtenerSitio(), listar("formacion", { soloPublicados: true }), listar("miembro", {}), listar("evento", { soloPublicados: true })]);
  const correo = sitio.correo || CORREO;
  const abiertos = formacion.filter((f) => !((f.fecha_fin ?? f.fecha_inicio) < hoy()));
  const proximos = eventos.filter((e) => (e.fecha_fin ?? e.fecha_inicio) >= hoy()).reverse().slice(0, 5);
  const paises = [...new Set(miembros.map((m) => m.pais))];
  const contacto = [`- Correo: ${correo}`, sitio.telefono && `- Teléfono: ${sitio.telefono}`, sitio.direccion && `- Dirección: ${sitio.direccion.replace(/\s*\n\s*/g, ", ")}`].filter(Boolean).join("\n");
  return [
    { id: "sitio-cursos", destacada: true, pregunta: "¿Qué cursos y diplomados ofrecen?", variantes: ["cursos disponibles", "cuándo empiezan los cursos", "oferta académica", "maestría en rehabilitación cardíaca", "cursos de rehabilitación cardíaca para profesionales", "próximos cursos", "precio de los cursos", "cuánto cuesta un diplomado", "quiero estudiar rehabilitación cardíaca"], enlace: "/formacion",
      respuesta: abiertos.length ? `Esta es la formación abierta o próxima:\n\n${abiertos.slice(0, 8).map((f) => `- ${f.titulo.startsWith(TIPOS[f.tipo]) ? "" : `${TIPOS[f.tipo]}: `}${f.titulo}${f.fecha_inicio ? ` (desde el ${fecha(f.fecha_inicio)})` : ""}`).join("\n")}\n\nEn la página de Formación están la modalidad, la inversión y la inscripción.` : `Ahora no hay formación con fecha abierta. Escribe a ${correo} para que te avisen de la próxima.` },
    { id: "sitio-inscripcion", pregunta: "¿Cómo me inscribo en un curso?", variantes: ["inscripción a cursos", "cómo inscribirme", "matricularme en un diplomado", "requisitos para los cursos"], enlace: "/formacion",
      respuesta: `Entra en Formación, abre el programa que te interesa y usa el botón de inscripción. Allí verás también la modalidad, las fechas y la inversión. Si el programa no tiene enlace o te queda alguna duda, escribe a ${correo}.` },
    { id: "sitio-consejo", pregunta: "¿Qué es el Consejo de Rehabilitación Cardíaca de la SIAC?", variantes: ["qué es la siac", "quiénes son ustedes", "qué hace el consejo", "sociedad interamericana de cardiología", "misión del consejo"], enlace: "/consejo",
      respuesta: `Es el consejo científico de la Sociedad Interamericana de Cardiología (SIAC) dedicado a la rehabilitación cardíaca.${sitio.mision ? `\n\nSu misión: ${sitio.mision}` : ""}` },
    { id: "sitio-miembros", pregunta: "¿Quiénes integran el Consejo?", variantes: ["miembros del consejo", "directora del consejo", "quién dirige el consejo", "especialistas del consejo", "hay especialistas en mi país", "médicos del consejo por país", ...paises.flatMap((p) => [`especialistas en ${p}`, `médicos en ${p}`])], enlace: "/consejo",
      respuesta: miembros.length ? `Lo integran ${miembros.length} especialistas de ${paises.length} ${paises.length === 1 ? "país" : "países"}:\n\n${[...miembros].sort((a, b) => a.pais.localeCompare(b.pais, "es")).map((m) => `- ${m.pais}: ${m.nombre}${m.directiva ? ` (${m.cargo})` : ""}`).join("\n")}` : "En la página del Consejo encontrarás a sus integrantes." },
    { id: "sitio-contacto", destacada: true, pregunta: "¿Cómo me comunico con ustedes?", variantes: ["contacto", "teléfono de contacto", "correo de contacto", "dónde están ubicados", "quiero hablar con una persona", "número de whatsapp", "cómo ser miembro del consejo", "sumarme al consejo"], enlace: "/contacto",
      respuesta: `Puedes escribir o llamar a la SIAC:\n\n${contacto}\n\nEl Consejo no atiende urgencias ni consultas médicas personales por estos medios.` },
    { id: "sitio-eventos", pregunta: "¿Qué congresos y eventos hay próximamente?", variantes: ["calendario de eventos", "próximo congreso de la siac", "webinars", "congreso de cardiología"], enlace: "/siac/calendario",
      respuesta: proximos.length ? `Próximos eventos del calendario:\n\n${proximos.map((e) => `- ${e.titulo}: ${fecha(e.fecha_inicio)}${e.lugar ? `, ${e.lugar}` : ""}`).join("\n")}` : "Ahora no hay eventos próximos publicados. En el calendario científico verás los anteriores y los que se vayan sumando." },
    { id: "sitio-turno", pregunta: "¿Dónde puedo hacer rehabilitación cardíaca?", variantes: ["hacen rehabilitación", "centros de rehabilitación cardíaca cerca", "hospital para rehabilitación cardíaca", "dónde hacer rehabilitación en mi ciudad", "pedir turno", "sacar una cita", "atienden pacientes"], enlace: "/consejo",
      respuesta: `El Consejo es una sociedad científica: no atiende pacientes ni da turnos. Para encontrar un programa, pregunta a tu cardiólogo, a tu hospital o a tu seguro de salud por los centros de tu zona. La sociedad de cardiología de tu país también puede orientarte.\n\nSi no hay un centro cerca, pregunta por programas en casa o a distancia con supervisión.` },
  ].map((p) => ({ categoria: CATEGORIA_SITIO, fuente: "", ...p }));
}

async function todas() {
  const [banco, sitio] = await Promise.all([listar("pregunta", {}), preguntasDelSitio()]);
  return [...banco, ...sitio].map((p) => ({ ...p, id: String(p.id) }));
}

const breve = (p) => ({ id: p.id, pregunta: p.pregunta });
const completa = (p) => ({ tipo: "respuesta", respuesta: p.respuesta, fuentes: p.fuente.split("\n").filter(Boolean), enlace: p.enlace ?? null, sugerencias: [] });

/** Preguntas para elegir, agrupadas por tema. */
async function menu() {
  const lista = await todas();
  const temas = new Map();
  for (const p of lista) temas.set(p.categoria, [...(temas.get(p.categoria) ?? []), breve(p)]);
  return { con_ia: Boolean(ia.crearCliente()), destacadas: lista.filter((p) => p.destacada).map(breve), temas: [...temas].map(([nombre, preguntas]) => ({ nombre, preguntas })) };
}

async function elegida(id) {
  const p = (await todas()).find((x) => x.id === id);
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

const SALUDO = /^(hola|buen[oa]s?( dias| tardes| noches)?|hey|que tal|gracias|muchas gracias|ok|vale|listo|adios|chau)( hola| buenas| buenos| dias| tardes| noches| que| tal| muchas| gracias)*$/;

async function resolver(pregunta, historial, cliente) {
  const riesgo = detectarRiesgo(pregunta);
  if (riesgo) return { r: { tipo: "urgencia", respuesta: riesgo, fuentes: [], enlace: null, sugerencias: [] } };
  if (SALUDO.test(normalizar(pregunta))) {
    return { r: { tipo: "respuesta", respuesta: /gracias|ok|vale|listo|adios|chau/.test(normalizar(pregunta)) ? "¡Con gusto! Si te surge otra duda, escríbela aquí." : "¡Hola! Escribe tu duda sobre rehabilitación cardíaca, ejercicio, alimentación o los cursos del Consejo.", fuentes: [], enlace: null, sugerencias: [] }, omitir: true };
  }
  if (PIDE_DOSIS.test(normalizar(pregunta))) return { r: { tipo: "respuesta", respuesta: DOSIS, fuentes: [], enlace: null, sugerencias: [] } };

  const preguntas = await todas();
  const buscar = crearIndice(preguntas);
  const halladas = buscar(pregunta);
  const [mejor, segunda] = halladas;
  if (mejor?.puntos >= 0.9) return { r: completa(mejor.p) };

  if (cliente && await quedaCupoIa()) {
    try {
      const r = await ia.responder(cliente, { pregunta, historial, preguntas, cercanas: halladas.slice(0, 6).map((x) => x.p) });
      if (r.tipo === "urgencia") r.respuesta = URGENCIA;
      if (r.tipo === "sin_respuesta") r.sugerencias = halladas.filter((x) => x.puntos >= 0.35).slice(0, 3).map((x) => breve(x.p));
      return { r, conIa: true };
    } catch (e) { console.error("Asistente, IA no disponible:", e.message); }
  }
  // Sin IA solo se responde cuando la coincidencia es clara; si no, se ofrecen las preguntas más parecidas.
  if (mejor?.puntos >= 0.62 && mejor.puntos - (segunda?.puntos ?? 0) >= 0.06) return { r: completa(mejor.p) };
  const anterior = historial.filter((m) => m.autor === "persona").at(-1)?.texto;
  const cerca = (halladas[0]?.puntos >= 0.3 || !anterior ? halladas : buscar(`${anterior} ${pregunta}`)).filter((x) => x.puntos >= 0.3).slice(0, 4).map((x) => breve(x.p));
  if (cerca.length) return { r: { tipo: "sugerencias", respuesta: "No estoy seguro de haber entendido. ¿Quizás quisiste preguntar algo de esto?", fuentes: [], enlace: null, sugerencias: cerca } };
  const { correo } = await obtenerSitio();
  return { r: { tipo: "sin_respuesta", respuesta: `No tengo una respuesta confiable para eso y prefiero no adivinar. Prueba con otras palabras o mira las preguntas frecuentes.\n\nSi es sobre tu salud, consulta a tu médico. Si es sobre el Consejo o sus cursos, escribe a ${correo || CORREO}.`, fuentes: [], enlace: null, sugerencias: [] } };
}

async function preguntar(datos, cliente = ia.crearCliente()) {
  const pregunta = typeof datos?.pregunta === "string" ? datos.pregunta.trim() : "";
  if (!pregunta) throw new ErrorPeticion("Escribe tu pregunta.");
  if (pregunta.length > 500) throw new ErrorPeticion("La pregunta admite hasta 500 caracteres.");
  const historial = (Array.isArray(datos.historial) ? datos.historial : []).slice(-6)
    .filter((m) => ["persona", "asistente"].includes(m?.autor) && typeof m.texto === "string").map((m) => ({ autor: m.autor, texto: m.texto.slice(0, 1500) }));
  const { r, conIa = false, omitir } = await resolver(pregunta, historial, cliente);
  if (!omitir) await registrar(pregunta, r, conIa);
  return r;
}

const listarConsultas = async () => (await query("SELECT id::integer, pregunta, respuesta, resultado, con_ia, creado FROM consulta ORDER BY creado DESC, id DESC LIMIT 500")).rows;
async function eliminarConsulta(id) {
  if (!(await query("DELETE FROM consulta WHERE id=$1", [id])).rowCount) throw new ErrorPeticion("Esta consulta ya no existe.", 404);
}

module.exports = { menu, elegida, preguntar, listarConsultas, eliminarConsulta, conIa: () => Boolean(ia.crearCliente()) };
