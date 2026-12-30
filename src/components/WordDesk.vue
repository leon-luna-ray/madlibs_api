<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useGameStore } from '@/stores/game';

const game = useGameStore();
const input = ref<HTMLInputElement | null>(null);
const word = ref('');
const missing = ref(false);

// Anton letters are about 0.46em wide, so this keeps long words inside the box
const size = computed(() => {
  const letters = Math.max(word.value.length, 5);
  return `min(clamp(3.5rem, 21vw, 16rem), calc((min(100vw, 80rem) - 9rem) / ${(letters * 0.47).toFixed(2)}))`;
});

function show() {
  word.value = game.current ? (game.answers[game.current.id] ?? '') : '';
  missing.value = false;
  void nextTick(() => input.value?.focus());
}

function send() {
  if (!game.answer(word.value)) {
    missing.value = true;
    input.value?.focus();
  }
}

onMounted(show);
watch(() => game.step, show);
</script>

<template>
  <form v-if="game.current" class="container-page py-8 md:py-10" novalidate @submit.prevent="send">
    <p class="font-bold">
      <span aria-live="polite">Word {{ game.step + 1 }} of {{ game.blanks.length }}</span>
    </p>
    <div class="mt-3 h-2 bg-ink/15" aria-hidden="true">
      <div class="h-full bg-ink transition-[width]" :style="{ width: `${(game.step / game.blanks.length) * 100}%` }" />
    </div>

    <h1 class="mt-8 font-story text-[clamp(2rem,4.4vw,3.25rem)] leading-tight tracking-tight">
      <label for="word">The newsroom needs {{ game.current.ask }}.</label>
    </h1>
    <p id="word-help" class="mt-2 text-xl">{{ game.current.help }}, such as {{ game.current.example }}.</p>

    <div class="mt-7 flex h-[clamp(9rem,30vw,20rem)] items-center border-4 border-ink bg-white px-4 focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-ink md:px-7">
      <input
        id="word"
        ref="input"
        v-model="word"
        type="text"
        maxlength="30"
        autocomplete="off"
        autocapitalize="none"
        enterkeyhint="next"
        aria-describedby="word-help word-error"
        :aria-invalid="missing"
        class="h-full w-full min-w-0 bg-transparent font-headline uppercase outline-none"
        :style="{ fontSize: size }"
        @input="missing = false"
      />
    </div>
    <p id="word-error" role="alert" class="mt-3 min-h-7 font-bold">
      <template v-if="missing">Type a word first. Anything will do.</template>
    </p>

    <div class="mt-3 flex flex-row-reverse items-center justify-between gap-6 md:justify-start">
      <button type="submit" class="btn">
        {{ game.step === game.blanks.length - 1 ? 'Print the story' : 'Next word' }}
      </button>
      <button v-if="game.step > 0" type="button" class="link-btn" @click="game.back()">Back</button>
    </div>
  </form>
</template>
