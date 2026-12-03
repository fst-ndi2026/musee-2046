// Classement local : le musée est hébergé en statique, sans API. Les scores restent sur cet appareil.
export type Score = { id: number; pseudo: string; score: number; bricks: number; durationMs: number };

const KEY = 'casse-site:scores';
const PSEUDO = /^[\p{L}\p{N} _.-]{1,20}$/u; // mêmes règles que le serveur du projet d'origine

export function readScores(): Score[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.filter((s): s is Score => typeof s?.pseudo === 'string' && Number.isFinite(s?.score));
  } catch {
    return [];
  }
}

/** Ajoute un score et garde les dix meilleurs. */
export function saveScore(entry: Omit<Score, 'id'>): 'ok' | 'pseudo' | 'storage' {
  const pseudo = entry.pseudo.trim();
  if (!PSEUDO.test(pseudo)) return 'pseudo';
  const list = readScores();
  const id = list.reduce((max, s) => Math.max(max, s.id), 0) + 1;
  const top = [...list, { ...entry, pseudo, id }].sort((a, b) => b.score - a.score).slice(0, 10);
  try {
    localStorage.setItem(KEY, JSON.stringify(top));
    return 'ok';
  } catch {
    return 'storage';
  }
}
