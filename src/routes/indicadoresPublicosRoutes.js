const express = require("express");
const service = require("../services/indicadoresService");

// Indicadores de la gestión más reciente (lectura pública).
const router = express.Router();
router.get("/", async (req, res, next) => {
  try { res.json({ success: true, data: await service.actual() }); }
  catch (error) { next(error); }
});

module.exports = router;
