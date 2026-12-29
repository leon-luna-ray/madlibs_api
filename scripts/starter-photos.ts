import { existsSync, writeFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import starters from '../stories/starters.json' with { type: 'json' };
import { checkStory } from '../worker/checks.ts';
import type { Env } from '../worker/env.ts';
import { takePhoto } from '../worker/photo.ts';

// Makes any missing starter photo. Delete a photo and run this again to replace it.
const { env, dispose } = await getPlatformProxy<Env>({ persist: false });
const results = await Promise.allSettled(
  starters.map(async (starter) => {
    const file = `public/photos/${checkStory(starter, []).slug}.jpg`;
    if (existsSync(file)) return;
    writeFileSync(file, Buffer.from(await takePhoto(env.AI, starter.photo), 'base64'));
    console.log(`Saved ${file}`);
  }),
);
for (const result of results) if (result.status === 'rejected') console.error(String(result.reason));
await dispose();
