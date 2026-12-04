import { UUID_REGEX } from "../utils/validation.js";

function limpiarNombre(nombre) {
  const limpio = typeof nombre === "string" ? nombre.trim() : "";
  return limpio.length >= 1 && limpio.length <= 50 ? limpio : null;
}

export function crearScoreboardsController(almacenamiento) {
  async function listScoreboards(req, res) {
    return res.json(await almacenamiento.listarDeUsuario(req.user.id));
  }

  async function createScoreboard(req, res) {
    const nombre = limpiarNombre(req.body?.nombre);
    if (!nombre) {
      return res.status(400).json({ error: "El nombre debe tener de 1 a 50 caracteres" });
    }

    // El dueño sale del token (requireAuth), nunca del body
    const creado = await almacenamiento.crear(req.user.id, nombre);
    if (!creado) {
      return res.status(401).json({ error: "El usuario ya no existe" });
    }
    return res.status(201).json(creado);
  }

  async function renameScoreboard(req, res) {
    const { id } = req.params;
    const nombre = limpiarNombre(req.body?.nombre);

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: "El id no es un UUID válido" });
    }
    if (!nombre) {
      return res.status(400).json({ error: "El nombre debe tener de 1 a 50 caracteres" });
    }

    const renombrado = await almacenamiento.renombrar(id, req.user.id, nombre);
    // Mismo 404 si no existe o si es de otro usuario, para no revelar scoreboards ajenos
    if (!renombrado) {
      return res.status(404).json({ error: "Scoreboard no encontrado" });
    }
    return res.json(renombrado);
  }

  return { listScoreboards, createScoreboard, renameScoreboard };
}
