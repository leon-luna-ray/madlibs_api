import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', component: HomeView },
    { path: '/story/:slug', component: () => import('../views/StoryView.vue'), props: true, meta: { title: 'Finish the story' } },
    { path: '/back-issues', component: () => import('../views/BackIssuesView.vue'), meta: { title: 'Back issues' } },
    { path: '/developers', component: () => import('../views/DevelopersView.vue'), meta: { title: 'API' } },
    { path: '/:path(.*)*', component: () => import('../views/NotFoundView.vue'), meta: { title: 'Page not found' } },
  ],
});

router.afterEach((to) => {
  const { title } = to.meta;
  document.title = typeof title === 'string' ? `${title} | The Weekly Blank` : 'The Weekly Blank: a newspaper with words missing';
});

export default router;
