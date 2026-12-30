<script setup lang="ts">
import { RouterLink } from 'vue-router';

const year = new Date().getFullYear();
</script>

<template>
  <footer class="no-print container-page mt-auto py-8 text-base text-muted">
    <div class="flex flex-wrap gap-x-6 gap-y-2 border-t border-ink/30 pt-5">
      <p>None of this happened. New stories and photos are made by AI.</p>
      <nav class="flex gap-6 sm:ml-auto" aria-label="Footer">
        <RouterLink to="/developers/">API</RouterLink>
        <a href="https://www.rayluna.dev/">&copy; {{ year }} Ray Luna</a>
      </nav>
    </div>
  </footer>
</template>
