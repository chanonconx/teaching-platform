<template>
  <div>
    <div class="row items-center q-gutter-sm q-mb-sm">
      <q-chip :color="meta.color" text-color="white" :icon="sub.status === 'QUEUED' || sub.status === 'RUNNING' ? 'hourglass_top' : undefined">
        {{ meta.label }}
      </q-chip>
      <span class="text-caption">{{ sub.mode === 'RUN' ? 'ทดสอบกับตัวอย่าง' : 'ตรวจทุก test case' }} · ผ่าน {{ sub.passed }}/{{ sub.total }}</span>
      <span v-if="sub.mode === 'SUBMIT' && sub.score != null" class="text-weight-medium">คะแนน {{ sub.score }}<span v-if="maxScore != null">/{{ maxScore }}</span></span>
      <q-spinner v-if="pending" size="18px" color="primary" />
    </div>
    <q-banner v-if="sub.compileLog" class="bg-purple-1 q-mb-sm" dense>
      <div class="text-caption text-weight-medium">Compilation output</div>
      <pre class="q-ma-none text-caption" style="white-space: pre-wrap">{{ sub.compileLog }}</pre>
    </q-banner>
    <q-list v-if="sub.results?.length" dense bordered separator class="rounded-borders">
      <q-expansion-item v-for="(r, i) in sub.results" :key="r.id" dense :icon="r.status === 'ACCEPTED' ? 'check_circle' : 'cancel'"
        :header-class="r.status === 'ACCEPTED' ? 'text-green' : 'text-red'" :label="`Test #${i + 1} — ${judgeStatusMeta[r.status].label}`"
        :caption="r.timeSec != null ? `${r.timeSec}s · ${r.memoryKb != null ? Math.round(r.memoryKb / 1024) + ' MB' : ''}` : ''">
        <q-card><q-card-section class="q-pt-none text-caption">
          <template v-if="testCaseFor(r.testCaseId)">
            <div class="text-grey">Input</div><pre class="code-block">{{ testCaseFor(r.testCaseId)!.input }}</pre>
            <div class="text-grey">Expected</div><pre class="code-block">{{ testCaseFor(r.testCaseId)!.expectedOutput }}</pre>
          </template>
          <div v-else class="text-grey">test case ซ่อน (นิสิตไม่เห็น input/expected)</div>
          <template v-if="r.stdout != null"><div class="text-grey">Your output</div><pre class="code-block">{{ r.stdout }}</pre></template>
          <template v-if="r.stderr"><div class="text-grey">stderr</div><pre class="code-block text-red">{{ r.stderr }}</pre></template>
        </q-card-section></q-card>
      </q-expansion-item>
    </q-list>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { judgeStatusMeta } from 'src/composables/useFormat';
import type { CodeSubmission, TestCase } from 'src/types';

const props = defineProps<{ sub: CodeSubmission; testCases?: TestCase[] | undefined; maxScore?: number | null | undefined }>();
const meta = computed(() => judgeStatusMeta[props.sub.status]);
const pending = computed(() => props.sub.status === 'QUEUED' || props.sub.status === 'RUNNING');
const testCaseFor = (id: string) => props.testCases?.find((t) => t.id === id);
</script>

<style scoped lang="scss">
.code-block {
  background: #0f172a;
  color: #38bdf8;
  padding: 8px 12px;
  border-radius: 8px;
  white-space: pre-wrap;
  margin: 4px 0 8px;
  font-size: 12px;
  font-family: 'JetBrains Mono', monospace !important;
  border: 1px solid #1e293b;
}
</style>
