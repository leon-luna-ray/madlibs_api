import { parseBody, sections, slugify, uniqueBlanks } from '../src/lib/story.ts';
import type { BlankType, Part, Section } from '../src/lib/story.ts';

const MIN_BLANKS = 8;
const MAX_BLANKS = 14;
const MAX_REPEATS = 3;
const MIN_WORDS = 70;
const MAX_WORDS = 190;

const blockedWords =
  /\b(kill(s|ed|er|ing)?|murder\w*|suicid\w*|blood(y)?|guns?|rifles?|bombs?|drugs?|cocaine|heroin|drunk|beer|wine|vodka|whiskey|sex\w*|naked|nude|porn\w*|damn|hell|crap|shit\w*|fuck\w*|bitch\w*|bastard|ass|racis\w*|nazi\w*|terroris\w*|rape\w*|slut\w*|whore\w*|mad ?libs?)\b/i;

export type Draft = { headline: string; section: string; dateline: string; body: string };
export type CheckedStory = {
  slug: string;
  title: string;
  headline: Part[];
  section: Section;
  dateline: string;
  parts: Part[];
};

/** Words that never follow "a" or "an". The game picks between the two for every other type. */
const withoutArticle = new Set<BlankType>([
  'plural_noun', 'food', 'liquid', 'name', 'number', 'exclamation', 'verb', 'verb_past', 'verb_ing',
]);

const plain = (parts: Part[], blank: string) =>
  parts.map((part) => (typeof part === 'string' ? part : blank)).join('');

function checkSpacing(parts: Part[]) {
  parts.forEach((part, index) => {
    const before = parts[index - 1];
    const after = parts[index + 1];
    if (typeof part === 'string') return;
    if (withoutArticle.has(part.type) && typeof before === 'string' && /(^|[^\p{L}])an?\s+$/iu.test(before)) {
      throw new Error(`"a" or "an" comes right before a ${part.type} blank`);
    }
    if (typeof before === 'object' || (typeof before === 'string' && /[\p{L}\p{N}]$/u.test(before))) {
      throw new Error('A blank is joined to the word before it');
    }
    if (typeof after === 'string' && /^[\p{L}\p{N}]/u.test(after)) {
      throw new Error('A blank is joined to the word after it');
    }
  });
}

/** Throws with the reason when a story can't be published. */
export function checkStory(draft: Draft, existingTitles: string[]): CheckedStory {
  const { headline: rawHeadline, section, dateline: rawDateline, body } = draft ?? {};
  if ([rawHeadline, section, rawDateline, body].some((value) => typeof value !== 'string')) {
    throw new Error('Wrong shape');
  }
  if (!sections.includes(section as Section)) throw new Error('Unknown section');

  const dateline = rawDateline.trim();
  if (!dateline || dateline.length > 40 || /[{}]/.test(dateline)) throw new Error('Dateline is not usable');

  const headline = parseBody(rawHeadline.trim().replace(/\.$/, ''));
  const parts = parseBody(body.trim().replace(/\n\s*\n/g, '\n\n'));
  const blanks = uniqueBlanks(parts);

  const headlineBlanks = uniqueBlanks(headline);
  if (headlineBlanks.length < 1 || headlineBlanks.length > 2) throw new Error('The headline needs one blank');
  for (const { id, type } of headlineBlanks) {
    if (!blanks.some((blank) => blank.id === id && blank.type === type)) {
      throw new Error('The headline blank is not in the story');
    }
  }

  const title = plain(headline, '____');
  const slug = slugify(title.replaceAll('____', ' '));
  if (!slug || title.length > 65) throw new Error('Headline is empty or too long');
  if (slug === 'latest' || slug === 'random') throw new Error('Headline is reserved');
  if (existingTitles.some((existing) => slugify(existing.replaceAll('____', ' ')) === slug)) {
    throw new Error('Headline already used');
  }

  const count = blanks.length;
  if (count < MIN_BLANKS || count > MAX_BLANKS) throw new Error(`Has ${count} blanks`);
  const repeats = parts.filter((part) => typeof part !== 'string').length - count;
  if (repeats > MAX_REPEATS) throw new Error(`Repeats blanks ${repeats} times, the limit is ${MAX_REPEATS}`);

  const text = plain(parts, 'word');
  const words = text.split(/\s+/).length;
  if (words < MIN_WORDS || words > MAX_WORDS) throw new Error(`Has ${words} words`);
  if (!/["“]/.test(text)) throw new Error('Nobody is quoted, so it does not read like news');

  const blocked = blockedWords.exec(`${title} ${dateline} ${text}`);
  if (blocked) throw new Error(`Blocked word: ${blocked[0]}`);

  checkSpacing(headline);
  checkSpacing(parts);
  return { slug, title, headline, section: section as Section, dateline, parts };
}

/** Checks the photo description and caption, which readers see or the image model draws. */
export function checkLine(value: unknown, maxLength: number, name: string): string {
  const line = typeof value === 'string' ? value.trim() : '';
  if (!line || line.length > maxLength || /[{}]/.test(line)) throw new Error(`${name} is not usable`);
  const blocked = blockedWords.exec(line);
  if (blocked) throw new Error(`Blocked word: ${blocked[0]}`);
  return line;
}
