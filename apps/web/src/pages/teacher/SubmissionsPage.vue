<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!assignment" />
    <template v-if="assignment">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el label="งาน" :to="{ name: 't-class', params: { id: assignment.classId }, query: { tab: 'assignments' } }" />
        <q-breadcrumbs-el :label="assignment.title" />
      </q-breadcrumbs>
      <div class="row items-center q-mb-md">
        <div>
          <div class="text-h5">{{ assignment.title }}</div>
          <div class="text-caption text-grey">กำหนดส่ง {{ fmtDate(assignment.dueAt) }} · เต็ม {{ assignment.maxScore }} · {{ assignment.allowLate ? `หักส่งช้า ${assignment.latePenaltyPct}%` : 'ไม่รับส่งช้า' }}</div>
        </div>
        <q-space />
        <q-btn-toggle v-model="view" dense unelevated toggle-color="primary" :options="[{ label: 'ตามงาน', value: 'assignment' }, { label: 'ตามนิสิต', value: 'student' }]" />
        <q-btn flat icon="edit" label="แก้ไขงาน" :to="{ name: 't-assignment-edit', params: { aid: assignment.id } }" class="q-ml-sm" />
      </div>

      <div class="row q-col-gutter-md q-mb-md">
        <div class="col-6 col-sm-3" v-for="s in summary" :key="s.label">
          <q-card class="stat-card">
            <q-card-section class="q-pa-md">
              <div class="text-caption text-grey-7">{{ s.label }}</div>
              <div class="text-h5 text-weight-bold" :class="`text-${s.color}`">{{ s.value }}</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="row q-col-gutter-md">
        <!-- รายการ -->
        <div class="col-12 col-md-5">
          <q-list bordered separator class="rounded-borders bg-white">
            <q-item v-for="r in rows" :key="r.student.id" clickable :active="selected?.student.id === r.student.id" active-class="bg-blue-1" @click="select(r)">
              <q-item-section>
                <q-item-label>{{ r.student.firstName }} {{ r.student.lastName }}</q-item-label>
                <q-item-label caption>{{ r.student.studentId }}</q-item-label>
              </q-item-section>
              <q-item-section side>
                <StatusChip :status="r.submission.status" :extra="r.submission.finalScore != null ? fmtScore(r.submission.finalScore, assignment.maxScore) : undefined" />
              </q-item-section>
            </q-item>
          </q-list>
        </div>

        <!-- รายละเอียด -->
        <div class="col-12 col-md-7">
          <q-card v-if="selected" flat bordered>
            <q-card-section>
              <div class="text-subtitle1">{{ selected.student.firstName }} {{ selected.student.lastName }} <span class="text-grey">· {{ selected.student.studentId }}</span></div>
              <StatusChip :status="selected.submission.status" />
              <span v-if="selected.submission.submittedAt" class="text-caption q-ml-sm">ส่งเมื่อ {{ fmtDate(selected.submission.submittedAt) }}</span>
            </q-card-section>

            <template v-if="selected.submission.status !== 'NOT_SUBMITTED'">
              <q-separator />
              <q-card-section v-if="assignment.type === 'CODE' && assignment.codeProblem?.id">
                <div class="text-subtitle2 q-mb-sm"><q-icon name="code" /> โค้ดและผลตรวจอัตโนมัติ</div>
                <CodeSubmissionViewer :problem-id="assignment.codeProblem.id" :student-id="selected.student.id" @scored="load" />
              </q-card-section>
              <q-card-section v-else>
                <div class="text-caption text-grey">ข้อความ</div>
                <div class="q-mb-sm" style="white-space: pre-wrap">{{ selected.submission.text || '-' }}</div>
                <div class="text-caption text-grey">ไฟล์</div>
                <FileList :files="selected.submission.files ?? []" empty-text="ไม่มีไฟล์แนบ" />
              </q-card-section>
              <q-separator v-if="assignment.type !== 'CODE'" />
              <q-card-section v-if="assignment.type !== 'CODE'">
                <div class="text-subtitle2 q-mb-sm">ให้คะแนน</div>
                <div class="row q-col-gutter-sm">
                  <q-input class="col-4" v-model.number="grade.score" type="number" outlined dense :label="`คะแนน (เต็ม ${assignment.maxScore})`" :max="assignment.maxScore" min="0" step="0.5" />
                  <div class="col-8 text-caption self-center text-grey" v-if="selected.submission.isLate && assignment.latePenaltyPct">
                    ส่งช้า จะถูกหัก {{ assignment.latePenaltyPct }}% → ได้ {{ previewFinal }}
                  </div>
                </div>
                <q-input v-model="grade.feedback" label="ความคิดเห็นถึงนิสิต" type="textarea" outlined dense autogrow class="q-mt-sm" />
                <div class="row q-gutter-sm q-mt-sm">
                  <q-btn color="primary" unelevated icon="check" label="บันทึกคะแนน" :loading="saving" @click="doGrade" />
                  <q-btn color="purple" outline icon="undo" label="ส่งคืนให้แก้" :loading="saving" @click="doReturn" />
                </div>
              </q-card-section>
            </template>
            <q-card-section v-else class="text-grey">นิสิตยังไม่ส่งงาน</q-card-section>
          </q-card>
          <div v-else class="text-grey text-center q-pa-lg">เลือกนิสิตจากรายการด้านซ้าย</div>
        </div>
      </div>

      <!-- มุมมองตามนิสิต -->
      <q-dialog v-model="studentDialog">
        <q-card style="width: 640px; max-width: 95vw">
          <q-card-section class="text-h6">งานทั้งหมดของ {{ selected?.student.firstName }}</q-card-section>
          <q-card-section>
            <q-list separator>
              <q-item v-for="r in byStudent" :key="r.assignment.id">
                <q-item-section>
                  <q-item-label>{{ r.assignment.title }}</q-item-label>
                  <q-item-label caption>กำหนด {{ fmtDate(r.assignment.dueAt) }}</q-item-label>
                </q-item-section>
                <q-item-section side><StatusChip :status="r.submission.status" :extra="r.submission.finalScore != null ? fmtScore(r.submission.finalScore, r.assignment.maxScore) : undefined" /></q-item-section>
                <q-item-section side><q-btn flat dense icon="open_in_new" :to="{ name: 't-submissions', params: { aid: r.assignment.id } }" /></q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
          <q-card-actions align="right"><q-btn flat label="ปิด" v-close-popup /></q-card-actions>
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
const view = ref<'assignment' | 'student'>('assignment');
const studentDialog = ref(false);
const byStudent = ref<StudentAssignmentRow[]>([]);
const saving = ref(false);
const grade = reactive({ score: 0, feedback: '' });

const summary = computed(() => {
  const c = (s: string) => rows.value.filter((r) => r.submission.status === s).length;
  return [
    { label: 'ยังไม่ส่ง', value: c('NOT_SUBMITTED'), color: 'grey' },
    { label: 'ส่งแล้ว/ส่งช้า', value: c('SUBMITTED') + c('LATE'), color: 'blue' },
    { label: 'ตรวจแล้ว', value: c('GRADED'), color: 'green' },
    { label: 'ส่งคืน', value: c('RETURNED'), color: 'purple' },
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
  if (selected.value) selected.value = rows.value.find((r) => r.student.id === selected.value!.student.id) ?? null;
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
    $q.notify({ type: 'positive', message: 'บันทึกคะแนนแล้ว' });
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
    $q.notify({ type: 'positive', message: 'ส่งคืนให้นิสิตแก้ไขแล้ว' });
    await load();
  } finally {
    saving.value = false;
  }
}
onMounted(load);
</script>
