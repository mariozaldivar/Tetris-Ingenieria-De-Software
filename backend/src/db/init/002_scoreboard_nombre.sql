-- El DEFAULT temporal da nombre a los scoreboards que ya existan; después se quita
-- para que los nuevos siempre tengan que traer uno
ALTER TABLE scoreboards
    ADD COLUMN nombre VARCHAR(50) NOT NULL DEFAULT 'Mi scoreboard'
    CHECK (char_length(trim(nombre)) > 0);

ALTER TABLE scoreboards ALTER COLUMN nombre DROP DEFAULT;
