<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!data" />
    <template v-if="data">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el :label="data.exam.title" :to="{ name: 't-exam-monitor', params: { eid } }" />
        <q-breadcrumbs-el label="ตรวจข้อสอบ" />
      </q-breadcrumbs>
      <div class="text-h5 q-mb-md">ตรวจข้อสอบ: {{ data.exam.title }}</div>

      <div class="row q-col-gutter-md">
        <div class="col-12 col-md-4">
          <q-list bordered separator class="rounded-borders bg-white">
            <q-item v-for="r in submitted" :key="r.student.id" clickable :active="selected?.studentId === r.student.id" active-class="bg-blue-1" @click="select(r.attempt!.id)">
              <q-item-section>
                <q-item-label>{{ r.student.firstName }} {{ r.student.lastName }}</q-item-label>
                <q-item-label caption>{{ r.student.studentId }} · ครั้งที่ {{ r.attempt!.attemptNo }}</q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-chip dense :color="attemptStatusMeta[r.attempt!.status as AttemptStatus].color" text-color="white">
                  {{ r.attempt!.status === 'SUBMITTED' ? 'รอตรวจ' : attemptStatusMeta[r.attempt!.status as AttemptStatus].label }} · {{ r.attempt!.totalScore ?? '-' }}
                </q-chip>
              </q-item-section>
            </q-item>
            <q-item v-if="submitted.length === 0"><q-item-section class="text-grey">ยังไม่มีผู้ส่งข้อสอบ</q-item-section></q-item>
          </q-list>
        </div>
        <div class="col-12 col-md-8">
          <template v-if="selected">
            <div class="row items-center q-mb-sm">
              <div class="text-subtitle1">{{ selected.student?.firstName }} {{ selected.student?.lastName }}</div>
              <q-space />
              <div>รวม <b>{{ selected.totalScore ?? '-' }}</b> / {{ data.exam.totalPoints }} (อัตโนมัติ {{ selected.autoScore ?? 0 }} + ตรวจเอง {{ selected.manualScore ?? 0 }})</div>
            </div>
            <AttemptReview :attempt="selected" gradable :saving="savingQ" @grade="grade" @view-code="viewCode" />
          </template>
          <div v-else class="text-grey text-center q-pa-lg">เลือกนิสิตจากรายการ</div>
        </div>
      </div>

      <q-dialog v-model="codeDialog">
        <q-card style="width: 800px; max-width: 95vw">
          <q-card-section class="text-h6">โค้ดที่ส่ง</q-card-section>
          <q-card-section v-if="codeSub">
            <CodeResultsPanel :sub="codeSub" class="q-mb-sm" />
            <CodeEditor :model-value="codeSub.sourceCode" :language="codeSub.language" readonly height="300px" />
          </q-card-section>
          <q-card-actions align="right"><q-btn flat label="ปิด" v-close-popup /></q-card-actions>
        </q-card>
      </q-dialog>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { codeApi, examsApi } from 'src/api';
import { attemptStatusMeta } from 'src/composables/useFormat';
import type { AttemptStatus, CodeSubmission, ExamAttempt } from 'src/types';
import AttemptReview from 'components/AttemptReview.vue';
import CodeResultsPanel from 'components/CodeResultsPanel.vue';
import CodeEditor from 'components/CodeEditor.vue';

const props = defineProps<{ eid: string }>();
const $q = useQuasar();
const data = ref<{ exam: any; rows: any[] } | null>(null);
const selected = ref<ExamAttempt | null>(null);
const savingQ = ref<string | null>(null);
const codeDialog = ref(false);
const codeSub = ref<CodeSubmission | null>(null);

const submitted = computed(() => (data.value?.rows ?? []).filter((r) => r.attempt && ['SUBMITTED', 'GRADED', 'CLOSED'].includes(r.attempt.status)));

async function load() {
  data.value = await examsApi.attempts(props.eid);
}
async function select(attemptId: string) {
  selected.value = await examsApi.attempt(attemptId);
}
async function grade(questionId: string, score: number, feedback: string) {
  if (!selected.value) return;
  savingQ.value = questionId;
  try {
    await examsApi.gradeAnswer(selected.value.id, questionId, { score, feedback });
    $q.notify({ type: 'positive', message: 'บันทึกแล้ว' });
    await Promise.all([select(selected.value.id), load()]);
  } finally {
    savingQ.value = null;
  }
}
async function viewCode(id: string) {
  codeSub.value = await codeApi.submission(id);
  codeDialog.value = true;
}
onMounted(load);
</script>
