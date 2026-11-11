<template>
  <div class="q-mt-md">
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && rows.length === 0" class="text-center text-grey q-pa-lg">ยังไม่มีข้อสอบ</div>
    <q-list bordered separator class="rounded-borders bg-white">
      <q-item v-for="e in rows" :key="e.id" clickable :to="linkFor(e)">
        <q-item-section avatar><q-icon name="quiz" :color="e.antiCheat ? 'red' : 'primary'" /></q-item-section>
        <q-item-section>
          <q-item-label>{{ e.title }} <q-badge v-if="e.antiCheat" color="red" class="q-ml-xs">มีระบบป้องกันการออกจากหน้าสอบ</q-badge></q-item-label>
          <q-item-label caption>
            {{ e._count?.questions ?? 0 }} ข้อ · {{ e.totalPoints }} คะแนน · {{ e.durationMin ? `${e.durationMin} นาที` : 'ไม่จับเวลา' }}
            · {{ windowText(e) }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <q-chip v-if="e.myAttempt" dense :color="attemptStatusMeta[e.myAttempt.status].color" text-color="white">
            {{ attemptStatusMeta[e.myAttempt.status].label }}<span v-if="e.myAttempt.totalScore != null && e.showResult"> · {{ e.myAttempt.totalScore }}/{{ e.totalPoints }}</span>
          </q-chip>
          <q-chip v-else-if="isOpen(e)" dense color="primary" text-color="white" icon="play_arrow">เริ่มสอบ</q-chip>
          <q-chip v-else dense color="grey-3">{{ isBefore(e) ? 'ยังไม่เปิด' : 'ปิดแล้ว' }}</q-chip>
        </q-item-section>
      </q-item>
    </q-list>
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
const windowText = (e: Exam) => (e.openAt || e.closeAt ? `เปิด ${fmtDate(e.openAt)} – ปิด ${fmtDate(e.closeAt)}` : 'เปิดตลอด');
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
