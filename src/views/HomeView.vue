<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import HeadlineText from '@/components/HeadlineText.vue';
import LoadState from '@/components/LoadState.vue';
import PressPhoto from '@/components/PressPhoto.vue';
import { getLatest } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { useRandomStory } from '@/lib/useRandomStory';
import { useGameStore } from '@/stores/game';

const { data: story, failed, run } = useLoad(getLatest);
const { openRandom, randomFailed } = useRandomStory();
const game = useGameStore();

const action = computed(() => {
  if (game.story?.slug !== story.value?.slug || game.step === 0) return 'Finish the story';
  return game.isFinished ? 'Read your story' : 'Keep going';
});
</script>

<template>
  <main id="main" tabindex="-1" class="outline-none">
    <LoadState v-if="!story" :failed="failed" @retry="run" />
    <article v-else class="container-page grid gap-x-10 gap-y-8 py-7 lg:grid-cols-[1fr_23rem]">
      <h1 class="headline text-[clamp(3.25rem,10.2vw,8.75rem)]"><HeadlineText :parts="story.headline" /></h1>
      <div class="self-end border-t-2 border-ink pt-6">
        <p class="max-w-xl font-story text-2xl leading-snug">
          Our reporter in {{ story.dateline }} lost {{ story.blankCount }} words from this story. Send us yours and we'll
          print whatever you write.
        </p>
        <div class="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
          <RouterLink :to="`/story/${story.slug}/`" class="btn">{{ action }}</RouterLink>
          <button type="button" class="link-btn" @click="openRandom(story.slug)">Random story</button>
        </div>
        <p v-if="randomFailed" role="alert" class="mt-3 font-bold">We couldn't find another story. Try again.</p>
      </div>
      <PressPhoto :photo="story.photo" class="lg:col-start-2 lg:row-span-2 lg:row-start-1" />
    </article>
  </main>
</template>
