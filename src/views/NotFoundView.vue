<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <main id="main" tabindex="-1" class="container-page py-12 outline-none">
    <h1 class="headline text-[clamp(3rem,10vw,8rem)]">Page goes missing, <span class="blank"><span class="sr-only">blank</span></span> blamed</h1>
    <p class="mt-5 font-story text-2xl">We printed no such page.</p>
    <RouterLink to="/" class="btn mt-7">Back to the front page</RouterLink>
  </main>
</template>
