<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Story } from '@/lib/story';

const props = defineProps<{ photo: Story['photo'] }>();
const failed = ref(false);
// The API gives full addresses for other sites. This site always uses its own copy.
const source = computed(() => props.photo && new URL(props.photo.url, window.location.origin).pathname);
</script>

<template>
  <figure>
    <img
      v-if="source && !failed"
      :src="source"
      alt=""
      width="1024"
      height="1024"
      class="press-photo bg-photo"
      @error="failed = true"
    />
    <div v-else class="flex aspect-square w-full items-center justify-center bg-photo p-8 text-center font-story text-2xl">
      Our photographer got lost on the way.
    </div>
    <figcaption v-if="photo && !failed" class="mt-2.5 text-base leading-snug">{{ photo.caption }}</figcaption>
  </figure>
</template>
