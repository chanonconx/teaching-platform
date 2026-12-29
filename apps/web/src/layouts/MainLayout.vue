<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="glass-header">
      <q-toolbar class="q-py-xs q-px-md">
        <q-btn
          v-if="auth.isLoggedIn"
          flat
          dense
          round
          icon="menu"
          color="dark"
          aria-label="Menu"
          class="q-mr-sm"
          @click="drawer = !drawer"
        />

        <div class="row items-center cursor-pointer" @click="$router.push(auth.isLoggedIn ? auth.homeRoute : '/login')">
          <div class="brand-badge bg-gradient-primary text-white flex flex-center q-mr-sm shadow-1">
            <q-icon name="auto_stories" size="20px" />
          </div>
          <div>
            <div class="text-weight-bold text-subtitle1 lh-tight brand-title">EduSphere</div>
            <div class="text-caption text-grey-7 gt-xs" style="font-size: 11px; line-height: 1">ระบบสื่อการสอนออนไลน์</div>
          </div>
        </div>

        <q-space />

        <template v-if="auth.isLoggedIn">
          <!-- Role chip -->
          <div class="gt-xs q-mr-sm">
            <q-badge
              :color="roleColor.bg"
              :text-color="roleColor.text"
              class="q-px-sm q-py-xs text-weight-medium"
              style="border: 1px solid rgba(79, 70, 229, 0.2); border-radius: 9999px"
            >
              <q-icon :name="roleIcon" size="14px" class="q-mr-xs" />
              {{ roleLabel }}
            </q-badge>
          </div>

          <NotificationsMenu />

          <!-- User Menu -->
          <q-btn flat no-caps class="q-ml-sm q-px-sm" style="border-radius: 9999px">
            <q-avatar size="32px" class="bg-gradient-primary text-white text-weight-bold shadow-1">
              {{ initials }}
            </q-avatar>
            <span class="q-ml-sm text-weight-medium text-dark gt-xs">{{ auth.user?.firstName }}</span>
            <q-icon name="expand_more" size="18px" color="grey-7" class="q-ml-xs gt-xs" />

            <q-menu anchor="bottom right" self="top right" :offset="[0, 8]" class="shadow-4" style="border-radius: 14px; min-width: 220px">
              <div class="q-pa-md bg-grey-1 row items-center no-wrap">
                <q-avatar size="44px" class="bg-gradient-primary text-white text-weight-bold q-mr-md shadow-2">
                  {{ initials }}
                </q-avatar>
                <div class="ellipsis">
                  <div class="text-weight-bold text-subtitle2 ellipsis">{{ auth.user?.firstName }} {{ auth.user?.lastName }}</div>
                  <div class="text-caption text-grey ellipsis">{{ auth.user?.email }}</div>
                  <q-badge
                    :color="roleColor.badge"
                    class="q-mt-xs"
                    rounded
                  >
                    {{ roleShortLabel }}
                  </q-badge>
                </div>
              </div>

              <q-separator />

              <q-list class="q-py-xs">
                <q-item clickable v-close-popup @click="logout" class="text-negative">
                  <q-item-section avatar style="min-width: 36px">
                    <q-icon name="logout" color="negative" size="20px" />
                  </q-item-section>
                  <q-item-section class="text-weight-medium">ออกจากระบบ</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
        <template v-else>
          <q-btn flat no-caps color="primary" label="เข้าสู่ระบบ" :to="{ name: 'login' }" />
          <q-btn unelevated no-caps color="primary" label="สมัครสมาชิก" class="q-ml-sm" :to="{ name: 'register' }" />
        </template>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-if="auth.isLoggedIn"
      v-model="drawer"
      show-if-above
      bordered
      :width="260"
      class="bg-white"
    >
      <div class="q-pa-md">
        <div class="text-overline text-grey-6 q-px-sm q-mb-xs">การจัดการ</div>
        <q-list class="q-gutter-y-xs">
          <q-item
            clickable
            :to="auth.homeRoute"
            exact
            active-class="nav-active"
            class="nav-item"
          >
            <q-item-section avatar style="min-width: 40px">
              <q-icon :name="auth.isAdmin ? 'manage_accounts' : 'dashboard'" size="22px" />
            </q-item-section>
            <q-item-section class="text-weight-medium">
              {{ auth.isAdmin ? 'จัดการอาจารย์ผู้สอน' : 'ชั้นเรียนของฉัน' }}
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <div class="absolute-bottom q-pa-md bg-grey-1 border-top">
        <div class="text-caption text-grey-7 text-center">
          <q-icon name="verified" color="primary" size="14px" /> EduSphere v1.0
        </div>
      </div>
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

const roleLabel = computed(() => {
  if (auth.isAdmin) return 'ผู้ดูแลระบบ';
  if (auth.isTeacher) return 'อาจารย์ผู้สอน';
  return 'นิสิต / นักศึกษา';
});

const roleShortLabel = computed(() => {
  if (auth.isAdmin) return 'ผู้ดูแล';
  if (auth.isTeacher) return 'อาจารย์';
  return 'นิสิต';
});

const roleIcon = computed(() => {
  if (auth.isAdmin) return 'admin_panel_settings';
  if (auth.isTeacher) return 'psychology';
  return 'school';
});

const roleColor = computed(() => {
  if (auth.isAdmin) return { bg: 'deep-orange-1', text: 'deep-orange-9', badge: 'deep-orange' };
  if (auth.isTeacher) return { bg: 'indigo-1', text: 'indigo-9', badge: 'indigo' };
  return { bg: 'teal-1', text: 'teal-9', badge: 'teal' };
});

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

<style scoped lang="scss">
.brand-badge {
  width: 36px;
  height: 36px;
  border-radius: 10px;
}

.brand-title {
  letter-spacing: -0.02em;
  font-family: 'Plus Jakarta Sans', 'Prompt', sans-serif;
  color: #0f172a;
}

.nav-item {
  border-radius: 12px;
  color: #475569;
  transition: all 0.2s ease;
  &:hover {
    background-color: #f1f5f9;
    color: #1e293b;
  }
}

.nav-active {
  background: #eef2ff !important;
  color: #4f46e5 !important;
  font-weight: 600;
  .q-icon {
    color: #4f46e5;
  }
}

.border-top {
  border-top: 1px solid #f1f5f9;
}
</style>
