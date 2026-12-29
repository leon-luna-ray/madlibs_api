import { checkStory } from '../worker/checks.ts';
import type { Draft } from '../worker/checks.ts';

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

export function startersSql(drafts: (Draft & { caption: string })[]): string {
  const titles: string[] = [];
  const rows = drafts.map((draft, index) => {
    const { slug, title, headline, section, dateline, parts } = checkStory(draft, titles);
    titles.push(title);
    const published = new Date(Date.UTC(2026, 11, 1 + index)).toISOString();
    return `(${[slug, title, JSON.stringify(headline), section, dateline, JSON.stringify(parts), `/photos/${slug}.jpg`, draft.caption, 'starter', published].map(quote).join(', ')})`;
  });
  return `-- Generated from stories/starters.json by: pnpm starters\nINSERT INTO stories (slug, title, headline, section, dateline, parts, photo, caption, source, published_at) VALUES\n${rows.join(',\n')};\n`;
}
