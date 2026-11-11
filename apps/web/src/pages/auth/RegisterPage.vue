<template>
  <q-page class="flex flex-center bg-grey-1">
    <q-card style="width: 440px; max-width: 95vw">
      <q-card-section>
        <div class="text-h6">สมัครสมาชิก</div>
      </q-card-section>
      <q-form @submit="submit">
        <q-card-section class="q-gutter-md">
          <q-btn-toggle v-model="form.role" spread unelevated toggle-color="primary" :options="[{ label: 'นิสิต', value: 'STUDENT' }, { label: 'อาจารย์', value: 'TEACHER' }]" />
          <div class="row q-col-gutter-sm">
            <q-input class="col-6" v-model="form.firstName" label="ชื่อ" outlined :rules="[req]" />
            <q-input class="col-6" v-model="form.lastName" label="นามสกุล" outlined :rules="[req]" />
          </div>
          <q-input v-if="form.role === 'STUDENT'" v-model="form.studentId" label="รหัสนิสิต" outlined :rules="[req]" />
          <q-input v-model="form.email" label="อีเมล" type="email" outlined :rules="[req]" />
          <q-input v-model="form.password" label="รหัสผ่าน (อย่างน้อย 6 ตัว)" type="password" outlined :rules="[req, (v) => v.length >= 6 || 'อย่างน้อย 6 ตัวอักษร']" />
        </q-card-section>
        <q-card-actions vertical class="q-px-md q-pb-md">
          <q-btn type="submit" color="primary" label="สมัครสมาชิก" :loading="loading" unelevated />
          <q-btn flat no-caps color="primary" label="มีบัญชีแล้ว? เข้าสู่ระบบ" :to="{ name: 'login', query: route.query }" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from 'stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const loading = ref(false);
const req = (v: string) => !!v || 'จำเป็นต้องกรอก';
const form = reactive({
  role: 'STUDENT' as 'STUDENT' | 'TEACHER',
  firstName: '',
  lastName: '',
  studentId: '',
  email: '',
  password: '',
});

async function submit() {
  loading.value = true;
  try {
    await auth.register({ ...form, studentId: form.role === 'STUDENT' ? form.studentId : undefined });
    await router.replace((route.query.redirect as string) || auth.homeRoute);
  } catch {
    /* interceptor */
  } finally {
    loading.value = false;
  }
}
</script>
