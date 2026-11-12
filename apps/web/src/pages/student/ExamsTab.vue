<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-subtitle1 text-weight-bold text-dark">ชุดแบบทดสอบและข้อสอบ ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">ทำแบบทดสอบตามช่วงเวลาที่กำหนด และตรวจดูผลคะแนน</div>
      </div>
    </div>

    <q-inner-loading :showing="loading" />

    <div v-if="!loading && rows.length === 0" class="text-center q-pa-xl empty-box">
      <q-icon name="quiz" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">ยังไม่มีข้อสอบในขณะนี้</div>
      <div class="text-caption text-grey">อาจารย์ยังไม่ได้เปิดการสอบในชั้นเรียนนี้</div>
    </div>

    <div v-else class="q-gutter-y-sm">
      <q-card
        v-for="e in rows"
        :key="e.id"
        class="exam-row-card card-hover cursor-pointer"
        @click="$router.push(linkFor(e))"
      >
        <div class="row items-center q-pa-md justify-between" style="gap: 12px">
          <div class="row items-center col-12 col-md no-wrap" style="min-width: 0">
            <div
              :class="['icon-bubble q-mr-md flex flex-center', e.antiCheat ? 'bg-red-1 text-negative' : 'bg-teal-1 text-teal-8']"
            >
              <q-icon :name="e.antiCheat ? 'security' : 'quiz'" size="24px" />
            </div>

            <div class="ellipsis col">
              <div class="row items-center no-wrap ellipsis">
                <span class="text-subtitle1 text-weight-bold text-dark ellipsis">{{ e.title }}</span>
                <q-badge
                  v-if="e.antiCheat"
                  color="red-1"
                  text-color="red-9"
                  class="q-ml-sm badge-pill"
                  style="border: 1px solid rgba(239, 68, 68, 0.3)"
                >
                  <q-icon name="shield" size="12px" class="q-mr-xs" /> ตรวจจับการสลับหน้าต่าง (Anti-Cheat)
                </q-badge>
              </div>
              <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
                <span>{{ e._count?.questions ?? 0 }} ข้อ</span>
                <span>·</span>
                <span>เต็ม {{ e.totalPoints }} คะแนน</span>
                <span>·</span>
                <span><q-icon name="timer" size="14px" class="q-mr-xs" /> {{ e.durationMin ? `${e.durationMin} นาที` : 'ไม่จำกัดเวลา' }}</span>
                <span>·</span>
                <span>{{ windowText(e) }}</span>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-auto row items-center justify-between justify-md-end" style="gap: 8px">
            <q-chip
              v-if="e.myAttempt"
              dense
              rounded
              :color="attemptStatusMeta[e.myAttempt.status].color"
              text-color="white"
              class="text-weight-bold q-px-sm"
            >
              {{ attemptStatusMeta[e.myAttempt.status].label }}
              <span v-if="e.myAttempt.totalScore != null && e.showResult"> · {{ e.myAttempt.totalScore }}/{{ e.totalPoints }}</span>
            </q-chip>
            <q-btn
              v-else-if="isOpen(e)"
              unelevated
              class="bg-gradient-teal text-white text-weight-bold q-px-sm"
              icon="play_arrow"
              label="เริ่มทำข้อสอบ"
              dense
            />
            <q-chip v-else dense rounded color="grey-3" text-color="grey-8">
              {{ isBefore(e) ? 'ยังไม่เปิดสอบ' : 'ปิดการสอบแล้ว' }}
            </q-chip>
            <q-icon name="chevron_right" size="20px" color="grey-5" />
          </div>
        </div>
      </q-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { examsApi } from 'src/api';
import { attemptStatusMeta, fmtDate } from 'src/composables/useFormat';
import type { Exam } from 'src/types';

const props = defineProps<{ classId: string }>();
const rows = ref<Exam[]>([]);
const loading = ref(true);

const isBefore = (e: Exam) => !!e.openAt && new Date(e.openAt).getTime() > Date.now();
const isAfter = (e: Exam) => !!e.closeAt && new Date(e.closeAt).getTime() <= Date.now();
const isOpen = (e: Exam) => !isBefore(e) && !isAfter(e);
const windowText = (e: Exam) =>
  e.openAt || e.closeAt ? `เปิด ${fmtDate(e.openAt)} – ปิด ${fmtDate(e.closeAt)}` : 'เปิดตลอดเวลา';

const linkFor = (e: Exam) => {
  const a = e.myAttempt;
  if (a && (a.status === 'IN_PROGRESS' || a.status === 'LOCKED')) return { name: 's-attempt', params: { id: a.id } };
  if (a) return { name: 's-attempt-result', params: { id: a.id } };
  return { name: 's-exam', params: { eid: e.id } };
};

onMounted(async () => {
  try {
    rows.value = await examsApi.list(props.classId);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped lang="scss">
.exam-row-card {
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
