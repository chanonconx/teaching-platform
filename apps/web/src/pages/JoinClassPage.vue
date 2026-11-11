<template>
  <q-page class="auth-page flex flex-center">
    <div class="auth-container">
      <q-card class="join-card shadow-3 overflow-hidden">
        <q-inner-loading :showing="loading" />

        <template v-if="!loading && info">
          <!-- Banner -->
          <div class="bg-gradient-primary text-white q-pa-lg text-center">
            <div class="banner-icon-wrap bg-white text-primary flex flex-center q-mx-auto q-mb-sm shadow-1">
              <q-icon name="school" size="32px" />
            </div>
            <span class="course-pill q-mb-xs">{{ info.courseCode }}</span>
            <div class="text-h5 text-weight-bold q-mt-xs">{{ info.name }}</div>
            <div class="text-caption text-indigo-1 q-mt-xs">
              ภาคการศึกษา {{ info.semester }}/{{ info.academicYear }}
            </div>
          </div>

          <!-- Body -->
          <q-card-section class="q-pa-lg">
            <div class="row items-center q-mb-md teacher-box q-pa-sm">
              <q-avatar size="36px" class="bg-indigo-1 text-primary text-weight-bold q-mr-sm">
                {{ (info.owner?.firstName?.[0] ?? 'อ').toUpperCase() }}
              </q-avatar>
              <div>
                <div class="text-caption text-grey-6">อาจารย์ผู้สอน</div>
                <div class="text-subtitle2 text-weight-bold text-dark">{{ info.owner?.firstName }} {{ info.owner?.lastName }}</div>
              </div>
            </div>

            <div v-if="!auth.isStudent">
              <q-banner dense rounded class="bg-amber-1 text-amber-9 q-pa-md" style="border: 1px solid #fde68a">
                <template #avatar><q-icon name="info" color="warning" size="24px" /></template>
                บัญชีประเภทอาจารย์ไม่สามารถเข้าร่วมชั้นเรียนในฐานะนิสิตได้ กรุณาเข้าสู่ระบบด้วยบัญชีนิสิต
              </q-banner>
            </div>

            <!-- Join Code Form -->
            <q-form v-else-if="!result" @submit="submit">
              <div class="text-caption text-grey-7 text-center q-mb-sm">
                กรอกรหัสเข้าชั้นเรียน 6 หลักเพื่อยืนยันการเข้าร่วม
              </div>
              <q-input
                v-model="code"
                outlined
                autofocus
                maxlength="6"
                placeholder="XXXXXX"
                input-class="text-uppercase text-h5 text-center text-mono text-weight-bold letter-spacing-lg"
                :rules="[(v) => (v && v.length === 6) || 'กรุณากรอกรหัส 6 ตัวอักษร']"
              />
              <q-btn
                type="submit"
                label="ยืนยันเข้าร่วมชั้นเรียน"
                :loading="joining"
                unelevated
                class="bg-gradient-primary text-white full-width text-weight-bold q-py-sm shadow-1 q-mt-sm"
                style="border-radius: 12px; font-size: 15px"
              />
            </q-form>

            <!-- Join Success Result -->
            <div v-else class="text-center q-py-md">
              <div
                :class="['result-icon-wrap q-mx-auto flex flex-center shadow-1 q-mb-sm', result.status === 'ACTIVE' ? 'bg-green-1 text-positive' : 'bg-amber-1 text-warning']"
              >
                <q-icon :name="result.status === 'ACTIVE' ? 'check_circle' : 'hourglass_top'" size="44px" />
              </div>
              <div class="text-h6 text-weight-bold text-dark q-mt-md">
                {{ result.status === 'ACTIVE' ? 'เข้าร่วมชั้นเรียนสำเร็จแล้ว!' : 'ส่งคำขอเข้าร่วมแล้ว' }}
              </div>
              <div class="text-body2 text-grey-7 q-mt-xs">
                {{ result.status === 'ACTIVE' ? 'คุณสามารถเข้าใช้งานชั้นเรียนเพื่อส่งงานและดูสื่อการสอนได้ทันที' : 'ชั้นเรียนนี้เปิดระบบคัดกรองสมาชิก กรุณารออาจารย์อนุมัติ' }}
              </div>
              <q-btn
                class="q-mt-lg full-width bg-gradient-primary text-white text-weight-bold q-py-sm shadow-1"
                unelevated
                style="border-radius: 12px"
                label="ไปที่ชั้นเรียนของฉัน"
                to="/s/classes"
              />
            </div>
          </q-card-section>
        </template>

        <q-card-section v-else-if="!loading" class="text-center q-pa-xl">
          <q-icon name="error_outline" size="56px" color="negative" />
          <div class="text-h6 text-weight-bold text-dark q-mt-md">ไม่พบข้อมูลชั้นเรียน</div>
          <div class="text-caption text-grey-7 q-mt-xs">ลิงก์เข้าร่วมไม่ถูกต้อง หรือชั้นเรียนนี้ถูกลบแล้ว</div>
          <q-btn outline color="primary" label="กลับไปหน้าหลัก" class="q-mt-md" to="/" />
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { classesApi } from 'src/api';
import { useAuthStore } from 'stores/auth';
import type { ClassItem } from 'src/types';

const props = defineProps<{ classId?: string }>();
const route = useRoute();
const auth = useAuthStore();
const classId = props.classId ?? (route.params.classId as string);

const info = ref<ClassItem | null>(null);
const loading = ref(true);
const joining = ref(false);
const code = ref('');
const result = ref<{ status: 'ACTIVE' | 'PENDING' } | null>(null);

onMounted(async () => {
  try {
    info.value = await classesApi.joinInfo(classId);
  } catch {
    info.value = null;
  } finally {
    loading.value = false;
  }
});

async function submit() {
  joining.value = true;
  try {
    result.value = await classesApi.join(classId, code.value.toUpperCase());
  } catch {
    /* interceptor */
  } finally {
    joining.value = false;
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
  max-width: 440px;
}

.join-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.banner-icon-wrap {
  width: 60px;
  height: 60px;
  border-radius: var(--radius-control, 12px);
}

.course-pill {
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 10px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  display: inline-block;
}

.teacher-box {
  background: #f8fafc;
  border-radius: var(--radius-control, 12px);
  border: 1px solid #e2e8f0;
}

.letter-spacing-lg {
  letter-spacing: 0.3em;
}

.result-icon-wrap {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-control, 12px);
}
</style>
