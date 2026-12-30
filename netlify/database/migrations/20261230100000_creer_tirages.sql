CREATE TABLE tirages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  saint TEXT NOT NULL,
  pour TEXT NOT NULL CHECK (pour IN ('soi', 'proche')),
  appareil TEXT NOT NULL
);
CREATE INDEX tirages_cree_le ON tirages (cree_le DESC);
