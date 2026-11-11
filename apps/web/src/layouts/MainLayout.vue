<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn v-if="auth.isLoggedIn" flat dense round icon="menu" aria-label="Menu" @click="drawer = !drawer" />
        <q-toolbar-title>
          <router-link :to="auth.isLoggedIn ? auth.homeRoute : '/login'" class="text-white" style="text-decoration: none">
            ระบบสื่อการสอน
          </router-link>
        </q-toolbar-title>
        <template v-if="auth.isLoggedIn">
          <NotificationsMenu />
          <q-btn flat dense no-caps>
            <q-avatar size="28px" color="white" text-color="primary">{{ initials }}</q-avatar>
            <span class="q-ml-sm gt-xs">{{ auth.user?.firstName }}</span>
            <q-menu>
              <q-list style="min-width: 180px">
                <q-item>
                  <q-item-section>
                    <q-item-label>{{ auth.user?.firstName }} {{ auth.user?.lastName }}</q-item-label>
                    <q-item-label caption>{{ auth.isTeacher ? 'อาจารย์' : 'นิสิต' }} · {{ auth.user?.email }}</q-item-label>
                  </q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable v-close-popup @click="logout">
                  <q-item-section avatar><q-icon name="logout" /></q-item-section>
                  <q-item-section>ออกจากระบบ</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </q-toolbar>
    </q-header>

    <q-drawer v-if="auth.isLoggedIn" v-model="drawer" show-if-above bordered :width="240">
      <q-list>
        <q-item-label header>เมนู</q-item-label>
        <q-item clickable :to="auth.homeRoute" exact>
          <q-item-section avatar><q-icon name="school" /></q-item-section>
          <q-item-section>ชั้นเรียนของฉัน</q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'stores/auth';
import { useNotificationsStore } from 'stores/notifications';
import NotificationsMenu from 'components/NotificationsMenu.vue';

const auth = useAuthStore();
const notif = useNotificationsStore();
const router = useRouter();
const drawer = ref(false);

const initials = computed(() => (auth.user?.firstName?.[0] ?? '?').toUpperCase());

onMounted(() => {
  if (auth.isLoggedIn) {
    void notif.load();
    notif.listen();
  }
});

async function logout() {
  await auth.logout();
  await router.push({ name: 'login' });
}
</script>
