import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Story } from '../src/lib/story.ts';
import { useGameStore } from '../src/stores/game.ts';
import { useSavedStore } from '../src/stores/saved.ts';

const story = { slug: 'test', headline: ['Test'], parts: ['Test'], blanks: [{ id: 1, type: 'noun' }] } as unknown as Story;
let data: Map<string, string>;

const refresh = () => {
  setActivePinia(createPinia());
  return useSavedStore();
};

beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  setActivePinia(createPinia());
});

it('keeps saved stories after a refresh, newest first', () => {
  const saved = useSavedStore();
  saved.save(story, { 1: 'lamp' });
  saved.save(story, { 1: 'toaster' });
  saved.save(story, { 1: 'toaster' });
  expect(refresh().stories.map((item) => item.answers[1])).toEqual(['toaster', 'lamp']);
});

it('removes a story and puts it back in place', () => {
  const saved = useSavedStore();
  for (const word of ['a', 'b', 'c']) saved.save(story, { 1: word });
  const item = saved.stories[1]!;
  saved.remove(item.id);
  expect(refresh().stories).toHaveLength(2);
  useSavedStore().restore(item);
  expect(refresh().stories.map(({ answers }) => answers[1])).toEqual(['c', 'b', 'a']);
});

it('keeps stories saved in another tab', () => {
  const first = useSavedStore();
  refresh().save(story, { 1: 'lamp' });
  first.save(story, { 1: 'toaster' });
  expect(refresh().stories).toHaveLength(2);
});

it('reports when the browser blocks storage', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {
      throw new Error('blocked');
    },
  });
  const saved = useSavedStore();
  expect(saved.save(story, { 1: 'lamp' })).toBe(false);
  expect(saved.stories).toEqual([]);
});

it('ignores damaged data', () => {
  data.set('weekly-blank:saved', '[null, {"id": 1}, 5]');
  expect(useSavedStore().stories).toEqual([]);
});

it('opens a saved story as finished', () => {
  const game = useGameStore();
  game.reopen(story, { 1: 'lamp' });
  expect(game.isFinished).toBe(true);
  expect(game.answers).toEqual({ 1: 'lamp' });
});
