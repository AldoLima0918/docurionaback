# Servidor del Consejo de Rehabilitación Cardíaca · SIAC

API en Express y PostgreSQL para la oferta académica, las noticias, la galería, el directorio, los textos del sitio y las cuentas del panel.

1. Copia `.env.copy` como `.env` y complétalo.
2. `npm install`
3. `npm run db` crea la base, las tablas y el contenido inicial. Se puede repetir sin perder datos.
4. `npm run admin` crea o cambia la cuenta del panel.
5. `npm run dev`

`npm run ejemplos` carga programas, una noticia y un álbum ficticios para ver el sitio completo; `npm run ejemplos:quitar` los borra. Quítalos antes de publicar.

`npm test` prueba la API contra la base de `.env` y borra lo que crea.

Las imágenes se convierten a WebP y se guardan, junto con los PDF, en PostgreSQL.

## Asistente

El botón del sitio responde preguntas en este orden:

1. Si alguien describe una posible urgencia, muestra el aviso de emergencias.
2. Si la pregunta coincide con una de las preguntas frecuentes, muestra esa respuesta y su fuente. Las preguntas se editan en el panel. Las de cursos, contacto, miembros y eventos se arman con lo publicado en el sitio.
3. Si hay `ANTHROPIC_API_KEY` en `.env`, Claude redacta la respuesta solo con la biblioteca de guías y las preguntas frecuentes, y cita la fuente.
4. Si no hay respuesta confiable, lo dice y ofrece las preguntas parecidas.

La clave se crea en https://platform.claude.com y se guarda solo en el `.env` del servidor, que se reinicia después. Cada respuesta con IA tiene costo: `ASISTENTE_LIMITE_DIARIO` fija el máximo cada 24 horas (300 si no se indica). El modelo, Claude Opus 5.6, conserva los datos 30 días. Con la IA activa, lo que la persona escribe se envía a Anthropic.

Las consultas se guardan sin datos de quien pregunta y se borran al año. La biblioteca contiene documentos con derechos de autor: es de consulta interna y el sitio no publica su texto.
