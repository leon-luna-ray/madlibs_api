<script setup lang="ts">
import { RouterView } from 'vue-router';
import Colophon from '@/components/Colophon.vue';
import Masthead from '@/components/Masthead.vue';
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a href="#main" class="sr-only z-10 bg-white p-3 focus:not-sr-only focus:absolute">Skip to the story</a>
    <Masthead />
    <RouterView />
    <Colophon />
  </div>
</template>
