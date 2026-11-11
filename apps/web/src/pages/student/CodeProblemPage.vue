<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!problem" />
    <template v-if="problem">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 's-classes' }" />
        <q-breadcrumbs-el label="งาน" :to="{ name: 's-class', params: { id: problem.classId }, query: { tab: 'assignments' } }" />
        <q-breadcrumbs-el :label="problem.assignment?.title ?? 'โจทย์เขียนโปรแกรม'" />
      </q-breadcrumbs>

      <div class="row q-col-gutter-md">
        <!-- โจทย์ -->
        <div class="col-12 col-md-5">
          <q-card flat bordered>
            <q-card-section>
              <div class="text-h6">{{ problem.assignment?.title ?? 'โจทย์' }}</div>
              <div class="text-caption text-grey">
                เต็ม {{ problem.maxScore }} · เวลา {{ problem.timeLimitSec }}s · หน่วยความจำ {{ problem.memoryLimitMb }} MB
                <span v-if="problem.assignment?.dueAt"> · กำหนดส่ง {{ fmtDate(problem.assignment.dueAt) }}</span>
              </div>
            </q-card-section>
            <q-card-section style="white-space: pre-wrap">{{ problem.statement }}</q-card-section>
            <q-card-section v-if="problem.testCases.length">
              <div class="text-subtitle2 q-mb-xs">ตัวอย่าง</div>
              <div v-for="(t, i) in problem.testCases" :key="t.id" class="q-mb-sm">
                <div class="text-caption text-grey">Input #{{ i + 1 }}</div><pre class="code-block">{{ t.input }}</pre>
                <div class="text-caption text-grey">Output #{{ i + 1 }}</div><pre class="code-block">{{ t.expectedOutput }}</pre>
              </div>
            </q-card-section>
          </q-card>

          <q-card flat bordered class="q-mt-md" v-if="history.length">
            <q-card-section class="text-subtitle2 q-pb-none">ประวัติการส่ง</q-card-section>
            <q-list dense separator>
              <q-item v-for="h in history" :key="h.id" clickable @click="current = h">
                <q-item-section>
                  <q-item-label><q-chip dense size="sm" :color="judgeStatusMeta[h.status].color" text-color="white">{{ judgeStatusMeta[h.status].label }}</q-chip> {{ h.mode === 'RUN' ? 'Run' : 'Submit' }}</q-item-label>
                  <q-item-label caption>{{ fmtDate(h.createdAt) }} · {{ h.language }} · {{ h.passed }}/{{ h.total }}<span v-if="h.score != null"> · {{ h.score }} คะแนน</span></q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card>
        </div>

        <!-- editor -->
        <div class="col-12 col-md-7">
          <q-card flat bordered>
            <q-card-section class="row items-center q-gutter-sm q-pb-sm">
              <q-select v-model="language" :options="langOptions" emit-value map-options dense outlined style="min-width: 160px" label="ภาษา" />
              <q-btn flat dense icon="upload_file" label="อัปโหลดไฟล์โค้ด" @click="filePick?.click()" />
              <input ref="filePick" type="file" hidden accept=".py,.c,.cpp,.cc,.java,.js,.txt" @change="onFile" />
              <q-space />
              <q-btn outline color="primary" icon="play_arrow" label="Run" :loading="running" :disable="submitting" @click="run" />
              <q-btn color="primary" unelevated icon="send" label="Submit" :loading="submitting" :disable="running" @click="submit" />
            </q-card-section>
            <q-card-section class="q-pt-none">
              <CodeEditor v-model="code" :language="language" height="440px" />
            </q-card-section>
          </q-card>

          <q-card v-if="current" flat bordered class="q-mt-md">
            <q-card-section>
              <div class="text-subtitle2 q-mb-sm">ผลการตรวจ</div>
              <CodeResultsPanel :sub="current" :test-cases="problem.testCases" :max-score="problem.maxScore" />
            </q-card-section>
          </q-card>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { codeApi } from 'src/api';
import { fmtDate, judgeStatusMeta } from 'src/composables/useFormat';
import { useSocketStore } from 'stores/socket';
import type { CodeLanguage, CodeSubmission } from 'src/types';
import CodeEditor from 'components/CodeEditor.vue';
import CodeResultsPanel from 'components/CodeResultsPanel.vue';

const props = defineProps<{ pid: string }>();
const $q = useQuasar();
const socket = useSocketStore();

const problem = ref<any>(null);
const language = ref<CodeLanguage>('PYTHON');
const code = ref('');
const history = ref<CodeSubmission[]>([]);
const current = ref<CodeSubmission | null>(null);
const running = ref(false);
const submitting = ref(false);
const filePick = ref<HTMLInputElement | null>(null);

const langLabels: Record<CodeLanguage, string> = { PYTHON: 'Python 3', C: 'C', CPP: 'C++', JAVA: 'Java', JAVASCRIPT: 'JavaScript' };
const langOptions = computed(() => (problem.value?.languages ?? []).map((l: CodeLanguage) => ({ label: langLabels[l], value: l })));
const draftKey = computed(() => `code-draft:${props.pid}:${language.value}`);

watch(language, (l) => {
  const saved = localStorage.getItem(`code-draft:${props.pid}:${l}`);
  code.value = saved ?? problem.value?.templates?.[l] ?? '';
});
watch(code, (v) => localStorage.setItem(draftKey.value, v));

let off: (() => void) | undefined;
let pollTimer: ReturnType<typeof setInterval> | undefined;

onMounted(async () => {
  problem.value = await codeApi.get(props.pid);
  language.value = problem.value.languages[0];
  code.value = localStorage.getItem(draftKey.value) ?? problem.value.templates?.[language.value] ?? '';
  history.value = await codeApi.mySubmissions(props.pid);
  const last = history.value.find((h) => h.mode === 'SUBMIT') ?? history.value[0];
  if (last) {
    current.value = last;
    if (last.sourceCode && !localStorage.getItem(draftKey.value)) {
      language.value = last.language;
      code.value = last.sourceCode;
    }
  }
  off = socket.on('code:result', (sub: CodeSubmission) => {
    if (sub.problemId !== props.pid) return;
    applyResult(sub);
  });
});
onBeforeUnmount(() => {
  off?.();
  if (pollTimer) clearInterval(pollTimer);
});

function applyResult(sub: CodeSubmission) {
  if (current.value?.id === sub.id) current.value = sub;
  const i = history.value.findIndex((h) => h.id === sub.id);
  if (i >= 0) history.value[i] = sub;
  else history.value.unshift(sub);
  if (sub.status !== 'QUEUED' && sub.status !== 'RUNNING') {
    running.value = false;
    submitting.value = false;
    if (pollTimer) clearInterval(pollTimer);
    if (sub.mode === 'SUBMIT') $q.notify({ type: sub.status === 'ACCEPTED' ? 'positive' : 'warning', message: `${judgeStatusMeta[sub.status].label} · ${sub.score} คะแนน` });
  }
}

/** fallback polling ถ้า socket ไม่ส่งผลมา */
function startPolling(id: string) {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    const s = await codeApi.submission(id);
    applyResult(s);
  }, 2000);
}

async function run() {
  running.value = true;
  try {
    const s = await codeApi.run(props.pid, { language: language.value, sourceCode: code.value });
    current.value = s;
    history.value.unshift(s);
    startPolling(s.id);
  } catch {
    running.value = false;
  }
}
async function submit() {
  submitting.value = true;
  try {
    const s = await codeApi.submit(props.pid, { language: language.value, sourceCode: code.value });
    current.value = s;
    history.value.unshift(s);
    startPolling(s.id);
  } catch {
    submitting.value = false;
  }
}
function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  const ext = f.name.split('.').pop()?.toLowerCase();
  const map: Record<string, CodeLanguage> = { py: 'PYTHON', c: 'C', cpp: 'CPP', cc: 'CPP', java: 'JAVA', js: 'JAVASCRIPT' };
  if (ext && map[ext] && problem.value.languages.includes(map[ext])) language.value = map[ext];
  void f.text().then((t) => (code.value = t));
  (e.target as HTMLInputElement).value = '';
}
</script>

<style scoped lang="scss">
.code-block {
  background: #0f172a;
  color: #38bdf8;
  padding: 8px 12px;
  border-radius: 8px;
  white-space: pre-wrap;
  margin: 4px 0 8px;
  font-size: 13px;
  font-family: 'JetBrains Mono', monospace !important;
  border: 1px solid #1e293b;
}
</style>
