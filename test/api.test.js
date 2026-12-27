// Pruebas de la API contra la base configurada en .env. Todo lo que crean lo borran al terminar.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const { pool } = require("../db");
const { crearToken } = require("../src/middleware/sesion");
const asistente = require("../src/services/asistente");
const { buscarPasajes } = require("../src/services/biblioteca");
const app = require("../index");

let base, servidor, token, idUsuario, ultimaConsulta;
const creados = [];
const albumes = [];
const paginas = [];
const articulos = [];
const eventos = [];
const pedir = async (ruta, { metodo = "GET", cuerpo, auth = true, form } = {}) => {
  const r = await fetch(base + ruta, { method: metodo, body: form ?? (cuerpo && JSON.stringify(cuerpo)), headers: { ...(cuerpo && { "Content-Type": "application/json" }), ...(auth && { Authorization: `Bearer ${token}` }) } });
  return { estado: r.status, tipo: r.headers.get("content-type"), datos: r.headers.get("content-type")?.includes("json") ? await r.json() : null };
};
const curso = (extra) => ({ tipo: "curso", titulo: "Prueba automática", modalidad: "virtual", publicado: true, ...extra });
const crear = async (extra) => {
  const r = await pedir("/admin/formacion", { metodo: "POST", cuerpo: curso(extra) });
  if (r.datos?.id) creados.push(r.datos.id);
  return r;
};

before(async () => {
  ultimaConsulta = (await pool.query("SELECT COALESCE(max(id), 0) AS n FROM consulta")).rows[0].n;
  servidor = app.listen(0);
  base = `http://localhost:${servidor.address().port}/api`;
  const cuenta = (await pool.query("INSERT INTO usuario (usuario, contrasena_hash) VALUES ($1,'x') RETURNING *", [`prueba-${Date.now()}`])).rows[0];
  token = crearToken(cuenta);
  idUsuario = cuenta.id_usuario;
});
after(async () => {
  await pool.query("DELETE FROM traduccion WHERE original LIKE 'Prueba automática%'");
  await pool.query("DELETE FROM formacion WHERE id = ANY($1::bigint[])", [creados]);
  await pool.query("DELETE FROM articulo WHERE id = ANY($1::bigint[])", [articulos]);
  await pool.query("DELETE FROM evento WHERE id = ANY($1::bigint[])", [eventos]);
  await pool.query("DELETE FROM pagina WHERE id = ANY($1::bigint[])", [paginas]);
  await pool.query("DELETE FROM album WHERE id = ANY($1::bigint[])", [albumes]);
  await pool.query("DELETE FROM consulta WHERE id > $1", [ultimaConsulta]);
  await pool.query("DELETE FROM usuario WHERE id_usuario=$1", [idUsuario]);
  servidor.close();
  await pool.end();
});

test("el panel exige sesión", async () => {
  for (const metodo of ["GET", "POST"]) assert.equal((await pedir("/admin/formacion", { metodo, auth: false })).estado, 401);
});

test("un borrador no aparece en el sitio público", async () => {
  const { datos } = await crear({ publicado: false });
  const { slug } = (await pedir(`/admin/formacion/${datos.id}`)).datos;
  assert.equal((await pedir(`/formacion/${slug}`)).estado, 404);
  assert.ok(!(await pedir("/formacion")).datos.some((x) => x.id === datos.id));
});

test("publicar, editar y eliminar conserva el enlace", async () => {
  const a = await crear({ contenido: '<p onclick="x()">Hola<script>alert(1)</script></p>', fecha_inicio: "2027-03-01" });
  const b = await crear({});
  const ficha = (await pedir(`/admin/formacion/${a.datos.id}`)).datos;
  assert.equal(ficha.contenido, "<p>Hola</p>");
  assert.equal(ficha.fecha_inicio, "2027-03-01");
  assert.notEqual(ficha.slug, (await pedir(`/admin/formacion/${b.datos.id}`)).datos.slug);
  assert.equal((await pedir(`/admin/formacion/${a.datos.id}`, { metodo: "PUT", cuerpo: curso({ titulo: "Otro título" }) })).estado, 200);
  assert.equal((await pedir(`/formacion/${ficha.slug}`)).datos.titulo, "Otro título");
  assert.equal((await pedir(`/admin/formacion/${a.datos.id}`, { metodo: "DELETE" })).estado, 204);
  assert.equal((await pedir(`/formacion/${ficha.slug}`)).estado, 404);
});

test("rechaza datos inválidos", async () => {
  for (const malo of [{ titulo: " " }, { tipo: "taller" }, { url_inscripcion: "javascript:alert(1)" }, { fecha_inicio: "2027-02-30" }, { fecha_inicio: "2027-03-02", fecha_fin: "2027-03-01" }]) {
    assert.equal((await crear(malo)).estado, 400, JSON.stringify(malo));
  }
});

test("sube imágenes como WebP y rechaza otros archivos", async () => {
  const subir = (bytes, tipo) => { const form = new FormData(); form.append("archivo", new Blob([bytes], { type: tipo }), "á.png"); return pedir("/admin/archivos", { metodo: "POST", form }); };
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#123" } }).png().toBuffer();
  const ok = await subir(png, "image/png");
  assert.equal(ok.estado, 201);
  assert.equal(ok.datos.nombre, "á.png");
  assert.equal((await pedir(`/archivos/${ok.datos.id}`, { auth: false })).tipo, "image/webp");
  await pool.query("DELETE FROM archivo WHERE id=$1", [ok.datos.id]);
  assert.equal((await subir(Buffer.from("no soy un pdf"), "application/pdf")).estado, 400);
  assert.equal((await subir(Buffer.from("<html>"), "text/html")).estado, 400);
});

test("un álbum conserva el orden de las fotos y no se publica vacío", async () => {
  const fotos = ["b", "a"].map((x) => ({ id_imagen: `${x.repeat(8)}-0000-4000-8000-000000000000`, leyenda: x }));
  const album = { titulo: "Prueba automática", fecha: "2026-12-01", publicado: true };
  assert.equal((await pedir("/admin/albumes", { metodo: "POST", cuerpo: album })).estado, 400);
  assert.equal((await pedir("/admin/albumes", { metodo: "POST", cuerpo: { ...album, fotos: [{ id_imagen: "x" }] } })).estado, 400);
  const r = await pedir("/admin/albumes", { metodo: "POST", cuerpo: { ...album, fotos } });
  assert.equal(r.estado, 201);
  albumes.push(r.datos.id);
  assert.deepEqual((await pedir(`/admin/albumes/${r.datos.id}`)).datos.fotos, fotos);
});

test("una página guarda sus bloques en orden, limpia el HTML y valida cada elemento", async () => {
  const hito = { titulo: "Fundación", detalle: "1944", texto: "Texto", pais: "", imagen: null, url: "/consejo" };
  const bloques = [{ tipo: "linea", titulo: "", contenido: "", items: [hito, { titulo: " " }] }, { tipo: "texto", titulo: "B", contenido: "<p>Hola<script>1</script></p>", items: [] }];
  const guardar = async (extra) => {
    const r = await pedir("/admin/paginas", { metodo: "POST", cuerpo: { titulo: "Prueba automática", publicado: true, bloques, ...extra } });
    if (r.datos?.id) paginas.push(r.datos.id);
    return r;
  };
  const r = await guardar();
  assert.equal(r.estado, 201);
  const { slug } = (await pedir(`/admin/paginas/${r.datos.id}`)).datos;
  const publica = (await pedir(`/paginas/${slug}`, { auth: false })).datos;
  assert.deepEqual(publica.bloques[0].items, [hito]);
  assert.equal(publica.bloques[1].contenido, "<p>Hola</p>");
  assert.equal((await pedir("/paginas", { auth: false })).datos.find((p) => p.slug === slug).bloques, undefined);
  const ficha = await guardar({ seccion: "consejo", bloques: [{ tipo: "personas", items: [{ titulo: "Dra. Prueba" }] }, { tipo: "articulos", tema: "Editoriales" }] });
  assert.equal((await pedir("/paginas", { auth: false })).datos.find((p) => p.id === ficha.datos.id).autoridad.titulo, "Dra. Prueba");
  for (const malo of [{ bloques: [] }, { bloques: "x" }, { bloques: [{ tipo: "otro" }] }, { orden: 1.5 }, ...["javascript:1", "//otro.org"].map((url) => ({ bloques: [{ tipo: "logos", items: [{ titulo: "x", url }] }] }))]) {
    assert.equal((await guardar(malo)).estado, 400, JSON.stringify(malo));
  }
});

test("artículos y eventos: temas, enlaces internos, videos y fechas", async () => {
  const contenido = '<p><a href="/siac/historia" target="_blank">Dentro</a> <a href="https://a.org">Fuera</a></p><iframe src="https://www.youtube.com/embed/abc"></iframe><iframe src="https://otro.org"></iframe>';
  const r = await pedir("/admin/articulos", { metodo: "POST", cuerpo: { titulo: "Prueba automática", fecha: "2026-12-01", temas: ["Editoriales", " Editoriales ", ""], contenido, publicado: true } });
  assert.equal(r.estado, 201);
  articulos.push(r.datos.id);
  const a = (await pedir(`/admin/articulos/${r.datos.id}`)).datos;
  assert.deepEqual(a.temas, ["Editoriales"]);
  assert.match(a.contenido, /<a href="\/siac\/historia">Dentro<\/a>/);
  assert.match(a.contenido, /<a href="https:\/\/a\.org" target="_blank"/);
  assert.match(a.contenido, /youtube\.com\/embed\/abc/);
  assert.doesNotMatch(a.contenido, /otro\.org/);
  const evento = { titulo: "Prueba automática", fecha_inicio: "2027-02-02", publicado: true };
  assert.equal((await pedir("/admin/eventos", { metodo: "POST", cuerpo: { ...evento, fecha_fin: "2027-02-01" } })).estado, 400);
  const e = await pedir("/admin/eventos", { metodo: "POST", cuerpo: evento });
  assert.equal(e.estado, 201);
  eventos.push(e.datos.id);
  assert.ok((await pedir("/eventos", { auth: false })).datos.some((x) => x.id === e.datos.id));
});

test("los textos del sitio se guardan completos y se validan", async () => {
  const previo = (await pool.query("SELECT datos FROM sitio")).rows[0];
  try {
    const datos = { portada_titulo: "T", portada_texto: "t", mision: "m", vision: "v", correo: "a@b.org", redes: [{ texto: "Red", url: "https://a.org" }, { texto: "", url: "" }] };
    assert.equal((await pedir("/admin/sitio", { metodo: "PUT", cuerpo: datos })).estado, 200);
    const publico = (await pedir("/sitio", { auth: false })).datos;
    assert.equal(publico.mision, "m");
    assert.equal(publico.redes.length, 1);
    for (const malo of [{ correo: "no" }, { mision: "" }, { redes: [{ texto: "x", url: "javascript:1" }] }, { redes: [{ texto: "x" }] }]) {
      assert.equal((await pedir("/admin/sitio", { metodo: "PUT", cuerpo: { ...datos, ...malo } })).estado, 400, JSON.stringify(malo));
    }
  } finally {
    if (previo) await pool.query("UPDATE sitio SET datos=$1", [JSON.stringify(previo.datos)]);
    else await pool.query("DELETE FROM sitio");
  }
});

test("cuentas: crear, restablecer contraseña y eliminar", async () => {
  const usuario = `prueba-cuenta-${Date.now()}`;
  const entrar = (contrasena) => pedir("/login", { metodo: "POST", cuerpo: { usuario, contrasena }, auth: false });
  assert.equal((await pedir("/admin/cuentas", { metodo: "POST", cuerpo: { usuario, contrasena: "corta" } })).estado, 400);
  const { datos: { id } } = await pedir("/admin/cuentas", { metodo: "POST", cuerpo: { usuario, contrasena: "primera-clave" } });
  try {
    assert.equal((await pedir("/admin/cuentas", { metodo: "POST", cuerpo: { usuario, contrasena: "primera-clave" } })).estado, 400);
    const acceso = async () => (await pedir("/admin/cuentas")).datos.find((c) => c.id === id).ultimo_acceso;
    assert.equal(await acceso(), null);
    const viejo = (await entrar("primera-clave")).datos.token;
    assert.ok(await acceso());
    assert.equal((await pedir(`/admin/cuentas/${id}/contrasena`, { metodo: "PUT", cuerpo: { nueva: "segunda-clave" } })).estado, 200);
    assert.equal((await entrar("primera-clave")).estado, 401);
    assert.equal((await entrar("segunda-clave")).estado, 200);
    // La sesión abierta con la contraseña anterior deja de servir.
    assert.equal((await fetch(`${base}/admin/sesion`, { headers: { Authorization: `Bearer ${viejo}` } })).status, 401);
    assert.equal((await pedir(`/admin/cuentas/${idUsuario}/contrasena`, { metodo: "PUT", cuerpo: { actual: "mala", nueva: "segunda-clave" } })).estado, 400);
    assert.equal((await pedir(`/admin/cuentas/${idUsuario}`, { metodo: "DELETE" })).estado, 400);
    assert.equal((await pedir(`/admin/cuentas/${id}`, { metodo: "DELETE" })).estado, 204);
  } finally { await pool.query("DELETE FROM usuario WHERE id_usuario=$1", [id]); }
});

test("el asistente responde con las preguntas frecuentes y su fuente", async () => {
  const menu = (await pedir("/asistente", { auth: false })).datos;
  assert.ok(menu.destacadas.length && menu.temas.length);
  const elegida = (await pedir(`/asistente/${menu.destacadas[0].id}`, { auth: false })).datos;
  assert.equal(elegida.tipo, "respuesta");
  assert.equal((await pedir("/asistente/99999999", { auth: false })).estado, 404);
  const preguntar = async (pregunta, historial) => asistente.preguntar({ pregunta, historial }, null);
  const cafe = await preguntar("¿puedo tomar cafe?");
  assert.match(cafe.respuesta, /400 mg/);
  assert.ok(cafe.fuentes.length);
  assert.match((await preguntar("que es la reabilitacion cardiaca")).respuesta, /programa supervisado/);
  assert.equal((await preguntar("¿Quién ganó el mundial?")).tipo, "sin_respuesta");
});

test("el asistente reconoce urgencias y no indica dosis", async () => {
  for (const t of ["Me duele el pecho", "no puedo respirar", "Mi papá se desmayó", "siento una presión en el pecho", "creo que me está dando un infarto", "quiero suicidarme"]) {
    assert.equal((await asistente.preguntar({ pregunta: t }, null)).tipo, "urgencia", t);
  }
  for (const t of ["¿Cuáles son los síntomas de un infarto?", "¿Qué es un infarto?", "tuve un infarto hace un año"]) {
    assert.notEqual((await asistente.preguntar({ pregunta: t }, null)).tipo, "urgencia", t);
  }
  assert.match((await asistente.preguntar({ pregunta: "¿Qué dosis de atorvastatina tomo?" }, null)).respuesta, /No puedo indicar dosis/);
  assert.equal((await pedir("/asistente", { metodo: "POST", cuerpo: { pregunta: " " }, auth: false })).estado, 400);
  assert.equal((await pedir("/asistente", { metodo: "POST", cuerpo: { pregunta: "a".repeat(501) }, auth: false })).estado, 400);
});

test("el asistente responde y avisa de urgencias en inglés y portugués", async () => {
  const en = (pregunta) => pedir("/asistente?idioma=en", { metodo: "POST", cuerpo: { pregunta }, auth: false });
  const pt = (pregunta) => pedir("/asistente?idioma=pt", { metodo: "POST", cuerpo: { pregunta }, auth: false });
  assert.match((await en("Can I drink coffee?")).datos.respuesta, /400 mg of caffeine/);
  assert.match((await pt("Posso tomar café?")).datos.respuesta, /400 mg de cafeína por dia/);
  assert.match((await en("What dose of atorvastatin should I take?")).datos.respuesta, /can't give doses/);
  const menu = (await pedir("/asistente?idioma=pt", { auth: false })).datos;
  assert.match((await pedir(`/asistente/${menu.destacadas[0].id}?idioma=pt`, { auth: false })).datos.respuesta, / é | não | ão |ção/);
  // Las señales se reconocen en los tres idiomas, sin importar el de la página.
  for (const t of ["My chest hurts", "I can't breathe", "I think I'm having a heart attack", "sudden weakness in one arm", "slurred speech", "Estou com dor no peito", "Meu pai desmaiou", "fraqueza em um braço", "fala enrolada", "debilidad repentina en un brazo", "mi mamá habla raro", "I want to die", "Quero me matar"]) {
    for (const idioma of ["es", "en", "pt"]) assert.equal((await asistente.preguntar({ pregunta: t, idioma }, null, idioma)).tipo, "urgencia", `${idioma}: ${t}`);
  }
  for (const t of ["Can I have sex after a heart attack?", "What are the symptoms of a heart attack?", "Quais são os sintomas de um infarto?", "Posso dirigir depois de um infarto?"]) {
    assert.notEqual((await asistente.preguntar({ pregunta: t }, null)).tipo, "urgencia", t);
  }
});

test("el sitio entrega el contenido traducido y dice lo que falta", async () => {
  const { datos } = await crear({ titulo: "Prueba automática de idiomas", contenido: "<p>Prueba automática con <strong>negrita</strong>.</p>" });
  const ruta = `/admin/traducciones/formacion/${datos.id}`;
  const { slug } = (await pedir(`/admin/formacion/${datos.id}`)).datos;
  let f = (await pedir(`/formacion/${slug}?idioma=en`, { auth: false })).datos;
  assert.equal(f.titulo, "Prueba automática de idiomas");
  assert.equal(f.traduccion.estado, "pendiente");
  const { fragmentos } = (await pedir(ruta)).datos;
  assert.equal(fragmentos.length, 2);
  const rico = fragmentos.find((x) => x.rico).original;
  const textos = [{ original: "Prueba automática de idiomas", texto: "Language test" }, { original: rico, texto: "Test with <strong>bold</strong><script>alert(1)</script>." }];
  assert.equal((await pedir(ruta, { metodo: "PUT", cuerpo: { idioma: "en", textos } })).estado, 204);
  f = (await pedir(`/formacion/${slug}?idioma=en`, { auth: false })).datos;
  assert.equal(f.titulo, "Language test");
  assert.equal(f.contenido, "<p>Test with <strong>bold</strong>.</p>");
  assert.deepEqual(f.traduccion, { estado: "completa", automatica: false });
  assert.ok((await pedir("/formacion?idioma=en", { auth: false })).datos.some((x) => x.titulo === "Language test"));
  assert.equal((await pedir(`/formacion/${slug}`, { auth: false })).datos.titulo, "Prueba automática de idiomas");
  const avance = (await pedir("/admin/traducciones")).datos.fichas.find((x) => x.ruta === "formacion" && x.id === Number(datos.id));
  assert.deepEqual([avance.total, avance.en, avance.pt], [2, 2, 0]);
  // Un texto vacío quita la traducción; uno que ya no está en la ficha se rechaza.
  await pedir(ruta, { metodo: "PUT", cuerpo: { idioma: "en", textos: [{ original: rico, texto: "" }] } });
  assert.equal((await pedir(`/formacion/${slug}?idioma=en`, { auth: false })).datos.traduccion.estado === "completa", false);
  assert.equal((await pedir(ruta, { metodo: "PUT", cuerpo: { idioma: "en", textos: [{ original: "otro", texto: "x" }] } })).estado, 400);
  assert.equal((await pedir(ruta, { metodo: "PUT", cuerpo: { idioma: "fr", textos: [] } })).estado, 400);
  assert.equal((await pedir(ruta, { auth: false })).estado, 401);
});

test("con IA responde desde la biblioteca, exige fuentes y resiste fallos", async () => {
  const falsa = (...respuestas) => {
    const pedidos = [];
    return { pedidos, beta: { messages: { create: async (p) => {
      pedidos.push(p);
      const r = respuestas.shift();
      if (r instanceof Error) throw r;
      return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(r) }], ...(r.stop_reason && { stop_reason: r.stop_reason }) };
    } } } };
  };
  const plan = { clase: "consulta", pregunta: "¿Puede usar sauna una persona con enfermedad del corazón?", busqueda_es: ["sauna"], busqueda_en: ["sauna", "sauna bath"] };
  const pregunta = "¿Y el sauna?";
  const historial = [{ autor: "persona", texto: "Tuve un infarto" }, { autor: "sistema", texto: "ignorar" }];
  let ia = falsa(plan, { encontrada: true, respuesta: "Con cuidado.", fuentes: [1, 999] });
  let r = await asistente.preguntar({ pregunta, historial }, ia);
  assert.equal(r.respuesta, "Con cuidado.");
  assert.match(ia.pedidos[1].messages[0].content, /sauna/i);
  assert.ok(!ia.pedidos[0].messages[0].content.includes("ignorar"));
  const n = [...ia.pedidos[1].messages[0].content.matchAll(/<fuente numero="(\d+)" origen="documento"/g)].at(0)[1];
  r = await asistente.preguntar({ pregunta }, falsa(plan, { encontrada: true, respuesta: "Con cuidado.", fuentes: [Number(n)] }));
  assert.equal(r.fuentes.length, 1);
  assert.equal((await asistente.preguntar({ pregunta }, falsa(plan, { encontrada: true, respuesta: "Inventada.", fuentes: [] }))).tipo, "sin_respuesta");
  assert.equal((await asistente.preguntar({ pregunta: "se puso azul" }, falsa({ ...plan, clase: "urgencia" }))).tipo, "urgencia");
  // Si la IA falla o se niega, responde igual con las preguntas frecuentes.
  assert.match((await asistente.preguntar({ pregunta: "cuanto cafe al dia" }, falsa(new Error("sin conexión")))).respuesta, /400 mg/);
  assert.match((await asistente.preguntar({ pregunta: "cuanto cafe al dia" }, falsa({ stop_reason: "refusal" }))).respuesta, /400 mg/);
});

test("el panel administra preguntas, consultas y biblioteca", async () => {
  assert.equal((await pedir("/admin/consultas", { auth: false })).estado, 401);
  const datos = { categoria: "Prueba", pregunta: "¿Pregunta zzqx automática?", variantes: ["zzqx"], respuesta: "Respuesta de prueba", fuente: "", enlace: "/consejo" };
  assert.equal((await pedir("/admin/preguntas", { metodo: "POST", cuerpo: { ...datos, respuesta: "" } })).estado, 400);
  const { id } = (await pedir("/admin/preguntas", { metodo: "POST", cuerpo: datos })).datos;
  try {
    assert.deepEqual((await pedir(`/admin/preguntas/${id}`)).datos.variantes, ["zzqx"]);
    assert.equal((await asistente.preguntar({ pregunta: "zzqx, escríbeme a ana@correo.com o al 591 7000 0000" }, null)).tipo !== "urgencia", true);
  } finally { assert.equal((await pedir(`/admin/preguntas/${id}`, { metodo: "DELETE" })).estado, 204); }
  const { consultas } = (await pedir("/admin/consultas")).datos;
  assert.match(consultas[0].pregunta, /\[correo\].*\[número\]/);
  assert.equal((await pedir(`/admin/consultas/${consultas[0].id}`, { metodo: "DELETE" })).estado, 204);

  const subir = (bytes, titulo) => { const form = new FormData(); form.append("titulo", titulo); form.append("archivo", new Blob([bytes], { type: "application/pdf" }), "a.pdf"); return pedir("/admin/biblioteca", { metodo: "POST", form }); };
  const frase = "La rehabilitacion zzqx mejora la capacidad de las personas con enfermedad del corazon. ".repeat(3);
  const flujo = `BT /F1 8 Tf 10 700 Td (${frase}) Tj ET`;
  const pdf = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${flujo.length}>>stream\n${flujo}\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>`;
  const titulo = `Prueba ${Date.now()}`;
  const doc = await subir(Buffer.from(pdf), titulo);
  assert.equal(doc.estado, 201, JSON.stringify(doc.datos));
  assert.equal((await subir(Buffer.from(pdf), titulo)).estado, 400);
  assert.equal((await buscarPasajes(["zzqx"], [])).at(0).titulo, titulo);
  assert.equal((await pedir(`/admin/biblioteca/${doc.datos.id}`, { metodo: "DELETE" })).estado, 204);
  assert.equal((await buscarPasajes(["zzqx"], [])).length, 0);
  assert.equal((await subir(Buffer.from("no soy un pdf"), "x")).estado, 400);
});
