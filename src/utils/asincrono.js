/** Express 4 no captura los errores de funciones async: esto los envía al manejador común. */
const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { asincrono };
