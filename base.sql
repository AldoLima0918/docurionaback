-- Consejo de Rehabilitación Cardíaca · SIAC
-- Se puede ejecutar varias veces: solo crea lo que falta.

CREATE TABLE IF NOT EXISTS usuario (
  id_usuario BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario VARCHAR(80) NOT NULL UNIQUE CHECK (btrim(usuario) <> ''),
  contrasena_hash TEXT NOT NULL,
  ultimo_acceso TIMESTAMPTZ
);
-- Para bases creadas con una versión anterior.
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS ultimo_acceso TIMESTAMPTZ;

-- Imágenes (WebP ya optimizadas) y PDF. El identificador es aleatorio.
CREATE TABLE IF NOT EXISTS archivo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(255) NOT NULL,
  mime VARCHAR(30) NOT NULL CHECK (mime IN ('image/webp', 'application/pdf')),
  datos BYTEA NOT NULL,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Oferta académica: cursos, diplomados y maestrías.
CREATE TABLE IF NOT EXISTS formacion (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  tipo VARCHAR(12) NOT NULL CHECK (tipo IN ('curso', 'diplomado', 'maestria')),
  titulo VARCHAR(250) NOT NULL,
  resumen VARCHAR(500) NOT NULL DEFAULT '',
  contenido TEXT NOT NULL DEFAULT '',
  modalidad VARCHAR(12) NOT NULL DEFAULT 'virtual' CHECK (modalidad IN ('virtual', 'presencial', 'hibrida')),
  fecha_inicio DATE,
  fecha_fin DATE,
  duracion VARCHAR(120) NOT NULL DEFAULT '',
  docentes VARCHAR(500) NOT NULL DEFAULT '',
  institucion VARCHAR(250) NOT NULL DEFAULT '',
  inversion VARCHAR(250) NOT NULL DEFAULT '',
  url_inscripcion VARCHAR(500),
  id_imagen UUID REFERENCES archivo(id),
  id_pdf UUID REFERENCES archivo(id),
  publicado BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fecha_fin IS NULL OR fecha_inicio IS NULL OR fecha_fin >= fecha_inicio)
);

-- Noticias, editoriales y webinars.
CREATE TABLE IF NOT EXISTS publicacion (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  tipo VARCHAR(12) NOT NULL CHECK (tipo IN ('noticia', 'editorial', 'webinar')),
  titulo VARCHAR(250) NOT NULL,
  resumen VARCHAR(500) NOT NULL DEFAULT '',
  contenido TEXT NOT NULL DEFAULT '',
  autor VARCHAR(200) NOT NULL DEFAULT '',
  fecha DATE NOT NULL,
  fecha_evento DATE,
  url_inscripcion VARCHAR(500),
  id_imagen UUID REFERENCES archivo(id),
  publicado BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Las bases creadas con una versión anterior no admitían noticias.
ALTER TABLE publicacion DROP CONSTRAINT IF EXISTS publicacion_tipo_check;
ALTER TABLE publicacion ADD CONSTRAINT publicacion_tipo_check CHECK (tipo IN ('noticia', 'editorial', 'webinar'));

-- Galería: cada álbum guarda sus fotos en orden, como [{"id_imagen": "...", "leyenda": "..."}].
CREATE TABLE IF NOT EXISTS album (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  titulo VARCHAR(250) NOT NULL,
  descripcion VARCHAR(1000) NOT NULL DEFAULT '',
  fecha DATE NOT NULL,
  fotos JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(fotos) = 'array'),
  publicado BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Páginas institucionales de la SIAC. Cada bloque es {"tipo", "titulo", "contenido", "items": [...]}.
CREATE TABLE IF NOT EXISTS pagina (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  titulo VARCHAR(250) NOT NULL,
  resumen VARCHAR(500) NOT NULL DEFAULT '',
  orden INTEGER NOT NULL DEFAULT 0,
  bloques JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(bloques) = 'array'),
  publicado BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "menu": página del menú La SIAC. "consejo": ficha de un consejo científico, con su logo.
ALTER TABLE pagina ADD COLUMN IF NOT EXISTS seccion VARCHAR(12) NOT NULL DEFAULT 'menu' CHECK (seccion IN ('menu', 'consejo'));
ALTER TABLE pagina ADD COLUMN IF NOT EXISTS id_imagen UUID REFERENCES archivo(id);

-- Artículos de la SIAC, agrupados por tema: ["Editoriales", "Consejo SIAC Mujer"].
CREATE TABLE IF NOT EXISTS articulo (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  titulo VARCHAR(250) NOT NULL,
  resumen VARCHAR(500) NOT NULL DEFAULT '',
  contenido TEXT NOT NULL DEFAULT '',
  autor VARCHAR(200) NOT NULL DEFAULT '',
  fecha DATE NOT NULL,
  temas JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(temas) = 'array'),
  id_imagen UUID REFERENCES archivo(id),
  publicado BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Calendario científico.
CREATE TABLE IF NOT EXISTS evento (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  titulo VARCHAR(250) NOT NULL,
  tipo VARCHAR(80) NOT NULL DEFAULT '',
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio),
  lugar VARCHAR(250) NOT NULL DEFAULT '',
  url VARCHAR(500),
  contenido TEXT NOT NULL DEFAULT '',
  id_imagen UUID REFERENCES archivo(id),
  publicado BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Textos y datos de contacto editados desde el panel. Una sola fila; lo que falte usa el texto original del sitio.
CREATE TABLE IF NOT EXISTS sitio (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  datos JSONB NOT NULL
);

-- Directorio del Consejo: directiva y miembros activos.
CREATE TABLE IF NOT EXISTS miembro (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre VARCHAR(160) NOT NULL,
  cargo VARCHAR(120) NOT NULL DEFAULT 'Miembro activo',
  pais VARCHAR(80) NOT NULL,
  directiva BOOLEAN NOT NULL DEFAULT false,
  orden INTEGER NOT NULL DEFAULT 0,
  id_imagen UUID REFERENCES archivo(id)
);

-- Asistente: preguntas frecuentes con la respuesta revisada y su fuente.
CREATE TABLE IF NOT EXISTS pregunta (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  categoria VARCHAR(80) NOT NULL,
  pregunta VARCHAR(250) NOT NULL,
  variantes JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(variantes) = 'array'),
  respuesta TEXT NOT NULL,
  fuente TEXT NOT NULL DEFAULT '',
  enlace VARCHAR(500),
  destacada BOOLEAN NOT NULL DEFAULT false,
  orden INTEGER NOT NULL DEFAULT 0
);

-- Biblioteca del asistente: guías y artículos divididos en pasajes. Es de consulta interna, el sitio no la publica.
CREATE TABLE IF NOT EXISTS documento (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titulo VARCHAR(250) NOT NULL UNIQUE,
  cita VARCHAR(250) NOT NULL DEFAULT '',
  idioma VARCHAR(2) NOT NULL CHECK (idioma IN ('es', 'en')),
  prioridad SMALLINT NOT NULL DEFAULT 1,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pasaje (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_documento BIGINT NOT NULL REFERENCES documento(id) ON DELETE CASCADE,
  pagina INTEGER,
  texto TEXT NOT NULL,
  busqueda TSVECTOR NOT NULL
);
CREATE INDEX IF NOT EXISTS pasaje_busqueda ON pasaje USING GIN (busqueda);
CREATE INDEX IF NOT EXISTS pasaje_documento ON pasaje (id_documento);

-- Lo que la gente escribe al asistente, sin datos de quién pregunta. Se borra al año.
CREATE TABLE IF NOT EXISTS consulta (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pregunta VARCHAR(500) NOT NULL,
  respuesta TEXT NOT NULL,
  resultado VARCHAR(20) NOT NULL CHECK (resultado IN ('respondida', 'sugerencias', 'sin_respuesta', 'urgencia')),
  con_ia BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS consulta_creado ON consulta (creado);

-- Traducciones del contenido al inglés y al portugués, párrafo por párrafo. La clave es el md5 del texto en español.
CREATE TABLE IF NOT EXISTS traduccion (
  idioma VARCHAR(2) NOT NULL CHECK (idioma IN ('en', 'pt')),
  clave CHAR(32) NOT NULL,
  original TEXT NOT NULL,
  texto TEXT NOT NULL CHECK (btrim(texto) <> ''),
  -- true mientras ninguna persona la haya revisado en el panel.
  automatica BOOLEAN NOT NULL DEFAULT false,
  creado TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (idioma, clave)
);
