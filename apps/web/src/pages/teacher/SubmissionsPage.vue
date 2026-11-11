<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!assignment" />
    <template v-if="assignment">
      <!-- Breadcrumbs -->
      <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
        <template #separator>
          <q-icon size="14px" name="chevron_right" color="grey-5" />
        </template>
        <q-breadcrumbs-el label="ชั้นเรียน" icon="school" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el
          label="งานและการบ้าน"
          icon="assignment"
          :to="{ name: 't-class', params: { id: assignment.classId }, query: { tab: 'assignments' } }"
        />
        <q-breadcrumbs-el :label="assignment.title" class="text-weight-bold text-dark" />
      </q-breadcrumbs>

      <!-- Assignment Header Card -->
      <div class="header-card q-mb-md shadow-1">
        <div class="row items-center justify-between">
          <div class="col-12 col-md-7">
            <div class="row items-center q-gutter-x-sm">
              <span class="text-h5 text-weight-bold text-dark">{{ assignment.title }}</span>
              <q-badge v-if="assignment.type === 'CODE'" color="purple-1" text-color="purple-9" class="q-px-sm q-py-xs badge-pill" style="border: 1px solid rgba(168, 85, 247, 0.3)">
                <q-icon name="code" size="14px" class="q-mr-xs" /> โจทย์เขียนโปรแกรม
              </q-badge>
              <q-badge v-else color="indigo-1" text-color="indigo-9" class="q-px-sm q-py-xs badge-pill" style="border: 1px solid rgba(99, 102, 241, 0.3)">
                <q-icon name="description" size="14px" class="q-mr-xs" /> ส่งไฟล์ / ข้อความ
              </q-badge>
            </div>
            <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm flex-wrap">
              <span class="row items-center">
                <q-icon name="event" size="14px" class="q-mr-xs text-grey-6" />
                กำหนดส่ง: {{ fmtDate(assignment.dueAt) }}
              </span>
              <span>·</span>
              <span class="row items-center">
                <q-icon name="stars" size="14px" class="q-mr-xs text-amber-8" />
                คะแนนเต็ม: {{ assignment.maxScore }} คะแนน
              </span>
              <span>·</span>
              <span :class="assignment.allowLate ? 'text-amber-9 font-medium' : 'text-grey-6'">
                {{ assignment.allowLate ? `หักส่งช้า ${assignment.latePenaltyPct}%` : 'ไม่รับงานส่งช้า' }}
              </span>
            </div>
          </div>

          <div class="col-12 col-md-5 row items-center justify-start justify-md-end q-gutter-sm q-mt-sm q-mt-md-none">
            <div class="toggle-segmented">
              <q-btn-toggle
                v-model="view"
                dense
                unelevated
                no-caps
                toggle-color="primary"
                color="grey-2"
                text-color="grey-8"
                :options="[
                  { label: 'ตามงาน', value: 'assignment', icon: 'assignment' },
                  { label: 'ตามนิสิต', value: 'student', icon: 'person' },
                ]"
              />
            </div>
            <q-btn
              outline
              color="grey-8"
              icon="edit"
              label="แก้ไขงาน"
              class="text-weight-bold"
              :to="{ name: 't-assignment-edit', params: { aid: assignment.id } }"
            />
          </div>
        </div>
      </div>

      <!-- 4 KPI Stat Cards -->
      <div class="row q-col-gutter-md q-mb-md">
        <div class="col-6 col-sm-3" v-for="s in summary" :key="s.label">
          <q-card class="stat-bubble-card shadow-1">
            <div class="stat-card-inner row items-center no-wrap">
              <div :class="['stat-icon-bubble q-mr-md flex flex-center', s.bg, s.textClass]">
                <q-icon :name="s.icon" size="24px" />
              </div>
              <div>
                <div class="text-caption text-weight-medium text-grey-7">{{ s.label }}</div>
                <div class="text-h5 text-weight-bolder text-dark">
                  {{ s.value }} <span class="text-caption text-grey font-normal">คน</span>
                </div>
              </div>
            </div>
          </q-card>
        </div>
      </div>

      <!-- Main Grading Layout: 2 Columns with Equal 20px Padding -->
      <div class="row q-col-gutter-md">
        <!-- รายการนิสิต (ซ้าย) -->
        <div class="col-12 col-md-4 col-lg-4">
          <q-card class="student-list-card shadow-1 overflow-hidden">
            <!-- Header (Height: 72px, Padding: 16px 20px) -->
            <div class="card-header-panel row items-center justify-between">
              <div class="text-subtitle2 text-weight-bold text-dark row items-center">
                <q-icon name="people" size="20px" class="q-mr-xs text-primary" />
                รายชื่อนิสิต ({{ filteredRows.length }}/{{ rows.length }} คน)
              </div>
            </div>

            <!-- Search box (Padding: 16px 20px) -->
            <div class="card-search-wrap border-bottom">
              <q-input
                v-model="search"
                dense
                outlined
                placeholder="ค้นหาชื่อหรือรหัสนิสิต..."
                clearable
              >
                <template #prepend><q-icon name="search" size="18px" color="grey-6" /></template>
              </q-input>
            </div>

            <!-- List of students (Padding: 16px 20px, Perfectly Aligned with Search Box) -->
            <div class="student-scroll-list">
              <div v-if="filteredRows.length === 0" class="text-center text-grey q-pa-lg">
                ไม่พบนิสิตที่ตรงกับการค้นหา
              </div>
              <div
                v-for="r in filteredRows"
                :key="r.student.id"
                :class="['student-item row items-center no-wrap cursor-pointer', selected?.student.id === r.student.id ? 'student-item-active' : '']"
                @click="select(r)"
              >
                <!-- Avatar -->
                <div class="student-avatar-box flex flex-center">
                  {{ (r.student.firstName?.[0] ?? 'น').toUpperCase() }}
                </div>

                <!-- Info -->
                <div class="student-info-col col q-ml-sm ellipsis">
                  <div class="student-name ellipsis">
                    {{ r.student.firstName }} {{ r.student.lastName }}
                  </div>
                  <div class="student-id font-mono">
                    {{ r.student.studentId || 'ไม่มีรหัส' }}
                  </div>
                </div>

                <!-- Status Chip -->
                <div class="student-chip-col q-ml-sm">
                  <StatusChip
                    :status="r.submission.status"
                    :extra="r.submission.finalScore != null ? fmtScore(r.submission.finalScore, assignment.maxScore) : undefined"
                  />
                </div>
              </div>
            </div>
          </q-card>
        </div>

        <!-- รายละเอียดและการตรวจงาน (ขวา) -->
        <div class="col-12 col-md-8 col-lg-8">
          <q-card v-if="selected" class="review-card shadow-1 overflow-hidden">
            <!-- Review Card Header (Height: 72px, Padding: 16px 20px) -->
            <div class="card-header-panel row items-center justify-between">
              <div class="row items-center no-wrap">
                <q-avatar size="40px" class="bg-indigo-1 text-primary text-weight-bold q-mr-md shadow-xs">
                  {{ (selected.student.firstName?.[0] ?? 'น').toUpperCase() }}
                </q-avatar>
                <div>
                  <div class="text-subtitle1 text-weight-bold text-dark row items-center">
                    {{ selected.student.firstName }} {{ selected.student.lastName }}
                    <span class="text-caption text-grey-7 q-ml-sm font-mono">
                      ({{ selected.student.studentId || 'ไม่มีรหัส' }})
                    </span>
                  </div>
                  <div v-if="selected.submission.submittedAt" class="text-caption text-grey-7 q-mt-xs row items-center">
                    <q-icon name="schedule" size="14px" class="q-mr-xs text-grey-5" />
                    ส่งเมื่อ {{ fmtDate(selected.submission.submittedAt) }}
                    <span v-if="selected.submission.isLate" class="text-amber-9 text-weight-bold q-ml-xs">(ส่งช้า)</span>
                  </div>
                </div>
              </div>

              <StatusChip :status="selected.submission.status" />
            </div>

            <!-- Body: Submission Content -->
            <template v-if="selected.submission.status !== 'NOT_SUBMITTED'">
              <!-- Code Problem View -->
              <div v-if="assignment.type === 'CODE' && assignment.codeProblem?.id" class="card-body-section">
                <div class="text-subtitle2 text-weight-bold text-dark q-mb-sm row items-center">
                  <q-icon name="code" size="20px" class="q-mr-xs text-primary" />
                  โค้ดและผลการทดสอบอัตโนมัติ (Judge0)
                </div>
                <CodeSubmissionViewer
                  :problem-id="assignment.codeProblem.id"
                  :student-id="selected.student.id"
                  @scored="load"
                />
              </div>

              <!-- Standard Assignment Submission Content (Padding: 20px) -->
              <div v-else class="card-body-section">
                <!-- Text Message -->
                <div v-if="selected.submission.text" class="q-mb-md">
                  <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ข้อความจากนิสิต:</div>
                  <div class="student-message-box">
                    <div class="text-body2 text-dark" style="white-space: pre-wrap">
                      {{ selected.submission.text }}
                    </div>
                  </div>
                </div>

                <!-- Attached Files -->
                <div>
                  <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ไฟล์แนบจากนิสิต:</div>
                  <FileList :files="selected.submission.files ?? []" empty-text="ไม่มีไฟล์แนบในการส่งนี้" />
                </div>
              </div>

              <q-separator />

              <!-- Grading Section (Padding: 20px, Perfectly Aligned) -->
              <div v-if="assignment.type !== 'CODE'" class="card-body-section bg-grey-0">
                <div class="text-subtitle2 text-weight-bold text-dark q-mb-md row items-center">
                  <q-icon name="fact_check" size="20px" color="primary" class="q-mr-xs" />
                  การตรวจและประเมินผลคะแนน
                </div>

                <div class="row q-col-gutter-md items-center q-mb-md">
                  <div class="col-12 col-sm-5">
                    <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">คะแนนที่ได้ *</div>
                    <q-input
                      v-model.number="grade.score"
                      type="number"
                      outlined
                      dense
                      :max="assignment.maxScore"
                      min="0"
                      step="0.5"
                      class="bg-white"
                    >
                      <template #append>
                        <span class="text-caption text-grey-7">/ {{ assignment.maxScore }}</span>
                      </template>
                    </q-input>
                  </div>

                  <div class="col-12 col-sm-7" v-if="selected.submission.isLate && assignment.latePenaltyPct">
                    <div class="late-penalty-pill row items-center">
                      <q-icon name="warning" color="amber-9" size="18px" class="q-mr-xs" />
                      <span class="text-caption text-amber-10">
                        ส่งช้า หัก {{ assignment.latePenaltyPct }}% → ได้จริง <b>{{ previewFinal }}</b> คะแนน
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ความคิดเห็น / ข้อเสนอแนะถึงนิสิต</div>
                  <q-input
                    v-model="grade.feedback"
                    placeholder="เขียนข้อเสนอแนะหรือคำแนะนำสำหรับนิสิต..."
                    type="textarea"
                    outlined
                    dense
                    rows="3"
                    autogrow
                    class="bg-white"
                  />
                </div>

                <div class="row items-center q-gutter-sm q-mt-md">
                  <q-btn
                    color="primary"
                    unelevated
                    icon="check"
                    label="บันทึกคะแนน"
                    class="text-weight-bold q-px-lg shadow-1 col-12 col-sm-auto"
                    :loading="saving"
                    @click="doGrade"
                  />
                  <q-btn
                    outline
                    color="purple-8"
                    icon="undo"
                    label="ส่งคืนให้แก้ไข"
                    class="text-weight-bold q-px-md col-12 col-sm-auto"
                    :loading="saving"
                    @click="doReturn"
                  />
                </div>
              </div>
            </template>

            <!-- Case: Not submitted yet -->
            <div v-else class="text-center q-pa-xl text-grey-6">
              <q-icon name="pending_actions" size="48px" color="grey-4" />
              <div class="text-subtitle1 text-weight-medium text-grey-7 q-mt-sm">นิสิตยังไม่ได้ส่งงานนี้</div>
              <div class="text-caption text-grey-5">เมื่อนิสิตส่งงานแล้ว ข้อมูลและไฟล์จะแสดงในส่วนนี้</div>
            </div>
          </q-card>

          <!-- Empty state when no student selected -->
          <div v-else class="empty-selection-card text-center q-pa-xl shadow-1">
            <q-icon name="touch_app" size="48px" color="grey-4" />
            <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">เลือกนิสิตจากรายการด้านซ้าย</div>
            <div class="text-caption text-grey">คลิกเลือกชื่อนิสิตเพื่อดูไฟล์ที่ส่ง ตรวจสอบคำตอบ และให้คะแนน</div>
          </div>
        </div>
      </div>

      <!-- Modal: มุมมองตามนิสิต -->
      <q-dialog v-model="studentDialog">
        <q-card style="width: 640px; max-width: 95vw" class="overflow-hidden">
          <div class="bg-gradient-primary text-white q-pa-md row items-center">
            <q-icon name="person" size="22px" class="q-mr-sm" />
            <div class="text-subtitle1 text-weight-bold">
              ประวัติงานทั้งหมดของ {{ selected?.student.firstName }} {{ selected?.student.lastName }}
            </div>
            <q-space />
            <q-btn icon="close" flat round dense class="text-white" v-close-popup />
          </div>

          <div class="card-body-section">
            <q-list separator class="rounded-borders">
              <q-item v-for="r in byStudent" :key="r.assignment.id" class="q-py-md">
                <q-item-section>
                  <q-item-label class="text-weight-bold text-dark">{{ r.assignment.title }}</q-item-label>
                  <q-item-label caption class="text-grey-6">กำหนดส่ง: {{ fmtDate(r.assignment.dueAt) }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <StatusChip
                    :status="r.submission.status"
                    :extra="r.submission.finalScore != null ? fmtScore(r.submission.finalScore, r.assignment.maxScore) : undefined"
                  />
                </q-item-section>
                <q-item-section side>
                  <q-btn
                    flat
                    round
                    dense
                    color="primary"
                    icon="open_in_new"
                    :to="{ name: 't-submissions', params: { aid: r.assignment.id } }"
                  >
                    <q-tooltip>เปิดหน้างวดนี้</q-tooltip>
                  </q-btn>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
          <q-card-actions align="right" class="q-pa-md bg-grey-1">
            <q-btn flat label="ปิด" color="grey-7" v-close-popup />
          </q-card-actions>
        </q-card>
      </q-dialog>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { assignmentsApi, type StudentAssignmentRow, type SubmissionRow } from 'src/api';
import { fmtDate, fmtScore } from 'src/composables/useFormat';
import type { Assignment } from 'src/types';
import StatusChip from 'components/StatusChip.vue';
import FileList from 'components/FileList.vue';
import CodeSubmissionViewer from 'components/CodeSubmissionViewer.vue';

type Row = SubmissionRow;

const props = defineProps<{ aid: string }>();
const $q = useQuasar();
const assignment = ref<Assignment | null>(null);
const rows = ref<Row[]>([]);
const selected = ref<Row | null>(null);
const search = ref('');
const view = ref<'assignment' | 'student'>('assignment');
const studentDialog = ref(false);
const byStudent = ref<StudentAssignmentRow[]>([]);
const saving = ref(false);
const grade = reactive({ score: 0, feedback: '' });

const filteredRows = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return rows.value;
  return rows.value.filter((r) => {
    const name = `${r.student.firstName} ${r.student.lastName}`.toLowerCase();
    const sid = (r.student.studentId || '').toLowerCase();
    return name.includes(q) || sid.includes(q);
  });
});

const summary = computed(() => {
  const c = (s: string) => rows.value.filter((r) => r.submission.status === s).length;
  return [
    { label: 'ยังไม่ส่ง', value: c('NOT_SUBMITTED'), bg: 'bg-grey-1', icon: 'pending_actions', textClass: 'text-grey-7' },
    { label: 'ส่งแล้ว / ส่งช้า', value: c('SUBMITTED') + c('LATE'), bg: 'bg-blue-1', icon: 'mark_email_read', textClass: 'text-primary' },
    { label: 'ตรวจแล้ว', value: c('GRADED'), bg: 'bg-green-1', icon: 'task_alt', textClass: 'text-positive' },
    { label: 'ส่งคืนให้แก้', value: c('RETURNED'), bg: 'bg-purple-1', icon: 'assignment_return', textClass: 'text-purple-7' },
  ];
});

const previewFinal = computed(() => {
  if (!assignment.value || !selected.value) return '';
  const pct = selected.value.submission.isLate ? assignment.value.latePenaltyPct : 0;
  return (grade.score * (1 - pct / 100)).toFixed(2);
});

async function load() {
  assignment.value = await assignmentsApi.get(props.aid);
  rows.value = await assignmentsApi.submissions(props.aid);
  if (selected.value) {
    selected.value = rows.value.find((r) => r.student.id === selected.value!.student.id) ?? null;
  } else if (rows.value.length > 0) {
    select(rows.value[0]!);
  }
}

function select(r: Row) {
  selected.value = r;
  grade.score = r.submission.score ?? 0;
  grade.feedback = r.submission.feedback ?? '';
  if (view.value === 'student') void openByStudent(r);
}

async function openByStudent(r: Row) {
  byStudent.value = await assignmentsApi.byStudent(assignment.value!.classId, r.student.id);
  studentDialog.value = true;
}

watch(view, (v) => {
  if (v === 'student' && selected.value) void openByStudent(selected.value);
});

async function doGrade() {
  if (!selected.value?.submission.id) return;
  saving.value = true;
  try {
    await assignmentsApi.grade(selected.value.submission.id, { score: grade.score, feedback: grade.feedback });
    $q.notify({ type: 'positive', message: 'บันทึกคะแนนเรียบร้อยแล้ว' });
    await load();
  } finally {
    saving.value = false;
  }
}

async function doReturn() {
  if (!selected.value?.submission.id) return;
  saving.value = true;
  try {
    await assignmentsApi.returnSubmission(selected.value.submission.id, grade.feedback);
    $q.notify({ type: 'positive', message: 'ส่งคืนให้นิสิตแก้ไขเรียบร้อยแล้ว' });
    await load();
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped lang="scss">
.header-card {
  background: #ffffff;
  border-radius: var(--radius-card);
  border: 1px solid rgba(226, 232, 240, 0.9);
  padding: 20px;
}

.stat-bubble-card {
  background: #ffffff;
  border-radius: var(--radius-card);
  border: 1px solid rgba(226, 232, 240, 0.9);
  transition: transform 0.15s ease-in-out, box-shadow 0.15s ease-in-out;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.05);
  }
}

.stat-card-inner {
  padding: 16px 20px;
}

.stat-icon-bubble {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-control);
  flex-shrink: 0;
}

.student-list-card,
.review-card,
.empty-selection-card {
  background: #ffffff;
  border-radius: var(--radius-card);
  border: 1px solid rgba(226, 232, 240, 0.9);
}

// Consistent Card Header (Both Left & Right)
.card-header-panel {
  padding: 16px 20px;
  min-height: 72px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

// Left Card Search Container (Aligned to 20px)
.card-search-wrap {
  padding: 16px 20px;
}

// Right Card Content & Grading Sections (Consistent 20px padding)
.card-body-section {
  padding: 20px;
}

@media (max-width: 600px) {
  .card-header-panel,
  .card-search-wrap,
  .card-body-section {
    padding: 12px 14px !important;
  }

  .stat-card-inner {
    padding: 10px 12px !important;
  }

  .stat-icon-bubble {
    width: 36px !important;
    height: 36px !important;
    min-width: 36px !important;
    margin-right: 8px !important;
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

.student-message-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: var(--radius-control);
  padding: 14px 16px;
}

.late-penalty-pill {
  background: #fef3c7;
  border: 1px solid #fde68a;
  border-radius: var(--radius-badge);
  padding: 8px 12px;
}

.toggle-segmented {
  background: #f1f5f9;
  border-radius: var(--radius-control);
  padding: 3px;
}

.badge-pill {
  border-radius: var(--radius-badge);
  font-weight: 600;
}

.border-bottom {
  border-bottom: 1px solid #e2e8f0;
}

.font-mono {
  font-family: 'JetBrains Mono', monospace;
}
</style>