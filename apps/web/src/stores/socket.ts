import { defineStore } from 'pinia';
import { io, type Socket } from 'socket.io-client';

export const useSocketStore = defineStore('socket', {
  state: () => ({
    socket: null as Socket | null,
    connected: false,
  }),
  actions: {
    connect(token: string) {
      if (this.socket) {
        this.socket.auth = { token };
        if (!this.socket.connected) this.socket.connect();
        return;
      }
      const s = io('/ws', { auth: { token }, transports: ['websocket', 'polling'], autoConnect: true });
      s.on('connect', () => (this.connected = true));
      s.on('disconnect', () => (this.connected = false));
      this.socket = s;
    },
    disconnect() {
      this.socket?.disconnect();
      this.socket = null;
      this.connected = false;
    },
    on(event: string, handler: (...args: any[]) => void) {
      this.socket?.on(event, handler);
      return () => this.socket?.off(event, handler);
    },
    emit(event: string, payload?: unknown) {
      this.socket?.emit(event, payload);
    },
  },
});
