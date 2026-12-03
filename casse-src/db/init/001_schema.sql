-- Classement du Casse-site
CREATE TABLE IF NOT EXISTS scores (
  id          SERIAL PRIMARY KEY,
  pseudo      VARCHAR(20)  NOT NULL,
  score       INTEGER      NOT NULL CHECK (score >= 0),
  bricks      INTEGER      NOT NULL CHECK (bricks >= 0),
  duration_ms INTEGER      NOT NULL CHECK (duration_ms > 0),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scores_rank_idx ON scores (score DESC, duration_ms ASC);

