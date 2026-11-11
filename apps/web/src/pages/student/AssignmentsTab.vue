<template>
  <div class="q-mt-md">
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && rows.length === 0" class="text-center text-grey q-pa-lg">ยังไม่มีงาน</div>
    <q-list bordered separator class="rounded-borders bg-white">
      <q-item v-for="a in rows" :key="a.id" clickable :to="linkFor(a)">
        <q-item-section avatar>
          <q-icon :name="a.type === 'CODE' ? 'code' : 'assignment'" :color="a.type === 'CODE' ? 'deep-purple' : 'primary'" />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ a.title }}</q-item-label>
          <q-item-label caption>
            กำหนดส่ง {{ fmtDate(a.dueAt) }}
            <span v-if="isPastDue(a.dueAt) && !a.allowLate && status(a) === 'NOT_SUBMITTED'" class="text-negative"> · ปิดรับแล้ว</span>
            <span v-else-if="isPastDue(a.dueAt) && status(a) === 'NOT_SUBMITTED'" class="text-orange"> · เลยกำหนด (หัก {{ a.latePenaltyPct }}%)</span>
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <StatusChip :status="status(a)" :extra="a.mySubmission?.finalScore != null ? fmtScore(a.mySubmission.finalScore, a.maxScore) : undefined" />
        </q-item-section>
      </q-item>
    </q-list>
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
