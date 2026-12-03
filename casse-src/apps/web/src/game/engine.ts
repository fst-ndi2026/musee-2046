// Logique pure du casse-briques (sans DOM) : testable avec vitest.

export type Rect = { x: number; y: number; w: number; h: number };
export type Ball = { x: number; y: number; vx: number; vy: number; r: number };

/** Si la balle touche le rectangle, la fait rebondir sur l'axe de plus faible pénétration. */
export function collideBallRect(b: Ball, rc: Rect): boolean {
  const cx = Math.max(rc.x, Math.min(b.x, rc.x + rc.w));
  const cy = Math.max(rc.y, Math.min(b.y, rc.y + rc.h));
  const dx = b.x - cx;
  const dy = b.y - cy;
  if (dx * dx + dy * dy > b.r * b.r) return false;

  const overlapX = b.vx > 0 ? b.x + b.r - rc.x : rc.x + rc.w - (b.x - b.r);
  const overlapY = b.vy > 0 ? b.y + b.r - rc.y : rc.y + rc.h - (b.y - b.r);

  if (overlapX < overlapY) {
    b.vx = -b.vx;
    b.x += b.vx > 0 ? overlapX : -overlapX;
  } else {
    b.vy = -b.vy;
    b.y += b.vy > 0 ? overlapY : -overlapY;
  }
  return true;
}

/** Rebond sur la raquette : l'angle dépend du point d'impact (max ±60°). */
export function paddleBounce(b: Ball, paddle: Rect, speed: number): boolean {
  if (b.vy <= 0) return false;
  if (b.y + b.r < paddle.y || b.y - b.r > paddle.y + paddle.h) return false;
  if (b.x < paddle.x - b.r || b.x > paddle.x + paddle.w + b.r) return false;

  const center = paddle.x + paddle.w / 2;
  const t = Math.max(-1, Math.min(1, (b.x - center) / (paddle.w / 2)));
  const angle = (t * Math.PI) / 3;
  b.vx = speed * Math.sin(angle);
  b.vy = -speed * Math.cos(angle);
  b.y = paddle.y - b.r;
  return true;
}

/** Rebond sur les murs gauche, droit et haut. Renvoie true si la balle est tombée en bas. */
export function bounceWalls(b: Ball, width: number, height: number): boolean {
  if (b.x < b.r) {
    b.x = b.r;
    b.vx = Math.abs(b.vx);
  } else if (b.x > width - b.r) {
    b.x = width - b.r;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y < b.r) {
    b.y = b.r;
    b.vy = Math.abs(b.vy);
  }
  return b.y - b.r > height;
}

/** Remet la vitesse à la norme voulue et évite les trajectoires presque horizontales. */
export function normalizeSpeed(b: Ball, speed: number): void {
  const m = Math.hypot(b.vx, b.vy) || 1;
  b.vx = (b.vx / m) * speed;
  b.vy = (b.vy / m) * speed;
  const minVy = speed * 0.3;
  if (Math.abs(b.vy) < minVy) {
    b.vy = b.vy < 0 ? -minVy : minVy;
    b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(speed * speed - minVy * minVy);
  }
}

/** Points d'une brique : 10 × combo, combo plafonné à ×5. */
export function brickPoints(combo: number): number {
  return 10 * Math.min(Math.max(combo, 1), 5);
}
