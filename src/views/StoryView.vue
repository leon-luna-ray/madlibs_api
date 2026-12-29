<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import FrontPage from '@/components/FrontPage.vue';
import LoadState from '@/components/LoadState.vue';
import WordDesk from '@/components/WordDesk.vue';
import { getStory } from '@/lib/api';
import { useGameStore } from '@/stores/game';

const props = defineProps<{ slug: string }>();
const game = useGameStore();
const failed = ref(false);

async function load() {
  failed.value = false;
  if (game.story?.slug === props.slug) return;
  try {
    const story = await getStory(props.slug);
    if (story.slug === props.slug) game.open(story);
  } catch {
    failed.value = true;
  }
}

watch(() => props.slug, load, { immediate: true });
watch(
  () => game.isFinished,
  async () => {
    window.scrollTo(0, 0);
    await nextTick();
    document.getElementById('front-page-headline')?.focus();
  },
);
</script>

<template>
  <main id="main" tabindex="-1" class="outline-none">
    <LoadState v-if="game.story?.slug !== slug" :failed="failed" @retry="load" />
    <FrontPage v-else-if="game.isFinished" />
    <WordDesk v-else />
  </main>
</template>
