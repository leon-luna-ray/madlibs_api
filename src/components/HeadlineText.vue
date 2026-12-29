<script setup lang="ts">
import type { Part } from '@/lib/story';

defineProps<{ parts: Part[] }>();
</script>

<template>
  <template v-for="(part, index) in parts" :key="index">
    <template v-if="typeof part === 'string'">{{ part }}</template>
    <span v-else class="blank"><span class="sr-only">blank</span></span>
  </template>
</template>
