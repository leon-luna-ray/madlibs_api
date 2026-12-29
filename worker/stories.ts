import { blankTypes, uniqueBlanks } from '../src/lib/story.ts';
import type { Part, Section, Story, StorySummary } from '../src/lib/story.ts';

type Row = {
  slug: string;
  title: string;
  headline: string;
  section: Section;
  dateline: string;
  parts: string;
  photo: string | null;
  caption: string | null;
  source: 'starter' | 'ai';
  published_at: string;
};

export type NewStory = {
  slug: string;
  title: string;
  headline: Part[];
  section: Section;
  dateline: string;
  parts: Part[];
  photo: string | null;
  caption: string;
  model: string;
};

const COLUMNS = 'slug, title, headline, section, dateline, parts, photo, caption, source, published_at';
const NEWEST = 'ORDER BY published_at DESC, id DESC';

function toStory(row: Row): Story {
  const parts = JSON.parse(row.parts) as Part[];
  const blanks = uniqueBlanks(parts).map((blank) => ({ ...blank, ...blankTypes[blank.type] }));
  return {
    slug: row.slug,
    title: row.title,
    section: row.section,
    source: row.source,
    blankCount: blanks.length,
    publishedAt: row.published_at,
    dateline: row.dateline,
    photo: row.photo ? { url: row.photo, caption: row.caption ?? '' } : null,
    headline: JSON.parse(row.headline) as Part[],
    parts,
    blanks,
  };
}

export async function listStories(db: D1Database, limit: number, offset: number) {
  const [rows, count] = await Promise.all([
    db.prepare(`SELECT ${COLUMNS} FROM stories ${NEWEST} LIMIT ? OFFSET ?`).bind(limit, offset).all<Row>(),
    db.prepare('SELECT COUNT(*) AS total FROM stories').first<{ total: number }>(),
  ]);
  const stories: StorySummary[] = rows.results.map((row) => {
    const { dateline, photo, headline, parts, blanks, ...summary } = toStory(row);
    return summary;
  });
  return { stories, total: count?.total ?? 0, limit, offset };
}

export async function latestStory(db: D1Database): Promise<Story | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM stories ${NEWEST} LIMIT 1`).first<Row>();
  return row && toStory(row);
}

export async function randomStory(db: D1Database, exclude: string): Promise<Story | null> {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM stories ORDER BY slug = ?, RANDOM() LIMIT 1`)
    .bind(exclude)
    .first<Row>();
  return row && toStory(row);
}

export async function findStory(db: D1Database, slug: string): Promise<Story | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM stories WHERE slug = ?`).bind(slug).first<Row>();
  return row && toStory(row);
}

export async function hasWeek(db: D1Database, week: string): Promise<boolean> {
  return (await db.prepare('SELECT 1 FROM stories WHERE week = ?').bind(week).first()) !== null;
}

export async function allTitles(db: D1Database): Promise<string[]> {
  const rows = await db.prepare(`SELECT title FROM stories ${NEWEST}`).all<{ title: string }>();
  return rows.results.map((row) => row.title);
}

/** Returns false when this week already has a story. */
export async function saveWeekly(db: D1Database, story: NewStory, week: string, now: Date) {
  const result = await db
    .prepare(
      `INSERT INTO stories (slug, title, headline, section, dateline, parts, photo, caption, source, week, model, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ai', ?, ?, ?) ON CONFLICT (week) DO NOTHING`,
    )
    .bind(
      story.slug,
      story.title,
      JSON.stringify(story.headline),
      story.section,
      story.dateline,
      JSON.stringify(story.parts),
      story.photo,
      story.caption,
      week,
      story.model,
      now.toISOString(),
    )
    .run();
  return result.meta.changes > 0;
}
