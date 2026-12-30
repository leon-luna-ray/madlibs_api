import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { fillStory, paragraphs, storyText } from '../lib/story.ts';
import type { Answers, Story } from '../lib/story.ts';

const STORAGE_KEY = 'weekly-blank:game';

type Saved = { story: Story; answers: Answers; step: number };

function load(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Saved | null;
    return saved && Array.isArray(saved.story?.headline) && Number.isInteger(saved.step) ? saved : null;
  } catch {
    return null;
  }
}

export const useGameStore = defineStore('game', () => {
  const saved = load();
  const story = ref<Story | null>(saved?.story ?? null);
  const answers = ref<Answers>(saved?.answers ?? {});
  const step = ref(saved?.step ?? 0);

  const blanks = computed(() => story.value?.blanks ?? []);
  const current = computed(() => blanks.value[step.value] ?? null);
  const isFinished = computed(() => story.value !== null && step.value >= blanks.value.length);
  const headline = computed(() => (story.value ? fillStory(story.value.headline, answers.value) : []));
  const body = computed(() => (story.value ? paragraphs(fillStory(story.value.parts, answers.value)) : []));
  const text = computed(() => {
    if (!story.value) return '';
    const { headline, parts, dateline } = story.value;
    const title = storyText(headline, answers.value).toUpperCase();
    return `${title}\n\n${dateline}: ${storyText(parts, answers.value)}\n\nThe Weekly Blank`;
  });

  /** Keeps the progress when the same story is opened again. */
  function open(next: Story) {
    if (story.value?.slug === next.slug) return;
    story.value = next;
    restart();
  }

  /** Shows a finished story again with the words it was saved with. */
  function reopen(finished: Story, words: Answers) {
    story.value = finished;
    answers.value = { ...words };
    step.value = finished.blanks.length;
  }

  function restart() {
    answers.value = {};
    step.value = 0;
  }

  function answer(word: string): boolean {
    const value = word.trim();
    if (!current.value || !value) return false;
    answers.value = { ...answers.value, [current.value.id]: value };
    step.value++;
    return true;
  }

  function back() {
    if (step.value > 0) step.value--;
  }

  watch([story, answers, step], () => {
    try {
      if (!story.value) return;
      const game: Saved = { story: story.value, answers: answers.value, step: step.value };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    } catch {
      // Private windows can block storage. The game still works without it.
    }
  });

  return { story, answers, step, blanks, current, isFinished, headline, body, text, open, reopen, restart, answer, back };
});
