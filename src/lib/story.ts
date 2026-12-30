export const blankTypes = {
  adjective: { ask: 'an adjective', label: 'Adjective', help: 'A word that describes something', example: 'soggy' },
  adverb: { ask: 'an adverb', label: 'Adverb', help: 'How something is done, often ending in -ly', example: 'grumpily' },
  animal: { ask: 'an animal', label: 'Animal', help: 'Any creature', example: 'walrus' },
  body_part: { ask: 'a body part', label: 'Body part', help: 'One part of a body', example: 'elbow' },
  clothing: { ask: 'something to wear', label: 'Clothing', help: 'Something you wear', example: 'raincoat' },
  exclamation: { ask: 'something to shout', label: 'Exclamation', help: 'Something you shout', example: 'yikes' },
  food: { ask: 'a food', label: 'Food', help: 'Something to eat', example: 'lasagna' },
  job: { ask: 'a job', label: 'Job', help: 'What someone does for work', example: 'plumber' },
  liquid: { ask: 'a liquid', label: 'Liquid', help: 'Anything that pours', example: 'gravy' },
  name: { ask: 'a name', label: 'Name', help: 'A first name', example: 'Gertrude' },
  noun: { ask: 'a noun', label: 'Noun', help: 'One thing', example: 'toaster' },
  number: { ask: 'a number', label: 'Number', help: 'Two or more', example: '47' },
  place: { ask: 'a place', label: 'Place', help: 'Somewhere you can go', example: 'car wash' },
  plural_noun: { ask: 'a plural noun', label: 'Plural noun', help: 'More than one thing', example: 'pickles' },
  verb: { ask: 'a verb', label: 'Verb', help: 'An action', example: 'wiggle' },
  verb_ing: { ask: 'a verb ending in -ing', label: 'Verb ending in -ing', help: 'An action happening now', example: 'yodeling' },
  verb_past: { ask: 'a past tense verb', label: 'Past tense verb', help: 'An action that already happened', example: 'tripped' },
} as const;

export type BlankType = keyof typeof blankTypes;
export type Blank = { id: number; type: BlankType };
export type Part = string | Blank;
export type Answers = Record<number, string>;

export const sections = ['local', 'animals', 'weather', 'sports', 'food', 'science', 'travel', 'business'] as const;
export type Section = (typeof sections)[number];

export type StorySummary = {
  slug: string;
  /** The headline with its blank shown as ____ */
  title: string;
  section: Section;
  source: 'starter' | 'ai';
  blankCount: number;
  publishedAt: string;
};
export type Story = StorySummary & {
  dateline: string;
  photo: { url: string; caption: string } | null;
  headline: Part[];
  parts: Part[];
  blanks: (Blank & { label: string; ask: string; help: string; example: string })[];
};

export function isBlankType(value: string): value is BlankType {
  return Object.hasOwn(blankTypes, value);
}

/** Turns "The {1:adjective} dragon" into parts. Throws when a blank is malformed. */
export function parseBody(body: string): Part[] {
  const types = new Map<number, BlankType>();
  return body
    .split(/(\{[^{}]*\})/)
    .filter(Boolean)
    .map((piece) => {
      const match = /^\{(\d+):([a-z_]+)\}$/.exec(piece);
      if (!match) {
        if (/[{}]/.test(piece)) throw new Error(`Malformed blank: ${piece}`);
        return piece;
      }
      const id = Number(match[1]);
      const type = match[2]!;
      if (!isBlankType(type)) throw new Error(`Unknown blank type: ${type}`);
      if ((types.get(id) ?? type) !== type) throw new Error(`Blank ${id} has two types`);
      types.set(id, type);
      return { id, type };
    });
}

/** The words to ask for, in order. A blank that repeats is asked for once. */
export function uniqueBlanks(parts: Part[]): Blank[] {
  const blanks = new Map<number, Blank>();
  for (const part of parts) {
    if (typeof part !== 'string' && !blanks.has(part.id)) blanks.set(part.id, part);
  }
  return [...blanks.values()];
}

export type Segment = { text: string; blankId?: number };

/** Splits the filled story where the text has an empty line. */
export function paragraphs(segments: Segment[]): Segment[][] {
  const result: Segment[][] = [[]];
  for (const segment of segments) {
    segment.text.split('\n\n').forEach((text, index) => {
      if (index > 0) result.push([]);
      if (text) result.at(-1)!.push({ ...segment, text });
    });
  }
  return result;
}

/** "a" or "an" by sound, for the words people are likely to type. */
export function articleFor(word: string): 'a' | 'an' {
  if (/^(8|11(?!\d)|18(?!\d))/.test(word)) return 'an';
  if (/^(hour|honest|honou?r|heir)/i.test(word)) return 'an';
  if (/^(uni(?!n|m)|use|usu|ute|eu|ewe|one\b|once|ufo)/i.test(word)) return 'a';
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export function fillStory(parts: Part[], answers: Answers): Segment[] {
  const answerTo = (blank: Blank) => (answers[blank.id] ?? '').trim() || '____';
  let before = '';
  return parts.map((part, index) => {
    if (typeof part === 'string') {
      const next = parts[index + 1];
      const text =
        typeof next === 'object'
          ? part.replace(/(^|[^\p{L}])(a)n?(\s+["“'‘]?)$/iu, (_, start: string, a: string, end: string) =>
              `${start}${a}${articleFor(answerTo(next)).slice(1)}${end}`,
            )
          : part;
      before += text;
      return { text };
    }
    const next = parts[index + 1];
    const typed = answerTo(part);
    const answer = typeof next === 'string' && /^[.!?]/.test(next) ? typed.replace(/[.!?]+$/, '') || typed : typed;
    const startsSentence = /(^|[.!?]["”']?\s+|\n)["“']?$/.test(before);
    const text = startsSentence ? answer.charAt(0).toUpperCase() + answer.slice(1) : answer;
    before += text;
    return { text, blankId: part.id };
  });
}

export function storyText(parts: Part[], answers: Answers): string {
  return fillStory(parts, answers)
    .map((segment) => segment.text)
    .join('');
}

export function slugify(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
