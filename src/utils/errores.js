/** Error que se puede mostrar tal cual a quien usa el panel. */
class ErrorPeticion extends Error {
  constructor(mensaje, estado = 400) { super(mensaje); this.estado = estado; }
}
module.exports = { ErrorPeticion };
