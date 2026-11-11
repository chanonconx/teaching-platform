import { defineStore } from 'pinia';
import { Notify } from 'quasar';
import { notificationsApi } from 'src/api';
import type { Notification } from 'src/types';
import { useSocketStore } from './socket';

export const useNotificationsStore = defineStore('notifications', {
  state: () => ({
    items: [] as Notification[],
    listening: false,
  }),
  getters: {
    unreadCount: (s) => s.items.filter((n) => !n.readAt).length,
  },
  actions: {
    async load() {
      this.items = await notificationsApi.list();
    },
    listen() {
      if (this.listening) return;
      const socket = useSocketStore();
      socket.on('notification', (n: Notification) => {
        this.items.unshift({ ...n, id: n.id ?? `tmp-${Date.now()}`, readAt: null });
        Notify.create({ type: 'info', message: n.title, caption: n.body, timeout: 4000 });
      });
      this.listening = true;
    },
    async markRead(id: string) {
      const n = this.items.find((x) => x.id === id);
      if (n && !n.readAt) {
        n.readAt = new Date().toISOString();
        await notificationsApi.read(id);
      }
    },
    async markAllRead() {
      this.items.forEach((n) => (n.readAt = n.readAt ?? new Date().toISOString()));
      await notificationsApi.readAll();
    },
  },
});
