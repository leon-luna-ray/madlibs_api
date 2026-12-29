<script setup lang="ts">
defineProps<{ failed: boolean }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="container-page py-20 font-story text-3xl" role="status">
    <template v-if="failed">
      <p>The presses have jammed and we couldn't load this.</p>
      <button type="button" class="btn mt-6 font-body text-lg" @click="$emit('retry')">Try again</button>
    </template>
    <p v-else>Warming up the presses…</p>
  </div>
</template>
