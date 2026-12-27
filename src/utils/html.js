const sanitizeHtml = require("sanitize-html");

/** HTML del editor o importado: solo etiquetas de texto, sin estilos ni scripts. */
function limpiarHtml(html) {
  return sanitizeHtml(String(html ?? ""), {
    allowedTags: ["p", "h2", "h3", "strong", "em", "u", "ul", "ol", "li", "a", "br", "blockquote", "img", "sup", "sub", "table", "thead", "tbody", "tr", "th", "td", "figure", "figcaption", "iframe"],
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "docs.google.com", "open.spotify.com"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt"], iframe: ["src", "title", "allowfullscreen"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"], ol: ["start"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https", "semilla"] },
    transformTags: {
      b: "strong", i: "em", h1: "h2", h4: "h3", h5: "h3", h6: "h3",
      // Los enlaces a este mismo sitio se abren en la misma pestaña.
      a: (tag, at) => ({ tagName: "a", attribs: /^\/(?!\/|api\/)/.test(at.href || "") ? { href: at.href } : { href: at.href || "", target: "_blank", rel: "noopener noreferrer" } }),
    },
    exclusiveFilter: (f) => (f.tag === "iframe" && !f.attribs.src) || ["p", "h2", "h3", "li", "strong", "em"].includes(f.tag) && !f.text.replace(/\u00a0/g, " ").trim() && !f.mediaChildren.length,
  }).replace(/\s*\n\s*/g, "\n").trim();
}

function textoPlano(html) {
  return sanitizeHtml(String(html ?? ""), { allowedTags: [], allowedAttributes: {} })
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/[\s\u00a0]+/g, " ").trim();
}

module.exports = { limpiarHtml, textoPlano };
