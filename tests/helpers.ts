import { readFileSync, readdirSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import type { Env } from '../worker/env.ts';

export async function testDatabase() {
  const proxy = await getPlatformProxy<Env>({ persist: false, remoteBindings: false });
  const folder = 'migrations/';
  for (const file of readdirSync(folder).sort()) {
    const sql = readFileSync(folder + file, 'utf8').replace(/^--.*\n/gm, '');
    for (const statement of sql.split(/;\s*\n/).filter((part) => part.trim())) {
      await proxy.env.DB.prepare(statement).run();
    }
  }
  return { db: proxy.env.DB, photos: proxy.env.PHOTOS, dispose: proxy.dispose };
}
