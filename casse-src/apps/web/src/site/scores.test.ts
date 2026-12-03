import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readScores, saveScore } from './scores';

const entry = (pseudo: string, score: number) => ({ pseudo, score, bricks: 3, durationMs: 5000 });

describe('classement local', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    });
  });

  it('garde les dix meilleurs, du plus haut au plus bas', () => {
    for (let i = 1; i <= 12; i++) expect(saveScore(entry(`j${i}`, i * 10))).toBe('ok');
    expect(readScores().map((s) => s.score)).toEqual([120, 110, 100, 90, 80, 70, 60, 50, 40, 30]);
  });

  it('refuse un pseudo invalide', () => {
    expect(saveScore(entry('<b>', 10))).toBe('pseudo');
    expect(saveScore(entry('   ', 10))).toBe('pseudo');
    expect(readScores()).toEqual([]);
  });

  it('ignore un stockage abîmé', () => {
    localStorage.setItem('casse-site:scores', '{oups');
    expect(readScores()).toEqual([]);
  });
});
