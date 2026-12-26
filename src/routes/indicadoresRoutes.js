const express = require("express");
const service = require("../services/indicadoresService");
const { authenticate } = require("../middleware/loginMiddleware");

// Administración de indicadores por gestión (requiere sesión).
const router = express.Router();
router.use(authenticate);

const accion = (fn) => async (req, res, next) => {
  try { await fn(req, res); }
  catch (error) {
    if (error instanceof service.ErrorIndicador) return res.status(error.status).json({ success: false, message: error.message });
    return next(error);
  }
};

router.get("/", accion(async (req, res) => res.json({ success: true, data: await service.listar() })));
router.put("/", accion(async (req, res) => res.json({ success: true, message: "Indicadores guardados correctamente.", data: { gestion: await service.guardar(req.body) } })));
router.delete("/:gestion", accion(async (req, res) => { await service.eliminar(req.params.gestion); res.json({ success: true, message: "Gestión eliminada correctamente." }); }));

module.exports = router;
