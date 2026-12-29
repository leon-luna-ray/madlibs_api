import type { Story, StorySummary } from './story';

export type StoryList = { stories: StorySummary[]; total: number; limit: number; offset: number };

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`/api/v1${path}`);
  if (!response.ok) throw new Error(`Request failed with ${response.status}`);
  return response.json() as Promise<T>;
}

export const getStories = (offset = 0) => get<StoryList>(`/stories?limit=50&offset=${offset}`);
export const getLatest = () => get<Story>('/stories/latest');
export const getRandom = (exclude = '') =>
  get<Story>(`/stories/random?exclude=${encodeURIComponent(exclude)}`);
export const getStory = (slug: string) => get<Story>(`/stories/${encodeURIComponent(slug)}`);
