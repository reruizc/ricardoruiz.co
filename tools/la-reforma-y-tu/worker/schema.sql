-- Una fila por persona que llega al resultado. Nada que identifique: sin nombre, sin IP, sin hora exacta.
-- El municipio exacto solo se guarda si tiene 50.000 habitantes o más (lo decide la página); si no, queda el tamaño.
CREATE TABLE IF NOT EXISTS respuestas (
  id TEXT PRIMARY KEY,          -- aleatorio por partida (crypto.randomUUID), no por persona
  dia TEXT NOT NULL,            -- fecha en Bogotá, sin hora
  origen TEXT,                  -- desde qué dirección se hizo (github.io, workers.dev, prueba)
  version TEXT,                 -- versión del texto de la reforma con que se calculó
  dep TEXT, mun TEXT, tam_mun TEXT, comuna TEXT, zona TEXT,
  estrato TEXT, oficio TEXT, ingreso TEXT, costos TEXT, casa_formal TEXT,
  hogar TEXT, vivienda TEXT, patrimonio TEXT,
  compra TEXT, planes TEXT, mueve TEXT, situ TEXT,
  n_sube INTEGER, n_baja INTEGER, plata INTEGER,
  sube TEXT, baja TEXT
);
CREATE INDEX IF NOT EXISTS respuestas_dia ON respuestas (dia);
-- Totales agregados que quedan después del cierre (25-dic-2026), cuando se borran todas las respuestas.
CREATE TABLE IF NOT EXISTS totales (id INTEGER PRIMARY KEY CHECK (id = 1), dia TEXT NOT NULL, datos TEXT NOT NULL);
