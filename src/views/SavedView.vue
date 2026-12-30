<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { fillStory } from '@/lib/story';
import { useGameStore } from '@/stores/game';
import { useSavedStore } from '@/stores/saved';
import type { SavedStory } from '@/stores/saved';

const router = useRouter();
const game = useGameStore();
const saved = useSavedStore();
const removed = ref<SavedStory | null>(null);
const failed = ref(false);
const heading = ref<HTMLElement | null>(null);
const undoButton = ref<HTMLButtonElement | null>(null);

const headline = (item: SavedStory) => fillStory(item.story.headline, item.answers);
const plainHeadline = (item: SavedStory) => headline(item).map(({ text }) => text).join('');
const date = (item: SavedStory) =>
  new Date(item.id).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function read(item: SavedStory) {
  game.reopen(item.story, item.answers);
  void router.push(`/story/${item.story.slug}/`);
}

async function remove(item: SavedStory) {
  failed.value = !saved.remove(item.id);
  if (failed.value) return;
  removed.value = item;
  await nextTick();
  undoButton.value?.focus();
}

function undo() {
  if (!removed.value) return;
  failed.value = !saved.restore(removed.value);
  if (failed.value) return;
  removed.value = null;
  heading.value?.focus();
}
</script>

<template>
  <main id="main" tabindex="-1" class="container-page py-8 outline-none">
    <h1 ref="heading" tabindex="-1" class="headline text-[clamp(3rem,8vw,6rem)] outline-none">Saved stories</h1>
    <p class="mt-3">These are kept in this browser only. Clearing its data removes them.</p>

    <div role="status" class="flex min-h-11 flex-wrap items-center gap-x-5">
      <template v-if="removed">
        <span>Story removed.</span>
        <button ref="undoButton" type="button" class="link-btn" @click="undo">Undo</button>
      </template>
    </div>
    <p v-if="failed" role="alert" class="mb-3 font-bold">Your browser wouldn't let us change your saved stories.</p>

    <ul v-if="saved.stories.length">
      <li
        v-for="item in saved.stories"
        :key="item.id"
        class="grid items-center gap-x-6 gap-y-1 border-t border-ink/40 py-4 last:border-b sm:grid-cols-[7rem_1fr_auto]"
      >
        <span class="text-base font-bold">{{ date(item) }}</span>
        <button
          type="button"
          class="headline min-w-0 text-left text-[1.75rem] underline-offset-8 hover:underline md:text-[2.25rem]"
          @click="read(item)"
        >
          <template v-for="(segment, index) in headline(item)" :key="index">
            <span v-if="segment.blankId" class="headline-word">{{ segment.text }}</span>
            <template v-else>{{ segment.text }}</template>
          </template>
        </button>
        <button
          type="button"
          class="link-btn justify-self-start text-base"
          :aria-label="`Remove ${plainHeadline(item)}`"
          @click="remove(item)"
        >
          Remove
        </button>
      </li>
    </ul>
    <template v-else>
      <p class="font-story text-2xl">Nothing here yet. Finish a story, then choose Save.</p>
      <RouterLink to="/" class="btn mt-7">Go to the front page</RouterLink>
    </template>
  </main>
</template>
