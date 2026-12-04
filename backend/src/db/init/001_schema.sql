CREATE TABLE usuarios (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username        VARCHAR(20) NOT NULL UNIQUE CHECK (char_length(username) >= 3),
    -- Hash bcrypt generado en el backend; incluye el salt y el costo
    password_hash   TEXT NOT NULL,
    fecha_creacion  TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultimo_login    TIMESTAMPTZ
);

CREATE TABLE scoreboards (
    -- UUID para que el enlace compartido no sea adivinable
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_user         INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    fecha_creacion  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE puntajes (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_scoreboard   UUID NOT NULL REFERENCES scoreboards(id) ON DELETE CASCADE,
    nombre          VARCHAR(10) NOT NULL CHECK (char_length(trim(nombre)) > 0),
    puntaje         INTEGER NOT NULL CHECK (puntaje >= 0),
    fecha           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_scoreboards_id_user ON scoreboards (id_user);
CREATE INDEX idx_puntajes_leaderboard ON puntajes (id_scoreboard, puntaje DESC);
