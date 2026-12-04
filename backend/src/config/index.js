import "dotenv/config";

function required(name) {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return v;
}

export const config = {
  port: Number(required("PORT")),
  db: {
    host: required("PSQL_HOST"),
    port: Number(required("PSQL_PORT")),
    user: required("PSQL_USER"),
    password: required("PSQL_PASSWORD"),
    database: required("PSQL_DB"),
  },
  jwt: {
    secret: required("JWT_SECRET"),
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  },
};
