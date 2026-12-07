// src/router.js
import { createRouter, createWebHashHistory } from 'vue-router';
import Home from './views/Home.vue';
import Lessons from './components/Lessons.vue';
import VerifyEmail from './views/VerifyEmail.vue';

function hasValidStoredToken() {
  const token = localStorage.getItem('token');
  return Boolean(token && token !== 'undefined' && token !== 'null');
}

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home,
    beforeEnter: (to, from, next) => {
      if (hasValidStoredToken()) {
        next('/lessons'); // ✅ Login olduysa /lessons'a git
      } else {
        next();
      }
    },
  },
  {
    path: '/verify-email',
    name: 'VerifyEmail',
    component: VerifyEmail,
  },
  {
    path: '/dashboard',
    redirect: '/lessons', // ✅ /dashboard artık /lessons'a yönlendirir
  },
  {
    path: '/lessons',
    name: 'Lessons',
    component: Lessons,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

// Global auth guard
router.beforeEach((to, from, next) => {
  const isAuthenticated = hasValidStoredToken();
  if (to.meta.requiresAuth && !isAuthenticated) {
    next('/');
  } else {
    next();
  }
});

export default router;