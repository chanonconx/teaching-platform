<template>
  <q-page class="auth-page flex flex-center">
    <div class="auth-container">
      <q-card class="auth-card">
        <q-card-section class="text-center q-pb-none q-pt-lg">
          <div class="brand-logo-wrap flex flex-center q-mx-auto q-mb-md bg-gradient-primary shadow-3">
            <q-icon name="auto_stories" size="32px" color="white" />
          </div>
          <div class="text-h5 text-weight-bold text-dark">สร้างบัญชีผู้ใช้งาน</div>
          <div class="text-body2 text-grey-7 q-mt-xs">เริ่มต้นใช้งานแพลตฟอร์มการสอน EduSphere</div>
        </q-card-section>

        <q-form @submit="submit">
          <q-card-section class="q-gutter-y-md">
            <div>
              <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">บทบาทของคุณ</div>
              <q-btn-toggle
                v-model="form.role"
                spread
                unelevated
                toggle-color="primary"
                color="grey-3"
                text-color="grey-8"
                class="role-toggle"
                :options="[
                  { label: 'นิสิต / นักศึกษา', value: 'STUDENT', icon: 'school' },
                  { label: 'อาจารย์ผู้สอน', value: 'TEACHER', icon: 'psychology' },
                ]"
              />
            </div>

            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">ชื่อ</div>
                <q-input v-model="form.firstName" placeholder="ชื่อจริง" outlined dense :rules="[req]" />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">นามสกุล</div>
                <q-input v-model="form.lastName" placeholder="นามสกุล" outlined dense :rules="[req]" />
              </div>
            </div>

            <div v-if="form.role === 'STUDENT'">
              <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">รหัสนิสิต / นักศึกษา</div>
              <q-input
                v-model="form.studentId"
                placeholder="เช่น 65010001"
                outlined
                dense
                :rules="[req]"
              >
                <template #prepend><q-icon name="badge" size="20px" color="grey-6" /></template>
              </q-input>
            </div>

            <div>
              <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">อีเมล</div>
              <q-input
                v-model="form.email"
                placeholder="name@university.ac.th"
                type="email"
                outlined
                dense
                :rules="[req]"
              >
                <template #prepend><q-icon name="mail_outline" size="20px" color="grey-6" /></template>
              </q-input>
            </div>

            <div>
              <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">รหัสผ่าน</div>
              <q-input
                v-model="form.password"
                placeholder="อย่างน้อย 6 ตัวอักษร"
                type="password"
                outlined
                dense
                :rules="[req, (v) => v.length >= 6 || 'อย่างน้อย 6 ตัวอักษร']"
              >
                <template #prepend><q-icon name="lock_outline" size="20px" color="grey-6" /></template>
              </q-input>
            </div>
          </q-card-section>

          <q-card-actions vertical class="q-px-lg q-pb-lg q-pt-none">
            <q-btn
              type="submit"
              label="ลงทะเบียนเข้าใช้งาน"
              :loading="loading"
              unelevated
              class="bg-gradient-primary text-white full-width text-weight-bold shadow-2 q-py-sm btn-auth"
            />
            <div class="text-center q-mt-md">
              <span class="text-caption text-grey-7">มีบัญชีผู้ใช้งานอยู่แล้ว? </span>
              <router-link
                :to="{ name: 'login', query: route.query }"
                class="text-caption text-primary text-weight-bold"
                style="text-decoration: none"
              >
                เข้าสู่ระบบ
              </router-link>
            </div>
          </q-card-actions>
        </q-form>
      </q-card>
    </div>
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
    await auth.register({
      ...form,
      studentId: form.role === 'STUDENT' ? form.studentId : undefined,
    });
    await router.replace((route.query.redirect as string) || auth.homeRoute);
  } catch {
    /* interceptor */
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped lang="scss">
.auth-page {
  min-height: 100vh;
  background: radial-gradient(circle at 10% 20%, rgba(79, 70, 229, 0.08) 0%, transparent 40%),
              radial-gradient(circle at 90% 80%, rgba(14, 165, 233, 0.08) 0%, transparent 40%),
              #f8fafc;
  padding: 24px 16px;
}

.auth-container {
  width: 100%;
  max-width: 460px;
}

.auth-card {
  border-radius: var(--app-radius);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 10px 30px -5px rgba(15, 23, 42, 0.08), 0 20px 25px -5px rgba(15, 23, 42, 0.04);
}

.brand-logo-wrap {
  width: 56px;
  height: 56px;
  border-radius: var(--app-radius);
}

.role-toggle {
  border-radius: var(--app-radius);
  overflow: hidden;
  padding: 3px;
  background-color: #f1f5f9;
}

.btn-auth {
  font-size: 15px;
  border-radius: var(--app-radius);
}
</style>
