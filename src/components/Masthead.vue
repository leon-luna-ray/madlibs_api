<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <header class="container-page pt-6 md:pt-9">
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-b-4 border-ink pb-4">
      <RouterLink
        to="/"
        class="bg-ink px-4 pt-2.5 pb-3 font-headline text-[1.75rem] leading-none text-white uppercase no-underline md:text-[2.75rem]"
      >
        The Weekly Blank
      </RouterLink>
      <p class="text-base font-medium max-sm:hidden">New story every Monday</p>
      <nav class="no-print flex gap-6 text-base font-bold sm:ml-auto" aria-label="Main">
        <RouterLink to="/back-issues/" class="inline-flex min-h-11 items-center">Back issues</RouterLink>
        <RouterLink to="/saved/" class="inline-flex min-h-11 items-center">Saved stories</RouterLink>
      </nav>
    </div>
  </header>
</template>
