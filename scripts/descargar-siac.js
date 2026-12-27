// Descarga las publicaciones del consejo desde siacardio.com y las deja en /semilla.
// Uso: node scripts/descargar-siac.js   (solo hace falta para actualizar la semilla)
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { limpiarHtml, textoPlano } = require("../src/utils/html");

const SITIO = "https://siacardio.com";
const CATEGORIA = 185;
const DIR = path.join(__dirname, "..", "semilla");
// La API de WordPress no publica los autores ni la fecha del evento: se toman de la página.
const DATOS = {
  "guia-esc-2026": { autor: "SIAC", fecha_evento: "2026-11-09" },
  "hipertension-pulmonar": { autor: "Dr. Renzo Soca" },
  "el-ejercicio-como": { autor: "Joselyn Noriega Saldaña" },
  "el-movimiento-como": { autor: "Dr. Norberto Bornancini" },
  "webinar-utilidad": { autor: "SIAC", fecha_evento: "2026-04-13" },
  "hiit-versus": { autor: "Dra. Melanie Banquerque" },
};

async function bajarImagen(url, nombre) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const bytes = Buffer.from(await r.arrayBuffer());
  await sharp(bytes).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(DIR, "img", nombre));
  return nombre;
}

(async () => {
  fs.mkdirSync(path.join(DIR, "img"), { recursive: true });
  const posts = await (await fetch(`${SITIO}/wp-json/wp/v2/posts?per_page=50&categories=${CATEGORIA}&_embed=1`)).json();
  const salida = await Promise.all(posts.map(async (p) => {
    const terminos = p._embedded["wp:term"].flat().map((t) => t.name);
    const portada = p._embedded["wp:featuredmedia"]?.[0]?.source_url;
    let html = p.content.rendered;
    const urls = [...new Set([...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]))];
    await Promise.all(urls.map(async (u, i) => {
      const n = await bajarImagen(u, `${p.slug.slice(0, 40)}-${i + 1}.webp`);
      html = html.split(u).join(`semilla:${n}`);
    }));
    const datos = Object.entries(DATOS).find(([k]) => p.slug.startsWith(k))?.[1] ?? {};
    // Los subtítulos del original son párrafos en negrita: se convierten en encabezados reales.
    let contenido = limpiarHtml(html)
      .replace(/<p>((?:<strong>|<u>|<\/u>|<\/strong>|[^<])+)<\/p>/g, (todo, dentro) => {
        const suelto = dentro.replace(/<strong>.*?<\/strong>/gs, "").trim();
        const texto = textoPlano(dentro);
        return dentro.includes("<strong>") && !suelto && texto.length <= 110 && !/^\d+ hs|^Lunes/.test(texto) ? `<h2>${texto}</h2>` : todo;
      });
    const zoom = /href="(https:\/\/us02web\.zoom\.us[^"]+)"/.exec(contenido)?.[1] ?? null;
    // El botón de inscripción pasa a ser un campo propio.
    if (zoom) contenido = contenido.replace(/(<p>)?<a href="https:\/\/us02web[^>]*>[\s\S]*?<\/a>(<\/p>)?\s*/, "");
    return {
      slug: p.slug,
      tipo: terminos.includes("Webinar") ? "webinar" : "editorial",
      titulo: textoPlano(p.title.rendered).replace(/^Webinar\s+–\s+/, ""),
      autor: datos.autor ?? "SIAC",
      fecha_evento: datos.fecha_evento ?? null,
      url_inscripcion: zoom,
      fecha: p.date.slice(0, 10),
      resumen: textoPlano(p.excerpt.rendered).replace(/\s*(\[…\]|…)$/, "…"),
      imagen: portada ? await bajarImagen(portada, `${p.slug.slice(0, 40)}.webp`) : null,
      contenido,
    };
  }));
  fs.writeFileSync(path.join(DIR, "publicaciones.json"), JSON.stringify(salida, null, 2));
  console.log(salida.map((s) => `${s.fecha} ${s.tipo} ${s.titulo} (${s.contenido.length})`).join("\n"));
})();
