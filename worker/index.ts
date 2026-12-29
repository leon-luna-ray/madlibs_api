import { workersAi } from './ai.ts';
import type { Env } from './env.ts';
import { publishWeekly } from './generate.ts';
import { findPhoto, savePhoto, takePhoto } from './photo.ts';
import type { Story } from '../src/lib/story.ts';
import { findStory, latestStory, listStories, randomStory } from './stories.ts';

const statusCodes = {
  bad_request: 400,
  not_found: 404,
  method_not_allowed: 405,
  rate_limited: 429,
  unavailable: 500,
};
type ErrorCode = keyof typeof statusCodes;

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function json(body: unknown, cache = 'no-store', status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function fail(error: ErrorCode): Response {
  const response = json({ error }, 'no-store', statusCodes[error]);
  if (error === 'rate_limited') response.headers.set('Retry-After', '60');
  if (error === 'method_not_allowed') response.headers.set('Allow', 'GET, OPTIONS');
  return response;
}

function wholeNumber(value: string | null, fallback: number): number | null {
  if (value === null) return fallback;
  return /^\d{1,6}$/.test(value) ? Number(value) : null;
}

/** Photo paths become full addresses, so they work from other sites. */
function withPhotoUrl(story: Story, origin: string): Story {
  return story.photo ? { ...story, photo: { ...story.photo, url: origin + story.photo.url } } : story;
}

async function route(url: URL, env: Env): Promise<Response> {
  const db = env.DB;
  const path = url.pathname.replace(/\/$/, '');
  if (path === '/api/v1/stories') {
    const limit = wholeNumber(url.searchParams.get('limit'), DEFAULT_LIMIT);
    const offset = wholeNumber(url.searchParams.get('offset'), 0);
    if (limit === null || offset === null || limit < 1 || limit > MAX_LIMIT) return fail('bad_request');
    return json(await listStories(db, limit, offset), 'public, max-age=300');
  }

  const photo = /^\/api\/v1\/photos\/([a-z0-9-]{1,80})\.jpg$/.exec(path)?.[1];
  if (photo) return (await findPhoto(env.PHOTOS, photo)) ?? fail('not_found');

  const slug = /^\/api\/v1\/stories\/([a-z0-9-]{1,80})$/.exec(path)?.[1];
  if (!slug) return fail('not_found');

  if (slug === 'random') {
    const story = await randomStory(db, url.searchParams.get('exclude') ?? '');
    return story ? json(withPhotoUrl(story, url.origin)) : fail('not_found');
  }
  const story = slug === 'latest' ? await latestStory(db) : await findStory(db, slug);
  return story ? json(withPhotoUrl(story, url.origin), 'public, max-age=300') : fail('not_found');
}

async function api(request: Request, url: URL, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    });
  }
  if (request.method !== 'GET') return fail('method_not_allowed');

  const key = request.headers.get('CF-Connecting-IP') ?? 'local';
  const { success } = await env.RATE_LIMITER.limit({ key });
  if (!success) return fail('rate_limited');

  try {
    return await route(url, env);
  } catch (error) {
    console.error('Request failed:', error instanceof Error ? error.message : 'unknown');
    return fail('unavailable');
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    return url.pathname.startsWith('/api/') ? api(request, url, env) : env.ASSETS.fetch(request);
  },
  async scheduled(controller, env) {
    const photograph = async (scene: string, slug: string) =>
      savePhoto(env.PHOTOS, slug, await takePhoto(env.AI, scene));
    const result = await publishWeekly(env.DB, workersAi(env.AI), photograph, new Date(controller.scheduledTime));
    console.log(`Weekly story: ${result}`);
    if (result === 'failed') throw new Error('No weekly story was published');
  },
} satisfies ExportedHandler<Env>;
