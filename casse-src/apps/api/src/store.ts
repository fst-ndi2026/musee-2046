import pg from 'pg';

export type ScoreInput = {
  pseudo: string;
  score: number;
  bricks: number;
  durationMs: number;
};

export type Score = ScoreInput & { id: number; createdAt: string };

export interface ScoreStore {
  kind: 'memory' | 'postgres';
  add(input: ScoreInput): Promise<Score>;
  top(limit: number): Promise<Score[]>;
}

const byRank = (a: Score, b: Score) => b.score - a.score || a.durationMs - b.durationMs;

/** Stockage en mémoire : utilisé quand DATABASE_URL n'est pas défini (dev, démo). */
export function createMemoryStore(): ScoreStore {
  const rows: Score[] = [];
  let nextId = 1;
  return {
    kind: 'memory',
    async add(input) {
      const row: Score = { ...input, id: nextId++, createdAt: new Date().toISOString() };
      rows.push(row);
      rows.sort(byRank);
      if (rows.length > 500) rows.length = 500;
      return row;
    },
    async top(limit) {
      return rows.slice(0, limit);
    },
  };
}

type ScoreRow = {
  id: number;
  pseudo: string;
  score: number;
  bricks: number;
  duration_ms: number;
  created_at: Date;
};

const fromRow = (r: ScoreRow): Score => ({
  id: r.id,
  pseudo: r.pseudo,
  score: r.score,
  bricks: r.bricks,
  durationMs: r.duration_ms,
  createdAt: new Date(r.created_at).toISOString(),
});

/** Stockage PostgreSQL (Neon, ou docker en local). Requêtes paramétrées uniquement. */
export function createPgStore(connectionString: string): ScoreStore {
  const local = /localhost|127\.0\.0\.1/.test(connectionString);
  const pool = new pg.Pool({
    connectionString,
    max: 3,
    ssl: local ? false : { rejectUnauthorized: true },
  });
  return {
    kind: 'postgres',
    async add(s) {
      const { rows } = await pool.query<ScoreRow>(
        'INSERT INTO scores (pseudo, score, bricks, duration_ms) VALUES ($1, $2, $3, $4) RETURNING *',
        [s.pseudo, s.score, s.bricks, s.durationMs],
      );
      return fromRow(rows[0]);
    },
    async top(limit) {
      const { rows } = await pool.query<ScoreRow>(
        'SELECT * FROM scores ORDER BY score DESC, duration_ms ASC LIMIT $1',
        [limit],
      );
      return rows.map(fromRow);
    },
  };
}

export function createStore(): ScoreStore {
  const url = process.env.DATABASE_URL;
  return url ? createPgStore(url) : createMemoryStore();
}
