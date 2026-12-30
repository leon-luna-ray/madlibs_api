import { createRouter, createWebHistory } from 'vue-router';
import { setPageMeta } from './pageMeta';
import HomeView from '../views/HomeView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', component: HomeView },
    {
      path: '/story/:slug',
      component: () => import('../views/StoryView.vue'),
      props: true,
      meta: {
        title: 'Finish the story',
        description: "This news story has words missing. Send in your own and we'll print whatever you write.",
      },
    },
    {
      path: '/back-issues',
      component: () => import('../views/BackIssuesView.vue'),
      meta: {
        title: 'Back issues',
        description: 'Every story The Weekly Blank has printed, all with words missing. Pick one and send in your own.',
      },
    },
    {
      path: '/saved',
      component: () => import('../views/SavedView.vue'),
      meta: { title: 'Saved stories', description: 'The stories you saved in this browser.', noindex: true },
    },
    {
      path: '/developers',
      component: () => import('../views/DevelopersView.vue'),
      meta: {
        title: 'API',
        description: 'A small, read-only JSON API with every story from The Weekly Blank, for your own version of the game.',
      },
    },
    {
      path: '/:path(.*)*',
      component: () => import('../views/NotFoundView.vue'),
      meta: { title: 'Page not found', description: 'We printed no such page.', noindex: true },
    },
  ],
});

router.afterEach((to) => setPageMeta(to.path, to.meta));

export default router;
