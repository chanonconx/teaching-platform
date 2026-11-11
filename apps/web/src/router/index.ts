import { defineRouter } from '#q-app/wrappers';
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory } from 'vue-router';
import routes from './routes';
import { useAuthStore } from 'stores/auth';

export default defineRouter(function () {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : process.env.VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory;

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  Router.beforeEach((to) => {
    const auth = useAuthStore();
    const requiresAuth = to.matched.some((r) => r.meta.requiresAuth);
    const role = to.matched.find((r) => r.meta.role)?.meta.role as string | undefined;

    if (requiresAuth && !auth.isLoggedIn) {
      return { name: 'login', query: { redirect: to.fullPath } };
    }
    if (role && auth.user && auth.user.role !== role) {
      return auth.homeRoute;
    }
    if (to.meta.guestOnly && auth.isLoggedIn) {
      return auth.homeRoute;
    }
    return true;
  });

  return Router;
});
