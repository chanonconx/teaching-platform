<template>
  <q-btn flat round dense icon="notifications" class="q-mr-xs">
    <q-badge v-if="notif.unreadCount > 0" color="red" floating rounded>
      {{ notif.unreadCount > 99 ? '99+' : notif.unreadCount }}
    </q-badge>
    <q-menu anchor="bottom right" self="top right" :offset="[0, 10]" class="shadow-4" style="border-radius: var(--radius-card, 12px); overflow: hidden">
      <div style="min-width: 320px; max-width: 380px">
        <div class="row items-center q-pa-md bg-grey-1">
          <div class="text-subtitle2 text-weight-bold text-dark q-pl-xs">การแจ้งเตือน</div>
          <q-badge v-if="notif.unreadCount > 0" rounded color="red-1" text-color="red-9" class="q-ml-xs text-weight-bold">
            {{ notif.unreadCount }} ใหม่
          </q-badge>
          <q-space />
          <q-btn
            v-if="notif.unreadCount > 0"
            flat
            dense
            no-caps
            size="sm"
            color="primary"
            label="ทำเครื่องหมายว่าอ่านแล้ว"
            @click="notif.markAllRead"
          />
        </div>
        <q-separator />

        <q-list style="max-height: 360px" class="scroll">
          <div v-if="notif.items.length === 0" class="text-center text-grey q-pa-md text-caption">
            ไม่มีการแจ้งเตือน
          </div>
          <q-item
            v-for="item in notif.items"
            :key="item.id"
            clickable
            :class="{ 'bg-blue-1': !item.readAt }"
            @click="notif.markRead(item.id)"
          >
            <q-item-section>
              <q-item-label :class="{ 'text-weight-bold': !item.readAt }">
                {{ item.title }}
              </q-item-label>
              <q-item-label caption lines="2">{{ item.body }}</q-item-label>
              <q-item-label caption class="text-grey-6 text-right">
                {{ formatDate(item.createdAt) }}
              </q-item-label>
            </q-item-section>
            <q-item-section side v-if="!item.readAt">
              <q-badge rounded color="primary" />
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup lang="ts">
import { useNotificationsStore } from 'stores/notifications';

const notif = useNotificationsStore();

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
</script>

