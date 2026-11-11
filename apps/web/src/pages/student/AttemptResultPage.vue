<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!attempt" />
    <template v-if="attempt">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 's-classes' }" />
        <q-breadcrumbs-el label="ข้อสอบ" :to="{ name: 's-class', params: { id: attempt.exam!.classId }, query: { tab: 'exams' } }" />
        <q-breadcrumbs-el :label="attempt.exam!.title" />
      </q-breadcrumbs>

      <q-card flat bordered class="q-mb-md">
        <q-card-section class="row items-center">
          <div>
            <div class="text-h5">{{ attempt.exam!.title }}</div>
            <div class="text-caption text-grey">ส่งเมื่อ {{ fmtDate(attempt.submittedAt) }} · ครั้งที่ {{ attempt.attemptNo }}</div>
          </div>
          <q-space />
          <q-chip :color="attemptStatusMeta[attempt.status].color" text-color="white">{{ statusText }}</q-chip>
        </q-card-section>
        <q-card-section v-if="attempt.exam!.showResult" class="row q-col-gutter-md">
          <div class="col-4"><div class="text-caption text-grey">คะแนนรวม</div><div class="text-h4 text-primary">{{ attempt.totalScore ?? '-' }}<span class="text-h6 text-grey">/{{ attempt.totalPoints }}</span></div></div>
          <div class="col-4"><div class="text-caption text-grey">ตรวจอัตโนมัติ</div><div class="text-h6">{{ attempt.autoScore ?? '-' }}</div></div>
          <div class="col-4"><div class="text-caption text-grey">ตรวจโดยอาจารย์</div><div class="text-h6">{{ attempt.status === 'SUBMITTED' ? 'รอตรวจ' : (attempt.manualScore ?? 0) }}</div></div>
        </q-card-section>
        <q-card-section v-else class="text-grey">อาจารย์ยังไม่เปิดให้ดูผลคะแนน</q-card-section>
        <q-card-section v-if="attempt.violations?.length" class="q-pt-none">
          <q-banner class="bg-orange-1" dense rounded>
            <template #avatar><q-icon name="warning" color="orange" /></template>
            ระบบบันทึกว่าคุณออกจากหน้าสอบ {{ attempt.violations.length }} ครั้ง
          </q-banner>
        </q-card-section>
      </q-card>

      <AttemptReview v-if="attempt.exam!.showResult && attempt.status !== 'IN_PROGRESS'" :attempt="attempt" />
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { examsApi } from 'src/api';
import { attemptStatusMeta, fmtDate } from 'src/composables/useFormat';
import type { ExamAttempt } from 'src/types';
import AttemptReview from 'components/AttemptReview.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const attempt = ref<ExamAttempt | null>(null);
const statusText = computed(() => {
  const s = attempt.value?.status;
  if (s === 'SUBMITTED') return 'ส่งแล้ว · รออาจารย์ตรวจอัตนัย';
  if (s === 'CLOSED') return 'อาจารย์ปิดการสอบ';
  return s ? attemptStatusMeta[s].label : '';
});
onMounted(async () => {
  attempt.value = await examsApi.attempt(props.id);
  if (['IN_PROGRESS', 'LOCKED'].includes(attempt.value.status)) await router.replace({ name: 's-attempt', params: { id: props.id } });
});
</script>
