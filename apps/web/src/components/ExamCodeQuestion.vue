<template>
  <div>
    <div class="text-caption text-grey q-mb-xs">
      เวลา {{ problem.timeLimitSec }}s · หน่วยความจำ {{ problem.memoryLimitMb }} MB · คะแนนจากสัดส่วน test case ที่ผ่าน (ส่งได้หลายครั้ง นับครั้งล่าสุด)
    </div>
    <div v-if="problem.statement" class="q-mb-sm" style="white-space: pre-wrap">{{ problem.statement }}</div>
    <div v-if="problem.testCases?.length" class="q-mb-sm">
      <div v-for="(t, i) in problem.testCases" :key="i" class="row q-col-gutter-sm">
        <div class="col-6"><div class="text-caption text-grey">Input #{{ i + 1 }}</div><pre class="code-block">{{ t.input }}</pre></div>
        <div class="col-6"><div class="text-caption text-grey">Output #{{ i + 1 }}</div><pre class="code-block">{{ t.expectedOutput }}</pre></div>
      </div>
    </div>
    <div class="row items-center q-gutter-sm q-mb-sm">
      <q-select v-model="language" :options="langOptions" emit-value map-options dense outlined style="min-width: 150px" label="ภาษา" />
      <q-space />
      <q-btn outline color="primary" icon="play_arrow" label="Run" size="sm" :loading="busy === 'RUN'" @click="go('RUN')" />
      <q-btn color="primary" unelevated icon="send" label="Submit" size="sm" :loading="busy === 'SUBMIT'" @click="go('SUBMIT')" />
    </div>
    <CodeEditor v-model="code" :language="language" height="300px" />
    <CodeResultsPanel v-if="result" :sub="result" :test-cases="problem.testCases" :max-score="points" class="q-mt-sm" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { codeApi } from 'src/api';
import { useSocketStore } from 'stores/socket';
import type { CodeLanguage, CodeProblem, CodeSubmission, ExamAnswer } from 'src/types';
import CodeEditor from './CodeEditor.vue';
import CodeResultsPanel from './CodeResultsPanel.vue';

const props = defineProps<{ problem: Partial<CodeProblem>; points: number; answer: Partial<ExamAnswer> }>();
const emit = defineEmits<{ (e: 'submitted', codeSubmissionId: string): void }>();
const socket = useSocketStore();

const langLabels: Record<CodeLanguage, string> = { PYTHON: 'Python 3', C: 'C', CPP: 'C++', JAVA: 'Java', JAVASCRIPT: 'JavaScript' };
const langOptions = computed(() => (props.problem.languages ?? ['PYTHON']).map((l) => ({ label: langLabels[l], value: l })));
const language = ref<CodeLanguage>(props.problem.languages?.[0] ?? 'PYTHON');
const code = ref('');
const result = ref<CodeSubmission | null>(null);
const busy = ref<'RUN' | 'SUBMIT' | null>(null);
let poll: ReturnType<typeof setInterval> | undefined;
let off: (() => void) | undefined;

const key = computed(() => `exam-code:${props.problem.id}:${language.value}`);
watch(language, () => (code.value = localStorage.getItem(key.value) ?? ''));
watch(code, (v) => localStorage.setItem(key.value, v));

function apply(s: CodeSubmission) {
  if (result.value?.id !== s.id) return;
  result.value = s;
  if (s.status !== 'QUEUED' && s.status !== 'RUNNING') {
    busy.value = null;
    if (poll) clearInterval(poll);
    if (s.mode === 'SUBMIT') emit('submitted', s.id);
  }
}
async function go(mode: 'RUN' | 'SUBMIT') {
  if (!props.problem.id) return;
  busy.value = mode;
  try {
    const s = mode === 'RUN'
      ? await codeApi.run(props.problem.id, { language: language.value, sourceCode: code.value })
      : await codeApi.submit(props.problem.id, { language: language.value, sourceCode: code.value });
    result.value = s;
    if (poll) clearInterval(poll);
    poll = setInterval(async () => apply(await codeApi.submission(s.id)), 2000);
  } catch {
    busy.value = null;
  }
}
onMounted(async () => {
  code.value = localStorage.getItem(key.value) ?? '';
  if (props.answer.codeSubmissionId) {
    try {
      result.value = await codeApi.submission(props.answer.codeSubmissionId);
      if (!code.value && result.value) {
        language.value = result.value.language;
        code.value = result.value.sourceCode;
      }
    } catch { /* ignore */ }
  }
  off = socket.on('code:result', (s: CodeSubmission) => apply(s));
});
onBeforeUnmount(() => {
  off?.();
  if (poll) clearInterval(poll);
});
</script>

<style scoped>
.code-block { background: #f5f5f5; padding: 4px 8px; border-radius: 4px; white-space: pre-wrap; margin: 2px 0 6px; font-size: 12px; }
</style>
