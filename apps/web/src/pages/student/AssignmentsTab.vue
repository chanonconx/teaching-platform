<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-subtitle1 text-weight-bold text-dark">งานและแบบฝึกหัด ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">ส่งการบ้าน ตรวจสอบสถานะ และดูคะแนนที่ได้รับ</div>
      </div>
    </div>

    <q-inner-loading :showing="loading" />

    <div v-if="!loading && rows.length === 0" class="text-center q-pa-xl empty-box">
      <q-icon name="task" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">ยังไม่มีงานที่มอบหมาย</div>
      <div class="text-caption text-grey">อาจารย์ยังไม่ได้มอบหมายงานในขณะนี้</div>
    </div>

    <div v-else class="q-gutter-y-sm">
      <q-card
        v-for="a in rows"
        :key="a.id"
        class="assignment-row-card card-hover cursor-pointer"
        @click="$router.push(linkFor(a))"
      >
        <div class="row items-center q-pa-md justify-between" style="gap: 12px">
          <div class="row items-center col-12 col-md no-wrap" style="min-width: 0">
            <div
              :class="['icon-bubble q-mr-md flex flex-center', a.type === 'CODE' ? 'bg-purple-1 text-accent' : 'bg-teal-1 text-teal-8']"
            >
              <q-icon :name="a.type === 'CODE' ? 'code' : 'assignment'" size="24px" />
            </div>

            <div class="ellipsis col">
              <div class="row items-center no-wrap ellipsis">
                <span class="text-subtitle1 text-weight-bold text-dark ellipsis">{{ a.title }}</span>
                <q-badge v-if="a.type === 'CODE'" color="purple-1" text-color="purple-9" class="q-ml-sm badge-pill">
                  เขียนโค้ด
                </q-badge>
              </div>
              <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
                <span><q-icon name="event" size="14px" class="q-mr-xs" /> กำหนดส่ง {{ fmtDate(a.dueAt) }}</span>
                <span>·</span>
                <span>คะแนนเต็ม {{ a.maxScore }}</span>
                <span v-if="isPastDue(a.dueAt) && !a.allowLate && status(a) === 'NOT_SUBMITTED'" class="text-negative text-weight-medium"> · ปิดรับแล้ว</span>
                <span v-else-if="isPastDue(a.dueAt) && status(a) === 'NOT_SUBMITTED'" class="text-amber-9 text-weight-medium"> · เลยกำหนดส่ง (หัก {{ a.latePenaltyPct }}%)</span>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-auto row items-center justify-between justify-md-end" style="gap: 8px">
            <StatusChip
              :status="status(a)"
              :extra="a.mySubmission?.finalScore != null ? fmtScore(a.mySubmission.finalScore, a.maxScore) : undefined"
            />
            <q-icon name="chevron_right" size="20px" color="grey-5" />
          </div>
        </div>
      </q-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { assignmentsApi } from 'src/api';
import { fmtDate, fmtScore, isPastDue } from 'src/composables/useFormat';
import type { Assignment, SubmissionStatus } from 'src/types';
import StatusChip from 'components/StatusChip.vue';

const props = defineProps<{ classId: string }>();
const rows = ref<Assignment[]>([]);
const loading = ref(true);

const status = (a: Assignment): SubmissionStatus => a.mySubmission?.status ?? 'NOT_SUBMITTED';
const linkFor = (a: Assignment) =>
  a.type === 'CODE' && a.codeProblem?.id
    ? { name: 's-code', params: { pid: a.codeProblem.id } }
    : { name: 's-assignment', params: { aid: a.id } };

onMounted(async () => {
  try {
    rows.value = await assignmentsApi.list(props.classId);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped lang="scss">
.assignment-row-card {
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.icon-bubble {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  flex-shrink: 0;
}

.empty-box {
  background: #ffffff;
  border-radius: 16px;
  border: 1px dashed #cbd5e1;
}
</style>
