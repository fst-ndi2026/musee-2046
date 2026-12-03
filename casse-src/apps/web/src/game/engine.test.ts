import { describe, expect, it } from 'vitest';
import { bounceWalls, brickPoints, collideBallRect, normalizeSpeed, paddleBounce, type Ball } from './engine';

const ball = (o: Partial<Ball>): Ball => ({ x: 0, y: 0, vx: 0, vy: 0, r: 5, ...o });

describe('moteur du casse-briques', () => {
  it('rebondit verticalement en touchant le dessous d’une brique', () => {
    const b = ball({ x: 50, y: 24, vx: 10, vy: -100 });
    expect(collideBallRect(b, { x: 0, y: 0, w: 100, h: 20 })).toBe(true);
    expect(b.vy).toBeGreaterThan(0);
    expect(b.vx).toBe(10);
  });

  it('rebondit horizontalement en touchant le côté', () => {
    const b = ball({ x: 103, y: 10, vx: -100, vy: 5 });
    expect(collideBallRect(b, { x: 0, y: 0, w: 100, h: 20 })).toBe(true);
    expect(b.vx).toBeGreaterThan(0);
  });

  it('ignore une brique éloignée', () => {
    const b = ball({ x: 300, y: 300, vx: 1, vy: 1 });
    expect(collideBallRect(b, { x: 0, y: 0, w: 100, h: 20 })).toBe(false);
  });

  it('renvoie la balle vers le haut sur la raquette, en biais selon l’impact', () => {
    const b = ball({ x: 190, y: 498, vx: 0, vy: 300 });
    expect(paddleBounce(b, { x: 100, y: 500, w: 100, h: 12 }, 300)).toBe(true);
    expect(b.vy).toBeLessThan(0);
    expect(b.vx).toBeGreaterThan(0);
    expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(300);
  });

  it('détecte une balle perdue en bas', () => {
    expect(bounceWalls(ball({ x: 50, y: 620, vy: 10 }), 400, 600)).toBe(true);
    expect(bounceWalls(ball({ x: 50, y: 300, vy: 10 }), 400, 600)).toBe(false);
  });

  it('évite les trajectoires horizontales', () => {
    const b = ball({ vx: 100, vy: 1 });
    normalizeSpeed(b, 100);
    expect(Math.abs(b.vy)).toBeGreaterThanOrEqual(29);
    expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(100);
  });

  it('plafonne le combo à ×5 (cohérent avec l’API)', () => {
    expect(brickPoints(1)).toBe(10);
    expect(brickPoints(9)).toBe(50);
  });
});
