<template>
  <div>
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && subs.length === 0" class="text-grey">นิสิตยังไม่เคยส่งโค้ด</div>
    <template v-else-if="subs.length">
      <div class="row items-center q-gutter-sm q-mb-sm">
        <q-select v-model="selectedId" :options="subOptions" emit-value map-options dense outlined style="min-width: 320px" label="การส่ง" />
      </div>
      <template v-if="sel">
        <CodeResultsPanel :sub="sel" :test-cases="problem?.testCases" :max-score="problem?.maxScore" class="q-mb-sm" />
        <CodeEditor :model-value="sel.sourceCode" :language="sel.language" readonly height="320px" />
        <div class="row q-col-gutter-sm q-mt-sm items-start">
          <q-input class="col-4" v-model.number="adjust.score" type="number" dense outlined :label="`ปรับคะแนน (เต็ม ${problem?.maxScore ?? '-'})`" step="0.5" min="0" />
          <q-input class="col-8" v-model="adjust.teacherComment" dense outlined label="คอมเมนต์ถึงนิสิต" autogrow />
        </div>
        <q-btn class="q-mt-sm" color="primary" unelevated icon="check" label="บันทึกคะแนน" :loading="saving" @click="save" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { codeApi } from 'src/api';
import { fmtDate, judgeStatusMeta } from 'src/composables/useFormat';
import type { CodeProblem, CodeSubmission } from 'src/types';
import CodeEditor from './CodeEditor.vue';
import CodeResultsPanel from './CodeResultsPanel.vue';

const props = defineProps<{ problemId: string; studentId: string }>();
const emit = defineEmits<{ (e: 'scored'): void }>();
const $q = useQuasar();

const problem = ref<(CodeProblem & { maxScore: number }) | null>(null);
const subs = ref<CodeSubmission[]>([]);
const selectedId = ref<string | null>(null);
const loading = ref(true);
const saving = ref(false);
const adjust = reactive({ score: 0, teacherComment: '' });

const sel = computed(() => subs.value.find((s) => s.id === selectedId.value) ?? null);
const subOptions = computed(() =>
  subs.value.map((s) => ({
    value: s.id,
    label: `${fmtDate(s.createdAt)} · ${s.mode} · ${judgeStatusMeta[s.status].label} · ${s.passed}/${s.total}${s.score != null ? ` · ${s.score} คะแนน` : ''}`,
  })),
);
watch(sel, (s) => {
  if (s) {
    adjust.score = s.score ?? 0;
    adjust.teacherComment = s.teacherComment ?? '';
  }
});

async function load() {
  loading.value = true;
  try {
    [problem.value, subs.value] = await Promise.all([
      codeApi.get(props.problemId) as Promise<CodeProblem & { maxScore: number }>,
      codeApi.submissions(props.problemId, props.studentId),
    ]);
    selectedId.value = (subs.value.find((s) => s.mode === 'SUBMIT') ?? subs.value[0])?.id ?? null;
  } finally {
    loading.value = false;
  }
}
watch(() => props.studentId, load);
onMounted(load);

async function save() {
  if (!sel.value) return;
  saving.value = true;
  try {
    await codeApi.score(sel.value.id, { score: adjust.score, teacherComment: adjust.teacherComment });
    $q.notify({ type: 'positive', message: 'บันทึกคะแนนแล้ว' });
    await load();
    emit('scored');
  } finally {
    saving.value = false;
  }
}
</script>
