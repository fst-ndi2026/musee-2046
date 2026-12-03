import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createMemoryStore } from './store';

const valid = { pseudo: 'FST', score: 420, bricks: 20, durationMs: 45_000 };

describe('API Casse-site', () => {
  let app: ReturnType<typeof createApp>;
  beforeEach(() => {
    app = createApp(createMemoryStore());
  });

  it('répond au health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, storage: 'memory' });
  });

  it('envoie les en-têtes de sécurité', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('enregistre un score et le classe', async () => {
    await request(app).post('/api/scores').send(valid).expect(201);
    await request(app).post('/api/scores').send({ ...valid, pseudo: 'Mieux', score: 900 }).expect(201);
    const res = await request(app).get('/api/scores');
    expect(res.body.map((s: { pseudo: string }) => s.pseudo)).toEqual(['Mieux', 'FST']);
  });

  it('refuse un score incohérent', async () => {
    const res = await request(app).post('/api/scores').send({ ...valid, score: 99_999, bricks: 1 });
    expect(res.status).toBe(400);
    expect(res.body.details.score).toBeDefined();
  });

  it('refuse un pseudo avec du HTML', async () => {
    const res = await request(app).post('/api/scores').send({ ...valid, pseudo: '<script>' });
    expect(res.status).toBe(400);
  });

  it('refuse les champs inconnus', async () => {
    const res = await request(app).post('/api/scores').send({ ...valid, admin: true });
    expect(res.status).toBe(400);
  });

  it('limite le nombre d’écritures', async () => {
    for (let i = 0; i < 10; i++) await request(app).post('/api/scores').send(valid).expect(201);
    await request(app).post('/api/scores').send(valid).expect(429);
  });

  it('accepte le bonus maximal (tableau de bord + vies)', async () => {
    await request(app).post('/api/scores').send({ ...valid, score: 20 * 55 + 500 }).expect(201);
  });

  it('renvoie 404 JSON sur une route inconnue', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('introuvable');
  });
});
