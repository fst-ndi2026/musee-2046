/* Casse-musée — physique pure du casse-briques (aucun accès au DOM). */

/** Si la balle touche le rectangle, la fait rebondir sur l'axe de plus faible pénétration. */
export function collideBallRect(b, rc) {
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

/** Rebond sur la raquette : l'angle dépend du point d'impact (max ±60°), avec une légère déviation. */
export function paddleBounce(b, p, speed) {
  if (b.vy <= 0) return false;
  if (b.y + b.r < p.y || b.y - b.r > p.y + p.h) return false;
  if (b.x < p.x - b.r || b.x > p.x + p.w + b.r) return false;
  const t = Math.max(-1, Math.min(1, (b.x - (p.x + p.w / 2)) / (p.w / 2)));
  const a = (t * Math.PI) / 3 + (Math.random() - 0.5) * 0.16;
  b.vx = speed * Math.sin(a);
  b.vy = -speed * Math.cos(a);
  b.y = p.y - b.r;
  return true;
}

/** Murs gauche, droit et haut. Renvoie true si la balle a touché un mur. */
export function bounceWalls(b, w) {
  let hit = false;
  if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); hit = true; }
  else if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx); hit = true; }
  if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); hit = true; }
  return hit;
}

/** Garde la vitesse voulue et évite les trajectoires presque horizontales. */
export function normalizeSpeed(b, speed) {
  const m = Math.hypot(b.vx, b.vy) || 1;
  b.vx = (b.vx / m) * speed;
  b.vy = (b.vy / m) * speed;
  const minVy = speed * 0.3;
  if (Math.abs(b.vy) < minVy) {
    b.vy = b.vy < 0 ? -minVy : minVy;
    b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(speed * speed - minVy * minVy);
  }
}

/** Points d'une casse : 10 × combo, combo plafonné à ×5. */
export const points = (combo) => 10 * Math.min(Math.max(combo, 1), 5);
