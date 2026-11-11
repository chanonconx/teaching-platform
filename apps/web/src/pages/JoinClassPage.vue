<template>
  <q-page class="flex flex-center bg-grey-1">
    <q-card style="width: 420px; max-width: 95vw">
      <q-card-section v-if="loading" class="text-center"><q-spinner color="primary" size="32px" /></q-card-section>
      <template v-else-if="info">
        <q-card-section>
          <div class="text-overline text-grey">เข้าร่วมชั้นเรียน</div>
          <div class="text-h6">{{ info.name }}</div>
          <div class="text-caption">{{ info.courseCode }} · ภาค {{ info.semester }}/{{ info.academicYear }}</div>
          <div class="text-caption text-grey">อาจารย์ {{ info.owner?.firstName }} {{ info.owner?.lastName }}</div>
        </q-card-section>
        <q-card-section v-if="!auth.isStudent">
          <q-banner class="bg-orange-1">บัญชีอาจารย์ไม่สามารถเข้าร่วมชั้นเรียนได้</q-banner>
        </q-card-section>
        <q-form v-else-if="!result" @submit="submit">
          <q-card-section>
            <q-input v-model="code" label="รหัสชั้นเรียน 6 ตัว" outlined autofocus maxlength="6" input-class="text-uppercase text-h6 text-center" :rules="[(v) => (v && v.length === 6) || 'รหัส 6 ตัวอักษร']" hint="กรอกรหัสที่อาจารย์แจ้งเพื่อยืนยัน" />
          </q-card-section>
          <q-card-actions class="q-px-md q-pb-md">
            <q-btn type="submit" color="primary" label="เข้าร่วม" :loading="joining" unelevated class="full-width" />
          </q-card-actions>
        </q-form>
        <q-card-section v-else class="text-center">
          <q-icon :name="result.status === 'ACTIVE' ? 'check_circle' : 'hourglass_top'" :color="result.status === 'ACTIVE' ? 'positive' : 'orange'" size="56px" />
          <div class="text-subtitle1 q-mt-sm">
            {{ result.status === 'ACTIVE' ? 'เข้าร่วมชั้นเรียนสำเร็จ' : 'ส่งคำขอแล้ว รออาจารย์อนุมัติ' }}
          </div>
          <q-btn class="q-mt-md" color="primary" unelevated label="ไปที่ชั้นเรียนของฉัน" to="/s/classes" />
        </q-card-section>
      </template>
      <q-card-section v-else class="text-center text-negative">ไม่พบชั้นเรียน</q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { classesApi } from 'src/api';
import { useAuthStore } from 'stores/auth';
import type { ClassItem } from 'src/types';

const props = defineProps<{ classId?: string }>();
import { useRoute } from 'vue-router';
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
