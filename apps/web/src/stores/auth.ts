import { defineStore } from 'pinia';
import { LocalStorage } from 'quasar';
import { api } from 'boot/axios';
import type { User } from 'src/types';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  ready: boolean;
}

const LS_KEY = 'auth';

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => {
    const saved = LocalStorage.getItem<Partial<AuthState>>(LS_KEY) ?? {};
    return {
      accessToken: saved.accessToken ?? null,
      refreshToken: saved.refreshToken ?? null,
      user: saved.user ?? null,
      ready: false,
    };
  },
  getters: {
    isLoggedIn: (s) => !!s.accessToken && !!s.user,
    isAdmin: (s) => s.user?.role === 'ADMIN',
    isTeacher: (s) => s.user?.role === 'TEACHER',
    isStudent: (s) => s.user?.role === 'STUDENT',
    homeRoute: (s) => {
      if (s.user?.role === 'ADMIN') return '/admin/teachers';
      if (s.user?.role === 'TEACHER') return '/t/classes';
      return '/s/classes';
    },
  },
  actions: {
    persist() {
      LocalStorage.set(LS_KEY, {
        accessToken: this.accessToken,
        refreshToken: this.refreshToken,
        user: this.user,
      });
    },
    setSession(data: { accessToken: string; refreshToken: string; user: User }) {
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
      this.user = data.user;
      this.persist();
    },
    async login(email: string, password: string) {
      const { data } = await api.post('/auth/login', { email, password });
      this.setSession(data);
    },
    async register(payload: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role?: 'STUDENT';
      studentId?: string | undefined;
    }) {
      const { data } = await api.post('/auth/register', payload);
      this.setSession(data);
    },
    async refresh(): Promise<string | null> {
      if (!this.refreshToken) return null;
      try {
        const { data } = await api.post('/auth/refresh', { refreshToken: this.refreshToken });
        this.setSession(data);
        return data.accessToken as string;
      } catch {
        this.clear();
        return null;
      }
    },
    async bootstrap() {
      if (this.accessToken) {
        try {
          const { data } = await api.get('/auth/me');
          this.user = data;
          this.persist();
        } catch {
          /* interceptor จัดการ refresh/redirect */
        }
      }
      this.ready = true;
    },
    async logout() {
      try {
        await api.post('/auth/logout', { refreshToken: this.refreshToken });
      } catch {
        /* ignore */
      }
      this.clear();
    },
    clear() {
      this.accessToken = null;
      this.refreshToken = null;
      this.user = null;
      LocalStorage.remove(LS_KEY);
    },
  },
});
