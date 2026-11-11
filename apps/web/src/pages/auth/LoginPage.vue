<template>
  <q-page class="auth-page flex flex-center">
    <div class="auth-container">
      <q-card class="auth-card">
        <q-card-section class="text-center q-pb-none q-pt-lg">
          <div class="brand-logo-wrap flex flex-center q-mx-auto q-mb-md bg-gradient-primary shadow-3">
            <q-icon name="auto_stories" size="32px" color="white" />
          </div>
          <div class="text-h5 text-weight-bold text-dark">ยินดีต้อนรับสู่ EduSphere</div>
          <div class="text-body2 text-grey-7 q-mt-xs">ระบบสื่อการสอนและจัดการชั้นเรียนออนไลน์</div>
        </q-card-section>

        <!-- Demo quick fill chips -->
        <q-card-section class="q-py-sm">
          <div class="demo-box q-pa-sm text-center">
            <span class="text-caption text-grey-7 q-mr-xs">เลือกบัญชีทดสอบ:</span>
            <q-btn
              dense
              size="sm"
              outline
              color="primary"
              label="อาจารย์ (Teacher)"
              class="q-mr-xs"
              @click="fillDemo('teacher')"
            />
            <q-btn
              dense
              size="sm"
              outline
              color="teal"
              label="นิสิต (Student)"
              @click="fillDemo('student')"
            />
          </div>
        </q-card-section>

        <q-form @submit="submit">
          <q-card-section class="q-gutter-y-md q-pt-none">
            <div>
              <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">อีเมล</div>
              <q-input
                v-model="email"
                placeholder="name@example.com"
                type="email"
                outlined
                dense
                autofocus
                :rules="[(v) => !!v || 'กรุณากรอกอีเมล']"
              >
                <template #prepend><q-icon name="mail_outline" size="20px" color="grey-6" /></template>
              </q-input>
            </div>

            <div>
              <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">รหัสผ่าน</div>
              <q-input
                v-model="password"
                placeholder="••••••••"
                :type="show ? 'text' : 'password'"
                outlined
                dense
                :rules="[(v) => !!v || 'กรุณากรอกรหัสผ่าน']"
              >
                <template #prepend><q-icon name="lock_outline" size="20px" color="grey-6" /></template>
                <template #append>
                  <q-icon
                    :name="show ? 'visibility_off' : 'visibility'"
                    size="20px"
                    class="cursor-pointer"
                    color="grey-6"
                    @click="show = !show"
                  />
                </template>
              </q-input>
            </div>
          </q-card-section>

          <q-card-actions vertical class="q-px-lg q-pb-lg q-pt-none">
            <q-btn
              type="submit"
              label="เข้าสู่ระบบ"
              :loading="loading"
              unelevated
              class="bg-gradient-primary text-white full-width text-weight-bold shadow-2 q-py-sm btn-auth"
            />
            <div class="text-center q-mt-md">
              <span class="text-caption text-grey-7">ยังไม่มีบัญชีผู้ใช้งาน? </span>
              <router-link
                :to="{ name: 'register', query: route.query }"
                class="text-caption text-primary text-weight-bold"
                style="text-decoration: none"
              >
                สมัครสมาชิก
              </router-link>
            </div>
          </q-card-actions>
        </q-form>
      </q-card>
    </div>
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

function fillDemo(role: 'teacher' | 'student') {
  if (role === 'teacher') {
    email.value = 'teacher@test.com';
    password.value = 'password';
  } else {
    email.value = 's1@test.com';
    password.value = 'password';
  }
}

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
  max-width: 420px;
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

.demo-box {
  background: #f1f5f9;
  border-radius: var(--app-radius);
}

.btn-auth {
  font-size: 15px;
  border-radius: var(--app-radius);
}
</style>
