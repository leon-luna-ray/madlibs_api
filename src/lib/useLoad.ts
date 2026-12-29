import { ref, shallowRef } from 'vue';

export function useLoad<T>(load: () => Promise<T>) {
  const data = shallowRef<T | null>(null);
  const failed = ref(false);

  async function run() {
    failed.value = false;
    try {
      data.value = await load();
    } catch {
      failed.value = true;
    }
  }

  void run();
  return { data, failed, run };
}
