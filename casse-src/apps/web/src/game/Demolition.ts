// Moteur de démolition : la balle parcourt l'écran entier et les briques sont
// les vrais éléments du site (tout élément marqué data-brick).
//
// Attributs reconnus sur une brique :
//   data-hp="3"        nombre de coups (sinon h1 = 3, h2 = 2, le reste = 1)
//   data-effect="…"    ce qui casse vraiment (voir effects.ts)
//   data-power="…"     bonus libéré : wide | slow | multi
//   data-bonus="100"   points en plus
//   data-final         brique de la page 404 de fin
import { applyEffect, revertAllEffects, revertEffect } from './effects';
import { bounceWalls, brickPoints, collideBallRect, normalizeSpeed, paddleBounce, type Ball, type Rect } from './engine';
import type { Key, Vars } from '../i18n/dict';
import { sfx } from './sound';

export type Phase = 'off' | 'ready' | 'playing' | 'paused' | 'won' | 'lost';
export type Power = 'wide' | 'slow' | 'multi';

export type Hud = {
  phase: Phase;
  score: number;
  lives: number;
  combo: number;
  left: number;
  broken: number;
  power: Power | null;
  elapsedMs: number;
  voidMode: boolean;
  message: { key: Key; vars?: Vars } | null;
  messageId: number;
  canRepair: boolean;
};

type Piece = {
  el: HTMLElement;
  left: number;
  top: number;
  w: number;
  h: number;
  scrollY: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
};

type Floater = { text: string; x: number; y: number; age: number };

export const REPAIR_COST = 50;
export const CATCH_POINTS = 5;
const BALL_R = 8;
const PADDLE_W = 130;
const PADDLE_WIDE = 210;
const PADDLE_H = 14;
const BASE_SPEED = 430;
const MAX_SPEED = 720;
const LIVES = 3;
const GRAVITY = 1500;
const MAX_PIECES = 40;
const ALIVE = '[data-brick]:not(.brick-broken)';

const defaultHp = (el: HTMLElement) => (el.tagName === 'H1' ? 3 : el.tagName === 'H2' ? 2 : 1);

export class Demolition {
  private ctx: CanvasRenderingContext2D;
  private W = 0;
  private H = 0;
  private balls: Ball[] = [];
  private paddle: Rect = { x: 0, y: 0, w: PADDLE_W, h: PADDLE_H };
  private keys = { left: false, right: false };
  private raf = 0;
  private last = 0;
  private speed = BASE_SPEED;
  private wideUntil = 0;
  private slowUntil = 0;
  private pieces: Piece[] = [];
  private floaters: Floater[] = [];
  private stack: HTMLElement[] = [];
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private hud: Hud = {
    phase: 'off',
    score: 0,
    lives: LIVES,
    combo: 0,
    left: 0,
    broken: 0,
    power: null,
    elapsedMs: 0,
    voidMode: false,
    message: null,
    messageId: 0,
    canRepair: false,
  };

  constructor(
    private canvas: HTMLCanvasElement,
    private onHud: (hud: Hud) => void,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    this.fitCanvas();
  }

  get phase(): Phase {
    return this.hud.phase;
  }

  // ---------- Commandes ----------

  /** Répare tout le site et prépare une nouvelle partie. */
  start(): void {
    this.repairAll();
    Object.assign(this.hud, {
      phase: 'ready',
      score: 0,
      lives: LIVES,
      combo: 0,
      broken: 0,
      power: null,
      elapsedMs: 0,
      voidMode: false,
    });
    this.speed = BASE_SPEED;
    this.resetPowers();
    this.fitCanvas();
    this.paddle.x = (this.W - this.paddle.w) / 2;
    this.balls = [this.newBall()];
    this.hud.left = this.countSiteBricks();
    this.say('msg.armed');
    this.loop();
  }

  launch(): void {
    if (this.hud.phase !== 'ready') return;
    const a = ((Math.random() * 50 - 25) * Math.PI) / 180;
    for (const b of this.balls) {
      b.vx = this.speed * Math.sin(a);
      b.vy = -this.speed * Math.cos(a);
    }
    this.hud.phase = 'playing';
    this.emit();
    this.loop();
  }

  /** Espace : lance, met en pause ou reprend. */
  primary(): void {
    if (this.hud.phase === 'ready') this.launch();
    else if (this.hud.phase === 'playing' || this.hud.phase === 'paused') this.togglePause();
  }

  togglePause(): void {
    if (this.hud.phase === 'playing') this.hud.phase = 'paused';
    else if (this.hud.phase === 'paused') this.hud.phase = 'playing';
    else return;
    this.emit();
    this.loop();
  }

  /** Quitte le mode démolition ; le site reste dans l'état où on l'a laissé. */
  quit(): void {
    this.hud.phase = 'off';
    this.balls = [];
    this.emit();
    this.loop();
  }

  /** Ctrl+Z : répare le dernier élément cassé, contre des points. */
  undo(): void {
    const active = this.hud.phase === 'playing' || this.hud.phase === 'paused' || this.hud.phase === 'ready';
    const el = this.stack[this.stack.length - 1];
    if (!active || !el) return;
    if (this.hud.score < REPAIR_COST) {
      this.say('msg.undoCost', { c: REPAIR_COST });
      return;
    }
    this.stack.pop();
    this.hud.score -= REPAIR_COST;
    this.restore(el);
    const effect = el.dataset.effect;
    revertEffect(effect, this.stack.some((s) => s.dataset.effect === effect));
    if (this.hud.voidMode) this.hud.voidMode = false;
    this.hud.left = this.countSiteBricks();
    sfx.repair();
    this.say('msg.undone', { c: REPAIR_COST });
  }

  /** Remet tout le site en état. */
  repairAll(): void {
    document.querySelectorAll<HTMLElement>('[data-brick]').forEach((el) => this.restore(el));
    revertAllEffects();
    this.stack = [];
    this.pieces = [];
    this.floaters = [];
    this.hud.voidMode = false;
    this.hud.left = this.countSiteBricks();
    this.emit();
  }

  setKey(key: 'left' | 'right', down: boolean): void {
    this.keys[key] = down;
    if (down) this.loop();
  }

  pointerTo(clientX: number): void {
    if (this.hud.phase !== 'ready' && this.hud.phase !== 'playing') return;
    this.movePaddle(clientX - this.paddle.w / 2);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  // ---------- Boucle ----------

  /** La boucle ne tourne que s'il y a quelque chose à animer (éco-conception). */
  private loop(): void {
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (t: number): void => {
    const dt = Math.min(0.033, (t - this.last) / 1000);
    this.last = t;
    if (window.innerWidth !== this.W || window.innerHeight !== this.H) this.fitCanvas();

    const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (dir && (this.hud.phase === 'ready' || this.hud.phase === 'playing')) {
      this.movePaddle(this.paddle.x + dir * 620 * dt);
    }
    if (this.hud.phase === 'playing') this.update(dt);
    if (this.hud.phase !== 'paused') this.updatePieces(dt);
    this.draw();

    const busy =
      this.hud.phase === 'ready' || this.hud.phase === 'playing' || this.pieces.length > 0 || this.floaters.length > 0;
    this.raf = busy && this.hud.phase !== 'paused' ? requestAnimationFrame(this.frame) : 0;
  };

  private update(dt: number): void {
    this.hud.elapsedMs += dt * 1000;
    const now = this.hud.elapsedMs;
    let changed = false;

    if (this.wideUntil && now > this.wideUntil) {
      this.wideUntil = 0;
      this.movePaddle(this.paddle.x + (PADDLE_WIDE - PADDLE_W) / 2, PADDLE_W);
      this.hud.power = this.slowUntil > now ? 'slow' : null;
      changed = true;
    }
    if (this.slowUntil && now > this.slowUntil) {
      this.slowUntil = 0;
      this.hud.power = this.wideUntil ? 'wide' : null;
      changed = true;
    }

    // 1. Lecture : position des briques visibles (une seule lecture du DOM par image).
    const bricks: { el: HTMLElement; rect: Rect }[] = [];
    let siteLeft = 0;
    for (const el of document.querySelectorAll<HTMLElement>(ALIVE)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (!el.hasAttribute('data-final')) siteLeft++;
      if (r.bottom < 0 || r.top > this.H || r.right < 0 || r.left > this.W) continue;
      bricks.push({ el, rect: { x: r.left, y: r.top, w: r.width, h: r.height } });
    }
    if (siteLeft !== this.hud.left) {
      this.hud.left = siteLeft;
      changed = true;
    }

    // 2. Physique (sous-pas pour ne pas traverser les briques fines).
    const speed = this.currentSpeed();
    const hits = new Set<HTMLElement>();
    let wall = false;
    for (const b of this.balls) {
      const steps = Math.max(1, Math.ceil((speed * dt) / (b.r * 0.8)));
      const sub = dt / steps;
      for (let i = 0; i < steps; i++) {
        b.x += b.vx * sub;
        b.y += b.vy * sub;
        const vx = b.vx;
        const vy = b.vy;
        bounceWalls(b, this.W, this.H);
        if (vx !== b.vx || vy !== b.vy) wall = true;
        if (paddleBounce(b, this.paddle, speed)) {
          // Légère déviation aléatoire : évite la balle bloquée en aller-retour vertical.
          const j = (Math.random() - 0.5) * 0.16;
          [b.vx, b.vy] = [b.vx * Math.cos(j) - b.vy * Math.sin(j), b.vx * Math.sin(j) + b.vy * Math.cos(j)];
          sfx.paddle();
          if (this.hud.combo) changed = true;
          this.hud.combo = 0;
        }
        for (const br of bricks) {
          if (!hits.has(br.el) && collideBallRect(b, br.rect)) {
            hits.add(br.el);
            break;
          }
        }
        normalizeSpeed(b, speed);
      }
    }

    if (wall) sfx.wall();

    // 3. Écriture : on casse après avoir tout lu.
    for (const el of hits) this.hit(el);
    if (hits.size) changed = true;
    if (this.hud.phase !== 'playing') return;

    const before = this.balls.length;
    this.balls = this.balls.filter((b) => b.y - b.r <= this.H);
    if (this.balls.length === 0) return this.loseLife();
    if (this.balls.length !== before) changed = true;

    if (this.hud.left === 0 && !this.hud.voidMode) {
      this.hud.voidMode = true;
      this.say('msg.void');
    }
    if (changed) this.emit();
  }

  private hit(el: HTMLElement): void {
    const hp = Number(el.dataset.hpLeft ?? el.dataset.hp ?? defaultHp(el)) - 1;
    el.dataset.hpLeft = String(hp);
    if (hp > 0) {
      el.classList.add('brick-cracked');
      el.dataset.cracks = String(Number(el.dataset.cracks ?? 0) + 1);
      sfx.crack(hp);
      return;
    }
    this.breakEl(el);
  }

  private breakEl(el: HTMLElement): void {
    const r = el.getBoundingClientRect();
    if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    // Si le site s'effondre, on fige la position animée pour que la chute parte du bon endroit.
    const cs = getComputedStyle(el);
    if (cs.translate !== 'none') el.style.translate = cs.translate;
    if (cs.rotate !== 'none') el.style.rotate = cs.rotate;
    el.classList.add('brick-broken');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    if (this.reduced) {
      el.style.visibility = 'hidden';
    } else {
      if (this.pieces.length >= MAX_PIECES) this.dropPiece(this.pieces[0]);
      this.pieces.push({
        el,
        left: r.left,
        top: r.top,
        w: r.width,
        h: r.height,
        scrollY: window.scrollY,
        dx: 0,
        dy: 0,
        vx: Math.random() * 240 - 120,
        vy: -180 - Math.random() * 120,
        rot: 0,
        vr: Math.random() * 360 - 180,
      });
    }

    const isFinal = el.hasAttribute('data-final');
    if (!isFinal) this.stack.push(el);
    this.hud.combo += 1;
    this.hud.broken += 1;
    this.hud.score += brickPoints(this.hud.combo) + Number(el.dataset.bonus ?? 0);
    this.speed = Math.min(MAX_SPEED, this.speed + 5);
    this.hud.canRepair = this.stack.length > 0;
    sfx.smash();

    const power = el.dataset.power as Power | undefined;
    if (power) this.applyPower(power);
    const msg = applyEffect(el.dataset.effect);
    if (msg) this.say(msg);

    if (isFinal && !document.querySelector('[data-final]:not(.brick-broken)')) this.win();
  }

  private applyPower(p: Power): void {
    const now = this.hud.elapsedMs;
    if (p === 'wide') {
      if (!this.wideUntil) this.movePaddle(this.paddle.x - (PADDLE_WIDE - PADDLE_W) / 2, PADDLE_WIDE);
      this.wideUntil = now + 10_000;
      this.say('msg.wide');
    } else if (p === 'slow') {
      this.slowUntil = now + 8_000;
      this.say('msg.slow');
    } else if (this.balls.length < 6) {
      const src = this.balls[0];
      const s = this.currentSpeed();
      for (const a of [-0.6, 0.6]) this.balls.push({ x: src.x, y: src.y, vx: s * Math.sin(a), vy: -s * Math.cos(a), r: BALL_R });
      this.say('msg.multi');
    }
    this.hud.power = p;
  }

  private loseLife(): void {
    this.hud.lives -= 1;
    this.hud.combo = 0;
    this.resetPowers();
    sfx.lose();
    if (this.hud.lives <= 0) {
      this.hud.phase = 'lost';
      this.balls = [];
      this.say('msg.lost', { b: this.hud.broken, s: this.hud.score });
    } else {
      this.hud.phase = 'ready';
      this.balls = [this.newBall()];
      this.say('msg.life', { n: this.hud.lives });
    }
    this.emit();
  }

  private win(): void {
    this.hud.score += this.hud.lives * 100;
    this.hud.phase = 'won';
    this.balls = [];
    this.repairAll();
    sfx.win();
    this.say('msg.win', { s: this.hud.score });
  }

  // ---------- Débris ----------

  private updatePieces(dt: number): void {
    if (!this.pieces.length && !this.floaters.length) return;
    const sy = window.scrollY;
    const playing = this.hud.phase === 'playing';
    for (const p of [...this.pieces]) {
      p.vy += GRAVITY * dt;
      p.dx += p.vx * dt;
      p.dy += p.vy * dt;
      p.rot += p.vr * dt;
      const top = p.top + p.dy - (sy - p.scrollY);
      const left = p.left + p.dx;
      const pad = this.paddle;
      // Rattraper un débris avec la raquette rapporte des points.
      if (playing && p.vy > 0 && top + p.h >= pad.y && top <= pad.y + pad.h && left + p.w >= pad.x && left <= pad.x + pad.w) {
        this.hud.score += CATCH_POINTS;
        this.floaters.push({ text: `+${CATCH_POINTS}`, x: left + p.w / 2, y: pad.y - 10, age: 0 });
        sfx.catch();
        this.dropPiece(p);
        this.emit();
        continue;
      }
      if (top > this.H + 60) {
        this.dropPiece(p);
        continue;
      }
      p.el.style.transform = `translate(${p.dx}px, ${p.dy}px) rotate(${p.rot}deg)`;
    }
    for (const f of this.floaters) {
      f.age += dt;
      f.y -= 40 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.age < 0.8);
  }

  private dropPiece(p: Piece): void {
    p.el.style.visibility = 'hidden';
    this.pieces = this.pieces.filter((x) => x !== p);
  }

  // ---------- Outils ----------

  private restore(el: HTMLElement): void {
    el.classList.remove('brick-broken', 'brick-cracked');
    el.removeAttribute('aria-hidden');
    el.inert = false;
    el.style.removeProperty('transform');
    el.style.removeProperty('translate');
    el.style.removeProperty('rotate');
    el.style.removeProperty('visibility');
    delete el.dataset.hpLeft;
    delete el.dataset.cracks;
    this.pieces = this.pieces.filter((p) => p.el !== el);
    this.hud.canRepair = this.stack.length > 0;
  }

  private countSiteBricks(): number {
    let n = 0;
    for (const el of document.querySelectorAll<HTMLElement>(ALIVE)) {
      if (el.hasAttribute('data-final')) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) n++;
    }
    return n;
  }

  private newBall(): Ball {
    return { x: this.paddle.x + this.paddle.w / 2, y: this.paddle.y - BALL_R, vx: 0, vy: 0, r: BALL_R };
  }

  private movePaddle(x: number, width = this.paddle.w): void {
    this.paddle.w = width;
    this.paddle.x = Math.min(Math.max(x, 0), Math.max(0, this.W - width));
    if (this.hud.phase === 'ready') for (const b of this.balls) b.x = this.paddle.x + width / 2;
  }

  private currentSpeed(): number {
    return this.speed * (this.slowUntil > this.hud.elapsedMs ? 0.6 : 1);
  }

  private resetPowers(): void {
    this.wideUntil = 0;
    this.slowUntil = 0;
    this.hud.power = null;
    this.paddle.w = PADDLE_W;
  }

  private fitCanvas(): void {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.paddle.y = this.H - 40;
    this.movePaddle(this.paddle.x);
  }

  private say(key: Key, vars?: Vars): void {
    this.hud.message = { key, vars };
    this.hud.messageId += 1;
    this.emit();
  }

  private emit(): void {
    this.hud.canRepair = this.stack.length > 0;
    this.onHud({ ...this.hud, elapsedMs: Math.round(this.hud.elapsedMs) });
  }

  private draw(): void {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.W, this.H);
    const active = this.hud.phase === 'ready' || this.hud.phase === 'playing' || this.hud.phase === 'paused';
    if (active) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.roundRect(this.paddle.x, this.paddle.y, this.paddle.w, this.paddle.h, 7);
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      for (const b of this.balls) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fill();
      }
    }
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      ctx.globalAlpha = 1 - f.age / 0.8;
      ctx.fillStyle = '#16a34a';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
