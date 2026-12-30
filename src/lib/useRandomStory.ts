import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useGameStore } from '@/stores/game';
import { getRandom } from './api';

export function useRandomStory() {
  const router = useRouter();
  const game = useGameStore();
  const randomFailed = ref(false);

  async function openRandom(exclude = '') {
    randomFailed.value = false;
    try {
      const story = await getRandom(exclude);
      if (game.story?.slug === story.slug) game.restart();
      else game.open(story);
      await router.push(`/story/${story.slug}/`);
    } catch {
      randomFailed.value = true;
    }
  }

  return { openRandom, randomFailed };
}
