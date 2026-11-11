import { defineBoot } from '#q-app/wrappers';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { Notify } from 'quasar';
import { useAuthStore } from 'stores/auth';

export const api = axios.create({ baseURL: '/api', timeout: 60_000 });

let refreshing: Promise<string | null> | null = null;

export default defineBoot(({ router, store }) => {
  api.interceptors.request.use((config) => {
    const auth = useAuthStore(store);
    if (auth.accessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${auth.accessToken}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (res) => res,
    async (error: AxiosError<any>) => {
      const auth = useAuthStore(store);
      const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
      const status = error.response?.status;

      // auto refresh เมื่อ access token หมดอายุ
      if (status === 401 && original && !original._retry && auth.refreshToken && !original.url?.includes('/auth/')) {
        original._retry = true;
        refreshing ??= auth.refresh().finally(() => (refreshing = null));
        const token = await refreshing;
        if (token) {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        }
        await router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } });
        return Promise.reject(error);
      }

      const msg = error.response?.data?.message;
      const text = Array.isArray(msg) ? msg.join(', ') : msg || error.message || 'เกิดข้อผิดพลาด';
      if (status !== 401) Notify.create({ type: 'negative', message: text });
      return Promise.reject(error);
    },
  );
});
