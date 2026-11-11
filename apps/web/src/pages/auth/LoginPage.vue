<template>
  <q-page class="flex flex-center bg-grey-1">
    <q-card style="width: 400px; max-width: 95vw">
      <q-card-section>
        <div class="text-h6">เข้าสู่ระบบ</div>
        <div class="text-caption text-grey">ระบบสื่อการสอนและจัดการชั้นเรียนออนไลน์</div>
      </q-card-section>
      <q-form @submit="submit">
        <q-card-section class="q-gutter-md">
          <q-input v-model="email" label="อีเมล" type="email" outlined autofocus :rules="[(v) => !!v || 'กรุณากรอกอีเมล']" />
          <q-input v-model="password" label="รหัสผ่าน" :type="show ? 'text' : 'password'" outlined :rules="[(v) => !!v || 'กรุณากรอกรหัสผ่าน']">
            <template #append><q-icon :name="show ? 'visibility_off' : 'visibility'" class="cursor-pointer" @click="show = !show" /></template>
          </q-input>
        </q-card-section>
        <q-card-actions vertical class="q-px-md q-pb-md">
          <q-btn type="submit" color="primary" label="เข้าสู่ระบบ" :loading="loading" unelevated />
          <q-btn flat no-caps color="primary" label="ยังไม่มีบัญชี? สมัครสมาชิก" :to="{ name: 'register', query: route.query }" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from 'stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const email = ref('');
const password = ref('');
const show = ref(false);
const loading = ref(false);

async function submit() {
  loading.value = true;
  try {
    await auth.login(email.value, password.value);
    const redirect = (route.query.redirect as string) || auth.homeRoute;
    await router.replace(redirect);
  } catch {
    /* แจ้งเตือนผ่าน interceptor */
  } finally {
    loading.value = false;
  }
}
</script>
