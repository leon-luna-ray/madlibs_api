import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import type { Story } from '../src/lib/story.ts';
import { useGameStore } from '../src/stores/game.ts';

const story = {
  slug: 'test',
  title: 'Test ____',
  dateline: 'Town',
  headline: ['Test ', { id: 1, type: 'noun' }],
  parts: ['The ', { id: 1, type: 'noun' }, ' can ', { id: 2, type: 'verb' }, '.'],
  blanks: [
    { id: 1, type: 'noun' },
    { id: 2, type: 'verb' },
  ],
} as Story;

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  setActivePinia(createPinia());
});

it('keeps a separate word for each blank and finishes', () => {
  const game = useGameStore();
  game.open(story);
  expect(game.answer('   ')).toBe(false);
  game.answer('toaster');
  game.back();
  expect(game.answers[1]).toBe('toaster');
  game.answer('lamp');
  game.answer('dance');
  expect(game.isFinished).toBe(true);
  expect(game.text).toBe('TEST LAMP\n\nTown: The lamp can dance.\n\nThe Weekly Blank');
});

it('restores progress after a refresh', async () => {
  useGameStore().open(story);
  useGameStore().answer('toaster');
  await nextTick();
  setActivePinia(createPinia());
  const game = useGameStore();
  expect(game.step).toBe(1);
  game.open(story);
  expect(game.answers[1]).toBe('toaster');
});
