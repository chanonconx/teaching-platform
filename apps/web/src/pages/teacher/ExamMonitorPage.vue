<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!data" />
    <template v-if="data">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el label="ข้อสอบ" :to="{ name: 't-class', params: { id: data.exam.classId }, query: { tab: 'exams' } }" />
        <q-breadcrumbs-el :label="data.exam.title" />
      </q-breadcrumbs>
      <div class="row items-center justify-between q-mb-md" style="gap: 12px">
        <div class="col-12 col-md-auto">
          <div class="text-h5 text-weight-bold">{{ data.exam.title }} <q-badge v-if="data.exam.antiCheat" color="red" class="q-ml-xs">anti-cheat</q-badge></div>
          <div class="text-caption text-grey-7 q-mt-xs">{{ data.exam.totalPoints }} คะแนน · {{ data.exam.durationMin ? `${data.exam.durationMin} นาที` : 'ไม่จับเวลา' }} · {{ socket.connected ? 'realtime เชื่อมต่อแล้ว' : 'realtime ขาดการเชื่อมต่อ' }}</div>
        </div>
        <div class="col-12 col-md-auto row items-center q-gutter-xs">
          <q-btn flat icon="grading" label="ตรวจอัตนัย" :to="{ name: 't-exam-grade', params: { eid } }" />
          <q-btn flat icon="edit" label="แก้ไข" :to="{ name: 't-exam-edit', params: { eid } }" />
          <q-btn flat icon="refresh" @click="load" />
        </div>
      </div>

      <!-- รอการตัดสินใจ -->
      <q-card v-if="pending.length" flat bordered class="q-mb-md bg-red-1">
        <q-card-section class="text-subtitle1 text-red"><q-icon name="warning" /> รอการตัดสินใจ ({{ pending.length }})</q-card-section>
        <q-list separator>
          <q-item v-for="r in pending" :key="r.attempt!.id">
            <q-item-section>
              <q-item-label>{{ r.student.firstName }} {{ r.student.lastName }} <span class="text-grey">{{ r.student.studentId }}</span></q-item-label>
              <q-item-label caption>ออกจากหน้าสอบ {{ r.attempt!.violationCount }} ครั้ง · {{ r.attempt!.awayNow ? 'ยังไม่กลับมาหน้าสอบ' : 'กลับมาแล้ว' }} · heartbeat ล่าสุด {{ ago(r.attempt!.lastHeartbeat) }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <div class="row q-gutter-xs">
                <q-btn dense color="green" unelevated icon="play_arrow" label="สอบต่อ" @click="decide(r, 'RESUME')" />
                <q-btn dense color="orange" unelevated icon="restart_alt" label="สอบใหม่" @click="decide(r, 'RESTART')" />
                <q-btn dense color="red" unelevated icon="stop" label="ปิดการสอบ" @click="decide(r, 'CLOSE')" />
                <q-btn dense flat icon="history" @click="showLog(r)"><q-tooltip>ดู log</q-tooltip></q-btn>
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>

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

      <q-table flat bordered dense :rows="data.rows" :columns="columns" row-key="student.id" :pagination="{ rowsPerPage: 50 }">
        <template #body-cell-status="p">
          <q-td :props="p">
            <q-chip v-if="p.row.attempt" dense :color="attemptStatusMeta[p.row.attempt.status as AttemptStatus].color" text-color="white">
              {{ attemptStatusMeta[p.row.attempt.status as AttemptStatus].label }}
            </q-chip>
            <q-chip v-else dense color="grey-3">ยังไม่เริ่ม</q-chip>
          </q-td>
        </template>
        <template #body-cell-heartbeat="p">
          <q-td :props="p">
            <template v-if="p.row.attempt && (p.row.attempt.status === 'IN_PROGRESS' || p.row.attempt.status === 'LOCKED')">
              <q-icon name="circle" size="10px" :color="heartbeatColor(p.row.attempt.lastHeartbeat)" /> {{ ago(p.row.attempt.lastHeartbeat) }}
            </template>
            <span v-else class="text-grey">-</span>
          </q-td>
        </template>
        <template #body-cell-violations="p">
          <q-td :props="p">
            <q-chip v-if="p.row.attempt?.violationCount" dense color="red-2" clickable @click="showLog(p.row)">{{ p.row.attempt.violationCount }} ครั้ง</q-chip>
            <span v-else class="text-grey">0</span>
          </q-td>
        </template>
        <template #body-cell-actions="p">
          <q-td :props="p" class="text-right">
            <q-btn v-if="p.row.attempt" flat dense round icon="visibility" @click="openAttempt(p.row.attempt.id)"><q-tooltip>ดูคำตอบ</q-tooltip></q-btn>
          </q-td>
        </template>
      </q-table>

      <!-- log dialog -->
      <q-dialog v-model="logDialog">
        <q-card style="width: 560px; max-width: 95vw">
          <q-card-section class="text-h6">ประวัติการออกจากหน้าสอบ · {{ logRow?.student.firstName }}</q-card-section>
          <q-card-section>
            <q-list dense separator>
              <q-item v-for="v in logs" :key="v.id">
                <q-item-section>
                  <q-item-label>{{ violationLabel[v.type] }} · {{ fmtDate(v.occurredAt) }}</q-item-label>
                  <q-item-label caption>
                    {{ v.returnedAt ? `กลับมาเมื่อ ${fmtDate(v.returnedAt)} (ออกไป ${v.durationSec ?? 0} วินาที)` : 'ยังไม่กลับมา' }}
                    <span v-if="v.decision"> · อาจารย์: {{ decisionLabel[v.decision] }}{{ v.note ? ` — ${v.note}` : '' }}</span>
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item v-if="logs.length === 0"><q-item-section class="text-grey">ไม่มีบันทึก</q-item-section></q-item>
            </q-list>
            <div class="text-caption q-mt-sm">รวม {{ logs.length }} ครั้ง · {{ logs.reduce((s, v) => s + (v.durationSec ?? 0), 0) }} วินาที</div>
          </q-card-section>
          <q-card-actions align="right"><q-btn flat label="ปิด" v-close-popup /></q-card-actions>
        </q-card>
      </q-dialog>

      <!-- attempt dialog -->
      <q-dialog v-model="attemptDialog" maximized>
        <q-card>
          <q-toolbar class="bg-primary text-white"><q-toolbar-title>คำตอบของ {{ viewAttempt?.student?.firstName }} {{ viewAttempt?.student?.lastName }}</q-toolbar-title><q-btn flat round icon="close" v-close-popup /></q-toolbar>
          <q-card-section class="page-container" v-if="viewAttempt">
            <div class="q-mb-sm">สถานะ {{ attemptStatusMeta[viewAttempt.status].label }} · คะแนน {{ viewAttempt.totalScore ?? '-' }}/{{ data.exam.totalPoints }}</div>
            <AttemptReview :attempt="viewAttempt" />
          </q-card-section>
        </q-card>
      </q-dialog>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { examsApi } from 'src/api';
import { attemptStatusMeta, fmtDate } from 'src/composables/useFormat';
import { useSocketStore } from 'stores/socket';
import type { AttemptStatus, ExamAttempt, ExamViolation, TeacherDecision, ViolationType } from 'src/types';
import AttemptReview from 'components/AttemptReview.vue';

interface Row { student: any; attempt: (ExamAttempt & { violationCount: number; awayNow: boolean }) | null; attemptCount: number }

const props = defineProps<{ eid: string }>();
const $q = useQuasar();
const socket = useSocketStore();
const data = ref<{ exam: any; rows: Row[] } | null>(null);
const now = ref(Date.now());
const logDialog = ref(false);
const logRow = ref<Row | null>(null);
const logs = ref<ExamViolation[]>([]);
const attemptDialog = ref(false);
const viewAttempt = ref<ExamAttempt | null>(null);

const violationLabel: Record<ViolationType, string> = { TAB_HIDDEN: 'สลับแท็บ/ซ่อนหน้าจอ', WINDOW_BLUR: 'ออกจากหน้าต่าง', HEARTBEAT_LOST: 'สัญญาณขาด (ปิดหน้า/เน็ตหลุด)' };
const decisionLabel: Record<TeacherDecision, string> = { RESUME: 'ให้สอบต่อ', RESTART: 'ให้สอบใหม่', CLOSE: 'ปิดการสอบ' };

const pending = computed(() => data.value?.rows.filter((r) => r.attempt?.status === 'LOCKED') ?? []);
const summary = computed(() => {
  const rows = data.value?.rows ?? [];
  const c = (s: string) => rows.filter((r) => r.attempt?.status === s).length;
  return [
    { label: 'ยังไม่เริ่ม', value: rows.filter((r) => !r.attempt).length, color: 'grey' },
    { label: 'กำลังทำ', value: c('IN_PROGRESS'), color: 'blue' },
    { label: 'ถูกล็อก', value: c('LOCKED'), color: 'red' },
    { label: 'ส่งแล้ว', value: c('SUBMITTED') + c('GRADED') + c('CLOSED'), color: 'green' },
  ];
});
const columns = [
  { name: 'student', label: 'นิสิต', field: (r: Row) => `${r.student.firstName} ${r.student.lastName}`, align: 'left' as const, sortable: true },
  { name: 'sid', label: 'รหัส', field: (r: Row) => r.student.studentId, align: 'left' as const },
  { name: 'status', label: 'สถานะ', field: (r: Row) => r.attempt?.status ?? '', align: 'left' as const, sortable: true },
  { name: 'attemptNo', label: 'ครั้งที่', field: (r: Row) => r.attempt?.attemptNo ?? '-', align: 'center' as const },
  { name: 'heartbeat', label: 'heartbeat', field: (r: Row) => r.attempt?.lastHeartbeat ?? '', align: 'left' as const },
  { name: 'violations', label: 'ออกจากหน้าสอบ', field: (r: Row) => r.attempt?.violationCount ?? 0, align: 'center' as const, sortable: true },
  { name: 'score', label: 'คะแนน', field: (r: Row) => r.attempt?.totalScore ?? '-', align: 'center' as const, sortable: true },
  { name: 'actions', label: '', field: () => '', align: 'right' as const },
];

function ago(iso?: string | null) {
  if (!iso) return '-';
  const s = Math.max(0, Math.round((now.value - new Date(iso).getTime()) / 1000));
  return s < 60 ? `${s} วิที่แล้ว` : `${Math.floor(s / 60)} นาทีที่แล้ว`;
}
function heartbeatColor(iso?: string | null) {
  if (!iso) return 'grey';
  const s = (now.value - new Date(iso).getTime()) / 1000;
  return s <= (data.value?.exam.heartbeatGraceSec ?? 15) ? 'green' : 'red';
}

async function load() {
  data.value = await examsApi.attempts(props.eid);
}
function decide(r: Row, decision: TeacherDecision) {
  const label = decisionLabel[decision];
  $q.dialog({ title: label, message: `${label} สำหรับ ${r.student.firstName}? (ใส่หมายเหตุถึงนิสิตได้)`, prompt: { model: '', type: 'text' }, cancel: true }).onOk(async (note: string) => {
    await examsApi.decision(r.attempt!.id, decision, note || undefined);
    $q.notify({ type: 'positive', message: `${label}แล้ว` });
    await load();
  });
}
async function showLog(r: Row) {
  logRow.value = r;
  logs.value = await examsApi.violations(r.attempt!.id);
  logDialog.value = true;
}
async function openAttempt(id: string) {
  viewAttempt.value = await examsApi.attempt(id);
  attemptDialog.value = true;
}

const offs: (() => void)[] = [];
let tick: ReturnType<typeof setInterval>;
onMounted(async () => {
  await load();
  tick = setInterval(() => (now.value = Date.now()), 1000);
  offs.push(socket.on('teacher:exam-alert', (p) => {
    if (p.examId !== props.eid) return;
    $q.notify({ type: 'negative', icon: 'warning', message: `${p.student.firstName} ${p.student.lastName} ออกจากหน้าสอบ (ครั้งที่ ${p.count})`, timeout: 6000 });
    void load();
  }));
  offs.push(socket.on('teacher:exam-status', (p) => {
    if (p.examId !== props.eid || !data.value) return;
    const row = data.value.rows.find((r) => r.student.id === p.studentId);
    if (row?.attempt && row.attempt.id === p.attemptId) {
      if (p.lastHeartbeat) row.attempt.lastHeartbeat = p.lastHeartbeat;
      if (p.status) row.attempt.status = p.status;
      if (p.returned) row.attempt.awayNow = false;
      if (p.totalScore != null) row.attempt.totalScore = p.totalScore;
    } else void load();
  }));
});
onBeforeUnmount(() => {
  clearInterval(tick);
  offs.forEach((f) => f());
});
</script>
