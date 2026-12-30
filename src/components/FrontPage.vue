<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import PressPhoto from '@/components/PressPhoto.vue';
import { useRandomStory } from '@/lib/useRandomStory';
import { useGameStore } from '@/stores/game';
import { useSavedStore } from '@/stores/saved';

const game = useGameStore();
const { openRandom, randomFailed } = useRandomStory();
const saved = useSavedStore();
const notice = ref('');
const justSaved = ref(false);
const savedCopy = computed(() => game.story && saved.find(game.story, game.answers));

function toggleSaved() {
  if (!game.story) return;
  const copy = savedCopy.value;
  const done = copy ? saved.remove(copy.id) : saved.save(game.story, game.answers);
  justSaved.value = done && !copy;
  if (!done) notice.value = "Your browser wouldn't let us change your saved stories.";
  else notice.value = copy ? 'Removed from your saved stories.' : 'Saved in this browser.';
}

async function copy() {
  justSaved.value = false;
  try {
    await navigator.clipboard.writeText(game.text);
    notice.value = 'Copied. Paste it anywhere.';
  } catch {
    notice.value = "Your browser wouldn't let us copy. Select the story and copy it instead.";
  }
}

async function share() {
  if (!navigator.share) return copy();
  try {
    await navigator.share({ title: 'The Weekly Blank', text: game.text, url: window.location.href });
  } catch (error) {
    if ((error as Error).name !== 'AbortError') await copy();
  }
}

const print = () => window.print();
</script>

<template>
  <article v-if="game.story" class="container-page py-6">
    <div class="motion-safe:animate-press">
      <h1
        id="front-page-headline"
        tabindex="-1"
        class="headline text-[clamp(2.75rem,8.4vw,7rem)] outline-none"
      >
        <template v-for="(segment, index) in game.headline" :key="index">
          <span v-if="segment.blankId" class="headline-word">{{ segment.text }}</span>
          <template v-else>{{ segment.text }}</template>
        </template>
      </h1>

      <div class="mt-6 grid gap-8 md:grid-cols-[minmax(0,19rem)_1fr] lg:grid-cols-[22rem_1fr]">
        <PressPhoto :photo="game.story.photo" />
        <div class="font-story text-[1.375rem] leading-[1.45] lg:columns-2 lg:gap-9">
          <p v-for="(paragraph, index) in game.body" :key="index" class="mb-4 break-words">
            <strong v-if="index === 0" class="font-body text-base font-bold uppercase">{{ game.story.dateline }}: </strong>
            <template v-for="(segment, position) in paragraph" :key="position">
              <span v-if="segment.blankId" class="word">{{ segment.text }}</span>
              <template v-else>{{ segment.text }}</template>
            </template>
          </p>
        </div>
      </div>
    </div>

    <div class="no-print mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t-2 border-ink pt-6">
      <button type="button" class="btn" @click="share">Share the front page</button>
      <button type="button" class="link-btn" @click="toggleSaved">{{ savedCopy ? 'Remove from saved' : 'Save' }}</button>
      <button type="button" class="link-btn" @click="copy">Copy</button>
      <button type="button" class="link-btn" @click="print">Print</button>
      <button type="button" class="link-btn" @click="game.restart()">Use new words</button>
      <button type="button" class="link-btn md:ml-auto" @click="openRandom(game.story.slug)">Next story</button>
    </div>
    <p role="status" class="no-print mt-3 min-h-7">
      {{ randomFailed ? "We couldn't find another story. Try again." : notice }}
      <RouterLink v-if="justSaved && !randomFailed" to="/saved/" class="ml-2 font-bold">See your saved stories</RouterLink>
    </p>
  </article>
</template>
