<template>
  <q-layout view="hHh lpR fFf">
    <q-header class="bg-dark text-white" style="border-bottom: 1px solid #334155">
      <q-toolbar class="q-py-xs">
        <div class="row items-center no-wrap ellipsis col">
          <q-icon name="quiz" size="22px" color="primary" class="q-mr-sm" />
          <q-toolbar-title class="text-subtitle1 text-weight-bold ellipsis">{{ attempt?.exam?.title ?? 'กำลังโหลด...' }}</q-toolbar-title>
        </div>
        <q-space />
        <q-chip
          v-if="attempt?.exam?.antiCheat"
          dense
          rounded
          color="red-1"
          text-color="red-9"
          class="text-weight-bold q-px-sm gt-xs"
          style="border: 1px solid rgba(239, 68, 68, 0.4)"
        >
          <q-icon name="shield" size="14px" class="q-mr-xs" /> Anti-Cheat
        </q-chip>
        <q-chip
          dense
          rounded
          :color="saveState === 'saving' ? 'amber-1' : saveState === 'error' ? 'red-1' : 'green-1'"
          :text-color="saveState === 'saving' ? 'amber-9' : saveState === 'error' ? 'red-9' : 'green-9'"
          class="q-mx-xs text-weight-medium q-px-sm"
        >
          <q-spinner-dots v-if="saveState === 'saving'" size="14px" class="q-mr-xs" />
          <q-icon v-else :name="saveState === 'error' ? 'error' : 'cloud_done'" size="14px" class="q-mr-xs" />
          <span class="gt-xs">{{ saveState === 'saving' ? 'กำลังบันทึก...' : saveState === 'error' ? 'บันทึกไม่สำเร็จ' : 'บันทึกคำตอบอัตโนมัติแล้ว' }}</span>
        </q-chip>
        <q-chip
          v-if="remaining != null"
          dense
          rounded
          :color="remaining < 60 ? 'red' : 'primary'"
          text-color="white"
          class="text-weight-bold q-px-sm shadow-1"
        >
          <q-icon name="timer" size="15px" class="q-mr-xs" />
          {{ fmtDuration(remaining) }}
        </q-chip>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <q-page class="page-container">
        <q-inner-loading :showing="!attempt" />
        <q-banner v-if="teacherNote" class="bg-indigo-1 text-indigo-10 q-mb-md rounded-borders shadow-1" style="border: 1px solid #c7d2fe">
          <template #avatar><q-icon name="campaign" color="primary" size="24px" /></template>
          <div class="text-weight-bold">หมายเหตุจากอาจารย์:</div>
          <div>{{ teacherNote }}</div>
          <template #action>
            <q-btn flat dense label="รับทราบ" color="primary" @click="teacherNote = null" />
          </template>
        </q-banner>
        <div v-if="attempt" class="row q-col-gutter-md">
          <!-- navigator -->
          <div class="col-12 col-md-3">
            <q-card flat bordered class="q-pa-sm" style="position: sticky; top: 66px">
              <div class="text-caption text-grey q-mb-xs">ข้อ ({{ answeredCount }}/{{ attempt.questions!.length }} ตอบแล้ว)</div>
              <div class="row q-gutter-xs">
                <q-btn v-for="(q, i) in attempt.questions" :key="q.id" dense size="sm" :outline="!isAnswered(q.id)" :unelevated="isAnswered(q.id)"
                  :color="current === i ? 'primary' : isAnswered(q.id) ? 'green' : 'grey-7'" :label="i + 1" style="min-width: 36px" @click="current = i" />
              </div>
              <q-btn class="full-width q-mt-md" color="primary" unelevated icon="send" label="ส่งข้อสอบ" @click="confirmSubmit" />
            </q-card>
          </div>

          <!-- question -->
          <div class="col-12 col-md-9" v-if="q">
            <q-card flat bordered>
              <q-card-section>
                <div class="row items-center">
                  <div class="text-subtitle1">ข้อ {{ current + 1 }} / {{ attempt.questions!.length }}</div>
                  <q-space />
                  <span class="text-caption text-grey">{{ q.points }} คะแนน</span>
                </div>
                <div class="q-mt-sm text-body1" style="white-space: pre-wrap">{{ q.prompt }}</div>
              </q-card-section>
              <q-card-section>
                <template v-if="q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE'">
                  <q-option-group :model-value="answer(q.id).optionId" :options="q.options.map((o) => ({ label: o.text, value: o.id }))" type="radio" @update:model-value="setAnswer(q.id, { optionId: $event })" />
                </template>
                <template v-else-if="q.type === 'FILL_BLANK'">
                  <q-input :model-value="answer(q.id).text ?? ''" outlined label="คำตอบ" debounce="600" @update:model-value="setAnswer(q.id, { text: String($event ?? '') })" />
                </template>
                <template v-else-if="q.type === 'ESSAY'">
                  <q-input :model-value="answer(q.id).text ?? ''" type="textarea" outlined autogrow label="คำตอบ" debounce="800" input-style="min-height: 160px" @update:model-value="setAnswer(q.id, { text: String($event ?? '') })" />
                </template>
                <template v-else-if="q.type === 'CODE' && q.codeProblem">
                  <ExamCodeQuestion :problem="q.codeProblem" :points="q.points" :answer="answer(q.id)" @submitted="onCodeSubmitted(q.id, $event)" />
                </template>
              </q-card-section>
              <q-card-actions align="between">
                <q-btn flat icon="chevron_left" label="ข้อก่อนหน้า" :disable="current === 0" @click="current--" />
                <q-btn flat icon-right="chevron_right" label="ข้อถัดไป" :disable="current === attempt.questions!.length - 1" @click="current++" />
              </q-card-actions>
            </q-card>
          </div>
        </div>
      </q-page>
    </q-page-container>

    <!-- overlay ล็อก -->
    <div v-if="locked" class="exam-overlay">
      <div style="max-width: 520px">
        <q-icon name="lock" size="72px" color="red-4" />
        <div class="text-h5 q-mt-md">การสอบถูกล็อก</div>
        <div class="q-mt-sm">ระบบตรวจพบว่าคุณออกจากหน้าสอบ กรุณารออาจารย์ตัดสินใจ (ให้สอบต่อ / สอบใหม่ / ปิดการสอบ)</div>
        <div class="text-caption q-mt-md text-grey-5">ห้ามปิดหน้านี้ · heartbeat ยังทำงานอยู่</div>
        <q-spinner-dots color="white" size="40px" class="q-mt-md" />
      </div>
    </div>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { examsApi } from 'src/api';
import { fmtDuration } from 'src/composables/useFormat';
import { useExamGuard } from 'src/composables/useExamGuard';
import type { AttemptQuestion, ExamAnswer, ExamAttempt, TeacherDecision } from 'src/types';
import ExamCodeQuestion from 'components/ExamCodeQuestion.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const $q = useQuasar();
const attempt = ref<ExamAttempt | null>(null);
const current = ref(0);
const locked = ref(false);
const teacherNote = ref<string | null>(null);
const remaining = ref<number | null>(null);
const saveState = ref<'saved' | 'saving' | 'error'>('saved');
const answers = ref<Record<string, Partial<ExamAnswer>>>({});
let tick: ReturnType<typeof setInterval> | undefined;
let lockPoll: ReturnType<typeof setInterval> | undefined;
let guard: ReturnType<typeof useExamGuard> | null = null;

const q = computed<AttemptQuestion | undefined>(() => attempt.value?.questions?.[current.value]);
const answer = (qid: string) => answers.value[qid] ?? { optionId: null, text: null };
const isAnswered = (qid: string) => {
  const a = answers.value[qid];
  return !!(a && (a.optionId || (a.text && a.text.trim()) || a.codeSubmissionId));
};
const answeredCount = computed(() => (attempt.value?.questions ?? []).filter((x) => isAnswered(x.id!)).length);

async function setAnswer(qid: string, patch: { optionId?: string | null; text?: string | null }) {
  answers.value[qid] = { ...answers.value[qid], questionId: qid, ...patch };
  saveState.value = 'saving';
  try {
    await examsApi.answer(props.id, qid, patch);
    saveState.value = 'saved';
  } catch {
    saveState.value = 'error';
  }
}
function onCodeSubmitted(qid: string, codeSubmissionId: string) {
  answers.value[qid] = { ...answers.value[qid], questionId: qid, codeSubmissionId };
}

function goResult() {
  if (tick) clearInterval(tick);
  if (lockPoll) clearInterval(lockPoll);
  guard?.stop();
  void router.replace({ name: 's-attempt-result', params: { id: props.id } });
}
function confirmSubmit() {
  const left = (attempt.value?.questions?.length ?? 0) - answeredCount.value;
  $q.dialog({ title: 'ส่งข้อสอบ', message: left > 0 ? `ยังไม่ได้ตอบ ${left} ข้อ ต้องการส่งเลยหรือไม่?` : 'ยืนยันส่งข้อสอบ?', cancel: true, persistent: true }).onOk(async () => {
    try {
      await examsApi.submit(props.id);
      goResult();
    } catch {
      /* interceptor */
    }
  });
}

function handleDecision(p: { attemptId: string; decision: TeacherDecision; note?: string | null; newAttemptId?: string }) {
  if (p.decision === 'RESUME') {
    if (!locked.value) return;
    locked.value = false;
    if (guard) guard.away.value = false;
    if (p.note) teacherNote.value = p.note;
    $q.notify({
      type: 'positive',
      timeout: 6000,
      message: `อาจารย์ให้สอบต่อ${p.note ? `: ${p.note}` : ''}`,
    });
  } else if (p.decision === 'RESTART' && p.newAttemptId) {
    $q.notify({ type: 'warning', timeout: 5000, message: `อาจารย์ให้เริ่มสอบใหม่ทั้งหมด${p.note ? `: ${p.note}` : ''}` });
    guard?.stop();
    void router.replace({ name: 's-attempt', params: { id: p.newAttemptId } }).then(() => window.location.reload());
  } else if (p.decision === 'CLOSE') {
    $q.notify({ type: 'negative', timeout: 5000, message: `อาจารย์ปิดการสอบของคุณ${p.note ? `: ${p.note}` : ''}` });
    goResult();
  }
}

watch(
  locked,
  (isLocked) => {
    if (lockPoll) {
      clearInterval(lockPoll);
      lockPoll = undefined;
    }
    if (!isLocked) return;
    // Fallback REST polling while locked in case socket event was missed
    lockPoll = setInterval(async () => {
      try {
        const latest = await examsApi.attempt(props.id);
        if (latest.status === 'IN_PROGRESS') {
          const lastV = latest.violations?.at(-1);
          handleDecision({ attemptId: props.id, decision: 'RESUME', note: lastV?.note ?? null });
        } else if (latest.status !== 'LOCKED') {
          goResult();
        }
      } catch {
        /* ignore transient network error while polling */
      }
    }, 3000);
  },
  { immediate: true },
);

onMounted(async () => {
  const a = await examsApi.attempt(props.id);
  if (!['IN_PROGRESS', 'LOCKED'].includes(a.status)) return goResult();
  attempt.value = a;
  locked.value = a.status === 'LOCKED';
  for (const ans of a.answers ?? []) answers.value[ans.questionId] = ans;
  if (a.remainingSec != null) {
    remaining.value = a.remainingSec;
    tick = setInterval(() => {
      if (remaining.value != null && remaining.value > 0) remaining.value--;
      if (remaining.value === 0) {
        clearInterval(tick);
        $q.notify({ type: 'warning', message: 'หมดเวลา ระบบส่งข้อสอบอัตโนมัติ' });
        setTimeout(goResult, 1500);
      }
    }, 1000);
  }
  guard = useExamGuard({
    attemptId: props.id,
    enabled: a.exam!.antiCheat,
    heartbeatSec: a.exam!.heartbeatSec,
    onLocked: () => {
      locked.value = true;
    },
    onDecision: handleDecision,
    onFinished: () => goResult(),
  });
  guard.start();
});
onBeforeUnmount(() => {
  if (tick) clearInterval(tick);
  if (lockPoll) clearInterval(lockPoll);
  guard?.stop();
});
</script>
