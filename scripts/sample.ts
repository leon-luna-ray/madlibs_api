import { getPlatformProxy } from 'wrangler';
import { blankTypes, storyText, uniqueBlanks } from '../src/lib/story.ts';
import starters from '../stories/starters.json' with { type: 'json' };
import { MODEL, workersAi } from '../worker/ai.ts';
import type { Env } from '../worker/env.ts';
import { beatFor, createStory } from '../worker/generate.ts';

// Prints stories the weekly job could write, without saving them: pnpm sample 5 [model]
const count = Number(process.argv[2] ?? 1);
const model = process.argv[3] ?? MODEL;
const { env, dispose } = await getPlatformProxy<Env>({ persist: false });
const ask = workersAi(env.AI, model);
const titles = starters.map((story) => story.headline);

async function sample(index: number): Promise<string> {
  const beat = beatFor(new Date(Date.now() + index * 7 * 86_400_000));
  const lines = [`\n--- ${index + 1}. ${beat.section}: ${beat.topic}`];
  let problem = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const story = await createStory(ask, beat, titles, problem);
      const answers = Object.fromEntries(
        uniqueBlanks(story.parts).map(({ id, type }) => [id, `[${blankTypes[type].example}]`]),
      );
      return [...lines, `${storyText(story.headline, answers).toUpperCase()} (attempt ${attempt})`, `${story.dateline}: ${storyText(story.parts, answers)}`].join('\n');
    } catch (error) {
      problem = error instanceof Error ? error.message : 'unknown';
      lines.push(`Attempt ${attempt} rejected: ${problem}`);
    }
  }
  return lines.join('\n');
}

const stories = await Promise.all(Array.from({ length: count }, (_, index) => sample(index)));
console.log(`Model: ${model}${stories.join('\n')}`);
await dispose();
