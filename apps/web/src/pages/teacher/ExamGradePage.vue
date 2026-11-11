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
        <!-- รายชื่อผู้ส่งข้อสอบ -->
        <div class="col-12 col-md-4">
          <q-card class="form-card overflow-hidden shadow-1">
            <div class="card-header-panel row items-center border-bottom">
              <div class="text-subtitle2 text-weight-bold text-dark row items-center">
                <q-icon name="assignment_ind" size="20px" class="q-mr-xs text-primary" />
                ผู้ส่งข้อสอบ ({{ submitted.length }} คน)
              </div>
            </div>
            <q-list class="student-scroll-list">
              <q-item
                v-for="r in submitted"
                :key="r.student.id"
                clickable
                :active="selected?.studentId === r.student.id"
                active-class="bg-indigo-1"
                class="student-item"
                @click="select(r.attempt!.id)"
              >
                <q-item-section avatar style="min-width: 44px">
                  <q-avatar size="34px" class="bg-indigo-1 text-primary text-weight-bold">
                    {{ (r.student.firstName?.[0] ?? 'น').toUpperCase() }}
                  </q-avatar>
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-bold text-dark" style="font-size: 13.5px">{{ r.student.firstName }} {{ r.student.lastName }}</q-item-label>
                  <q-item-label caption class="text-grey-7 font-mono" style="font-size: 11.5px">{{ r.student.studentId }} · ครั้งที่ {{ r.attempt!.attemptNo }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-chip dense :color="attemptStatusMeta[r.attempt!.status as AttemptStatus].color" text-color="white" class="text-weight-bold q-px-sm" style="border-radius: var(--radius-badge)">
                    {{ r.attempt!.status === 'SUBMITTED' ? 'รอตรวจ' : attemptStatusMeta[r.attempt!.status as AttemptStatus].label }} · {{ r.attempt!.totalScore ?? '-' }}
                  </q-chip>
                </q-item-section>
              </q-item>
              <q-item v-if="submitted.length === 0"><q-item-section class="text-grey text-center q-pa-md">ยังไม่มีผู้ส่งข้อสอบ</q-item-section></q-item>
            </q-list>
          </q-card>
        </div>

        <!-- รายละเอียดข้อสอบและการให้คะแนน -->
        <div class="col-12 col-md-8">
          <template v-if="selected">
            <q-card class="form-card shadow-1 q-mb-md overflow-hidden">
              <div class="card-header-panel row items-center justify-between border-bottom">
                <div>
                  <div class="text-subtitle1 text-weight-bold text-dark">
                    {{ selected.student?.firstName }} {{ selected.student?.lastName }}
                  </div>
                  <div class="text-caption text-grey-7 q-mt-xs">
                    รหัสนิสิต: {{ selected.student?.studentId }} · ส่งเมื่อ {{ fmtDate(selected.submittedAt) }}
                  </div>
                </div>
                <div class="text-right">
                  <span class="text-caption text-grey-7">คะแนนรวม: </span>
                  <span class="text-h6 text-weight-bold text-primary">{{ selected.totalScore ?? '-' }}</span>
                  <span class="text-caption text-grey"> / {{ data.exam.totalPoints }}</span>
                  <div class="text-caption text-grey-6" style="font-size: 11px">
                    (ปรนัย {{ selected.autoScore ?? 0 }} + อัตนัย {{ selected.manualScore ?? 0 }})
                  </div>
                </div>
              </div>
              <div class="card-body-section">
                <AttemptReview :attempt="selected" gradable :saving="savingQ" @grade="grade" @view-code="viewCode" />
              </div>
            </q-card>
          </template>
          <div v-else class="text-grey text-center q-pa-xl form-card bg-white shadow-1">
            <q-icon name="touch_app" size="36px" color="grey-5" />
            <div class="text-body2 text-grey-7 q-mt-xs">เลือกนิสิตจากรายการด้านซ้ายเพื่อเริ่มตรวจคำตอบ</div>
          </div>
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
import { attemptStatusMeta, fmtDate } from 'src/composables/useFormat';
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

<style scoped lang="scss">
.card-header-panel {
  padding: 16px 20px;
  min-height: 72px;
  background: #f8fafc;
}

.card-body-section {
  padding: 20px;
}

.student-scroll-list {
  padding: 16px 20px 20px;
  max-height: 600px;
  overflow-y: auto;
}

.student-item {
  border-radius: var(--radius-control);
  transition: all 0.15s ease-in-out;
  border: 1px solid #f1f5f9;
  background: #f8fafc;
  padding: 8px 14px;
  min-height: 48px;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background: #f1f5f9;
    border-color: #cbd5e1;
  }

  &.student-item-active {
    background: #eef2ff !important;
    border-color: #c7d2fe !important;

    .text-dark {
      color: #3730a3 !important;
    }
  }
}

.font-mono {
  font-family: 'JetBrains Mono', monospace;
}
</style>
