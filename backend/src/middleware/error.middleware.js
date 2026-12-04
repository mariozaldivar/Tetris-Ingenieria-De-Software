export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode;

  // Errores del propio Express, por ejemplo un JSON mal formado
  if (err.status) {
    statusCode = err.status;
  }

  if (statusCode < 400) {
    statusCode = 500;
  }

  res.status(statusCode);

  if (statusCode >= 500) {
    console.error(err);
    res.json({ error: "Error interno del servidor" });
    return;
  }

  res.json({ error: err.message });
};
