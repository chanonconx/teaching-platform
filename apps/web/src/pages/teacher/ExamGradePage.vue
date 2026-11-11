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
            <div class="student-scroll-list">
              <div v-if="submitted.length === 0" class="text-grey text-center q-pa-md">
                ยังไม่มีผู้ส่งข้อสอบ
              </div>
              <div
                v-for="r in submitted"
                :key="r.student.id"
                :class="['student-item row items-center no-wrap cursor-pointer', selected?.id === r.attempt!.id ? 'student-item-active' : '']"
                @click="select(r.attempt!.id)"
              >
                <!-- Avatar -->
                <div class="student-avatar-box flex flex-center">
                  {{ (r.student.firstName?.[0] ?? 'น').toUpperCase() }}
                </div>

                <!-- Info -->
                <div class="student-info-col col q-ml-sm ellipsis">
                  <div class="student-name ellipsis">{{ r.student.firstName }} {{ r.student.lastName }}</div>
                  <div class="student-id font-mono">{{ r.student.studentId }} · ครั้งที่ {{ r.attempt!.attemptNo }}</div>
                </div>

                <!-- Status Chip -->
                <div class="student-chip-col q-ml-sm">
                  <q-chip
                    dense
                    :color="attemptStatusMeta[r.attempt!.status as AttemptStatus].color"
                    text-color="white"
                    class="text-weight-bold q-px-sm"
                    style="border-radius: var(--radius-badge); margin: 0"
                  >
                    {{ r.attempt!.status === 'SUBMITTED' ? 'รอตรวจ' : attemptStatusMeta[r.attempt!.status as AttemptStatus].label }} · {{ r.attempt!.totalScore ?? '-' }}
                  </q-chip>
                </div>
              </div>
            </div>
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

@media (max-width: 600px) {
  .card-header-panel,
  .card-body-section {
    padding: 12px 14px !important;
  }
}

.student-scroll-list {
  padding: 16px 20px 20px;
  max-height: 600px;
  overflow-y: auto;

  @media (max-width: 768px) {
    max-height: 250px !important;
    padding: 10px 14px 14px !important;
  }
}

.student-item {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  margin-bottom: 8px;
  border-radius: var(--radius-control, 12px);
  background: #ffffff;
  border: 1px solid #e2e8f0;
  transition: all 0.15s ease-in-out;
  min-height: 52px;
  box-sizing: border-box;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background: #f8fafc;
    border-color: #cbd5e1;
  }

  &.student-item-active {
    background: #eef2ff !important;
    border-color: #818cf8 !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);

    .student-avatar-box {
      background: #4f46e5;
      color: #ffffff;
    }

    .student-name {
      color: #3730a3 !important;
      font-weight: 700;
    }
  }
}

.student-avatar-box {
  width: 34px;
  height: 34px;
  min-width: 34px;
  border-radius: 50%;
  background: #e0e7ff;
  color: #4338ca;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
}

.student-info-col {
  min-width: 0;
}

.student-name {
  font-size: 13.5px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.25;
}

.student-id {
  font-size: 11.5px;
  color: #64748b;
  line-height: 1.2;
  margin-top: 2px;
}

.student-chip-col {
  flex-shrink: 0;
}

.font-mono {
  font-family: 'JetBrains Mono', monospace;
}
</style>
