import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Story } from '../src/lib/story.ts';
import type { Env } from '../worker/env.ts';
import worker from '../worker/index.ts';
import { savePhoto } from '../worker/photo.ts';
import { testDatabase } from './helpers.ts';

describe('API', () => {
  let database: Awaited<ReturnType<typeof testDatabase>>;
  const limit = vi.fn(async () => ({ success: true }));

  beforeAll(async () => {
    database = await testDatabase();
  });
  afterAll(() => database.dispose());

  const call = (path: string, init?: RequestInit) => {
    const env = { DB: database.db, PHOTOS: database.photos, RATE_LIMITER: { limit } } as unknown as Env;
    return worker.fetch(new Request(`https://example.com/api/v1${path}`, init) as never, env);
  };

  it('lists stories in pages, newest first', async () => {
    const response = await call('/stories?limit=5&offset=10');
    const body = (await response.json()) as { stories: Story[]; total: number };
    expect(body.total).toBe(12);
    expect(body.stories.map((story) => story.slug)).toEqual(['heavy-expected-by-noon', 'runaway-stops-traffic']);
    expect(body.stories[0]).not.toHaveProperty('parts');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('returns the latest story with help for each blank', async () => {
    const story = (await (await call('/stories/latest')).json()) as Story;
    expect(story.slug).toBe('penguin-hired-as');
    expect(story.blanks[0]).toMatchObject({ id: 1, type: 'name', ask: 'a name' });
    expect(story.blankCount).toBe(story.blanks.length);
  });

  it('gives photos a full address and serves the ones in R2', async () => {
    const story = (await (await call('/stories/penguin-hired-as')).json()) as Story;
    expect(story.photo?.url).toBe('https://example.com/photos/penguin-hired-as.jpg');
    expect(await savePhoto(database.photos, 'test-photo', btoa('jpeg'))).toBe('/api/v1/photos/test-photo.jpg');
    const response = await call('/photos/test-photo.jpg');
    expect(response.headers.get('Content-Type')).toBe('image/jpeg');
    expect(await response.text()).toBe('jpeg');
    expect((await call('/photos/missing.jpg')).status).toBe(404);
  });

  it('never returns the excluded story at random', async () => {
    for (let index = 0; index < 20; index++) {
      const story = (await (await call('/stories/random?exclude=penguin-hired-as')).json()) as Story;
      expect(story.slug).not.toBe('penguin-hired-as');
    }
  });

  it('finds one story by its slug', async () => {
    expect((await call('/stories/penguin-hired-as')).status).toBe(200);
  });

  it.each(['/stories/nope', '/other', '/stories/a/b'])('returns 404 for %s', async (path) => {
    const response = await call(path);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'not_found' });
  });

  it.each(['limit=0', 'limit=51', 'limit=x', 'offset=-1'])('returns 400 for %s', async (query) => {
    expect((await call(`/stories?${query}`)).status).toBe(400);
  });

  it.each(['POST', 'PUT', 'DELETE'])('rejects %s', async (method) => {
    expect((await call('/stories', { method })).status).toBe(405);
  });

  it('answers cross-origin preflight requests', async () => {
    const response = await call('/stories', { method: 'OPTIONS' });
    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, OPTIONS');
  });

  it('returns 429 over the rate limit', async () => {
    limit.mockResolvedValueOnce({ success: false });
    const response = await call('/stories/latest');
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
  });
});
