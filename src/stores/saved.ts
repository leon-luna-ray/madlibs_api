import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Answers, Story } from '../lib/story.ts';

const STORAGE_KEY = 'weekly-blank:saved';

export type SavedStory = { id: number; story: Story; answers: Answers };

function read(): SavedStory[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return (saved as (SavedStory | null)[]).filter(
      (item): item is SavedStory =>
        typeof item?.id === 'number' && Array.isArray(item.story?.headline) && typeof item.answers === 'object',
    );
  } catch {
    return [];
  }
}

export const useSavedStore = defineStore('saved', () => {
  const stories = ref<SavedStory[]>(read());

  function write(next: SavedStory[]): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      return false;
    }
    stories.value = next;
    return true;
  }

  function find(story: Story, answers: Answers) {
    const words = JSON.stringify(answers);
    return stories.value.find((item) => item.story.slug === story.slug && JSON.stringify(item.answers) === words);
  }

  // Reading again first keeps stories saved in another tab
  function save(story: Story, answers: Answers): boolean {
    stories.value = read();
    if (find(story, answers)) return true;
    const id = Math.max(Date.now(), ...stories.value.map((item) => item.id + 1));
    return write([{ id, story, answers }, ...stories.value]);
  }

  const remove = (id: number) => write(read().filter((item) => item.id !== id));

  /** Puts a removed story back where it was. */
  const restore = (item: SavedStory) =>
    write([...read().filter(({ id }) => id !== item.id), item].sort((a, b) => b.id - a.id));

  return { stories, find, save, remove, restore };
});
