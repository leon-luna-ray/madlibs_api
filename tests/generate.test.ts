import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import starters from '../stories/starters.json' with { type: 'json' };
import { checkStory } from '../worker/checks.ts';
import { isoWeek, publishWeekly } from '../worker/generate.ts';
import { withTimeout } from '../worker/ai.ts';
import type { AskAi } from '../worker/ai.ts';
import { latestStory } from '../worker/stories.ts';
import { testDatabase } from './helpers.ts';

const good = { ...starters.at(-1)!, headline: 'Bird becomes {2:job}' };
const takePhoto = async (_: string, slug: string) => `/api/v1/photos/${slug}.jpg`;
const pass = {
  family_friendly: true,
  original: true,
  names_real_people_or_brands: false,
  reads_like_news: true,
  grammar_works: true,
  reason: 'Fine',
};

describe('checkStory', () => {
  const change = (from: string, to: string) => ({ ...good, body: good.body.replace(from, to) });

  it('accepts a good story', () => {
    const story = checkStory(good, []);
    expect(story.slug).toBe('bird-becomes');
    expect(story.title).toBe('Bird becomes ____');
  });

  it.each([
    ['wrong shape', { headline: 'Hi' }, 'Wrong shape'],
    ['unknown section', { ...good, section: 'gossip' }, 'Unknown section'],
    ['empty dateline', { ...good, dateline: ' ' }, 'Dateline'],
    ['reserved headline', { ...good, headline: 'Random {2:job}' }, 'reserved'],
    ['headline without a blank', { ...good, headline: 'Bird gets work' }, 'needs one blank'],
    ['headline blank missing from the story', { ...good, headline: 'Bird eats {20:food}' }, 'not in the story'],
    ['too few blanks', { ...good, body: '"One {2:job}."' }, 'Has 1 blanks'],
    ['too short', { ...good, body: '{2:job} ' + [1, 3, 4, 5, 6, 7, 8].map((n) => `{${n}:noun}`).join(' ') }, 'words'],
    ['no quote', { ...good, body: good.body.replaceAll('"', '') }, 'Nobody is quoted'],
    ['blocked word', change('happy', 'drunk'), 'Blocked word: drunk'],
    ['"a" before a blank', change('one large bowl of {6', 'a {6'), 'comes right before'],
    ['joined after', change('{9:plural_noun}', '{9:plural_noun}s'), 'word after'],
    ['joined before', change('named {1:name}', 'named{1:name}'), 'word before'],
    ['too many repeats', { ...good, body: `${good.body} {1:name}, {1:name} and {1:name}.` }, 'Repeats blanks'],
    ['unknown type', change('{9:plural_noun}', '{9:planet}'), 'Unknown blank type'],
  ])('rejects %s', (_, draft, reason) => {
    expect(() => checkStory(draft as typeof good, [])).toThrow(reason);
  });

  it('rejects a headline that was used before', () => {
    expect(() => checkStory(good, ['Bird becomes ____'])).toThrow('already used');
  });
});

describe('withTimeout', () => {
  it('gives up on a request that never answers', async () => {
    await expect(withTimeout(new Promise(() => {}), 10)).rejects.toThrow('too long');
  });
});

describe('isoWeek', () => {
  it.each([
    ['2026-12-28', '2026-W53'],
    ['2027-01-03', '2026-W53'],
    ['2027-01-04', '2027-W01'],
    ['2024-12-30', '2025-W01'],
  ])('%s is in %s', (date, week) => expect(isoWeek(new Date(`${date}T14:00:00Z`))).toBe(week));
});

describe('publishWeekly', () => {
  let database: Awaited<ReturnType<typeof testDatabase>>;
  const monday = new Date('2027-01-04T14:00:00Z');
  const tuesday = new Date('2027-01-05T14:00:00Z');
  const answer = (draft: unknown, review: unknown = pass) =>
    vi.fn(async (prompt: string) => (prompt.startsWith('Write') ? draft : review)) as unknown as AskAi & ReturnType<typeof vi.fn>;
  const aiCount = async () =>
    (await database.db.prepare("SELECT COUNT(*) AS n FROM stories WHERE source = 'ai'").first<{ n: number }>())!.n;

  beforeAll(async () => {
    database = await testDatabase();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  beforeEach(() => database.db.prepare("DELETE FROM stories WHERE source = 'ai'").run());
  afterAll(() => database.dispose());

  it('saves one story a week and skips the retries', async () => {
    const ask = answer(good);
    expect(await publishWeekly(database.db, ask, takePhoto, monday)).toBe('saved');
    expect(await publishWeekly(database.db, ask, takePhoto, tuesday)).toBe('exists');
    expect(ask).toHaveBeenCalledTimes(2);
    expect(await aiCount()).toBe(1);
  });

  it('still publishes the story when the photo fails', async () => {
    const broken = vi.fn().mockRejectedValue(new Error('No camera'));
    expect(await publishWeekly(database.db, answer(good), broken, monday)).toBe('saved');
    expect((await latestStory(database.db))?.photo).toBeNull();
  });

  it('saves nothing after four rejected stories', async () => {
    const ask = answer(good, { ...pass, family_friendly: false, reason: 'Too scary' });
    expect(await publishWeekly(database.db, ask, takePhoto, monday)).toBe('failed');
    expect(ask).toHaveBeenCalledTimes(8);
    expect(ask.mock.calls[2]![0]).toContain('Too scary');
    expect(await aiCount()).toBe(0);
  });

  it('saves nothing when the AI is down', async () => {
    const ask = vi.fn().mockRejectedValue(new Error('AI unavailable'));
    expect(await publishWeekly(database.db, ask as unknown as AskAi, takePhoto, monday)).toBe('failed');
    expect(await aiCount()).toBe(0);
  });
});
