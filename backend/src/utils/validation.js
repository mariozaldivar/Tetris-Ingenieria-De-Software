export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const esUuid = (valor) => {
  return typeof valor === "string" && UUID_REGEX.test(valor);
};

// Regresa el texto sin espacios a los lados, o "" si no es texto
export const limpiarTexto = (valor) => {
  if (typeof valor !== "string") {
    return "";
  }
  return valor.trim();
};
