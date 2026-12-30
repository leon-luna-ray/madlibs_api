<script setup lang="ts">
import { RouterLink } from 'vue-router';
import LoadState from '@/components/LoadState.vue';
import { getStories } from '@/lib/api';
import type { StorySummary } from '@/lib/story';
import { useLoad } from '@/lib/useLoad';

async function getAll() {
  const stories: StorySummary[] = [];
  let total = Infinity;
  while (stories.length < total) {
    const page = await getStories(stories.length);
    if (!page.stories.length) break;
    stories.push(...page.stories);
    total = page.total;
  }
  return stories;
}

const { data: stories, failed, run } = useLoad(getAll);
const pieces = (title: string) => title.split('____');
</script>

<template>
  <main id="main" tabindex="-1" class="outline-none">
    <LoadState v-if="!stories" :failed="failed" @retry="run" />
    <div v-else class="container-page py-8">
      <h1 class="headline text-[clamp(3rem,8vw,6rem)]">Back issues</h1>
      <ul class="mt-6">
        <li v-for="story in stories" :key="story.slug" class="border-t border-ink/40 last:border-b">
          <RouterLink
            :to="`/story/${story.slug}/`"
            class="grid items-baseline gap-x-6 gap-y-1 py-5 no-underline hover:bg-white/50 sm:grid-cols-[7rem_1fr_auto]"
          >
            <span class="text-base font-bold capitalize">{{ story.section }}</span>
            <span class="headline text-[1.75rem] md:text-[2.25rem]">
              <template v-for="(piece, index) in pieces(story.title)" :key="index">
                <span v-if="index > 0" class="blank bg-current"><span class="sr-only">blank</span></span>{{ piece }}
              </template>
            </span>
            <span class="text-base text-muted">{{ story.blankCount }} words</span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </main>
</template>
