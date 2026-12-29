import { withTimeout } from './ai.ts';

const PHOTO_MODEL = '@cf/black-forest-labs/flux-1-schnell';

/** Returns a JPEG in base64. */
export async function takePhoto(ai: Ai, scene: string): Promise<string> {
  const request = ai.run(PHOTO_MODEL, {
    prompt: `Black and white 1950s newspaper press photograph, flash lighting, film grain, candid and completely serious: ${scene}. No text, no lettering, no logos.`,
    steps: 6,
  });
  const { image } = await withTimeout(request, 60_000);
  if (!image) throw new Error('The AI returned no photo');
  return image;
}

/** Saves the photo in R2 and returns the path it is served at. */
export async function savePhoto(bucket: R2Bucket, slug: string, base64: string): Promise<string> {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  await bucket.put(`${slug}.jpg`, bytes, { httpMetadata: { contentType: 'image/jpeg' } });
  return `/api/v1/photos/${slug}.jpg`;
}

export async function findPhoto(bucket: R2Bucket, slug: string): Promise<Response | null> {
  const photo = await bucket.get(`${slug}.jpg`);
  if (!photo) return null;
  return new Response(photo.body, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=604800',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      ETag: photo.httpEtag,
    },
  });
}
