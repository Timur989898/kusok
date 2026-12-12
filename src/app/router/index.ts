import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'collections',
    component: () => import('@/app/pages/collections/CollectionsPage.vue'),
  },
  {
    path: '/new',
    name: 'new-collection',
    component: () => import('@/app/pages/new-collection/NewCollectionPage.vue'),
  },
  {
    path: '/c/:id',
    name: 'collection',
    component: () => import('@/app/pages/collection/CollectionPage.vue'),
    props: true,
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'collections' } },
]

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
})
