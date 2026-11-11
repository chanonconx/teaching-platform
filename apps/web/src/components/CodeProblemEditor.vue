<template>
  <div class="q-gutter-md">
    <q-input :model-value="modelValue.statement" label="โจทย์ (markdown)" type="textarea" outlined autogrow
      @update:model-value="set('statement', String($event ?? ''))" :rules="[(v) => !!v || 'กรุณาใส่โจทย์']" />
    <div class="row q-col-gutter-md">
      <q-select class="col-12 col-sm-6" :model-value="modelValue.languages" label="ภาษาที่อนุญาต" outlined multiple use-chips
        :options="languageOptions" emit-value map-options @update:model-value="set('languages', $event)"
        :rules="[(v) => (v && v.length > 0) || 'เลือกอย่างน้อย 1 ภาษา']" />
      <q-input class="col-6 col-sm-3" :model-value="modelValue.timeLimitSec" label="เวลารันสูงสุด (วินาที)" type="number" step="0.5" outlined
        @update:model-value="set('timeLimitSec', Number($event))" />
      <q-input class="col-6 col-sm-3" :model-value="modelValue.memoryLimitMb" label="หน่วยความจำ (MB)" type="number" outlined
        @update:model-value="set('memoryLimitMb', Number($event))" />
    </div>

    <div>
      <div class="row items-center q-mb-xs">
        <div class="text-subtitle2">Test cases ({{ modelValue.testCases.length }})</div>
        <q-space />
        <q-btn dense flat color="primary" icon="add" label="เพิ่ม test case" @click="addCase" />
      </div>
      <q-card v-for="(tc, i) in modelValue.testCases" :key="i" flat bordered class="q-mb-sm">
        <q-card-section class="q-pa-sm">
          <div class="row items-center q-gutter-sm q-mb-xs">
            <div class="text-weight-medium">#{{ i + 1 }}</div>
            <q-toggle :model-value="tc.isSample" label="ตัวอย่าง (นิสิตเห็น)" dense @update:model-value="setCase(i, 'isSample', $event)" />
            <q-input :model-value="tc.weight" label="น้ำหนัก" type="number" dense outlined style="width: 110px" step="0.5"
              @update:model-value="setCase(i, 'weight', Number($event))" />
            <q-space />
            <q-btn dense flat round icon="delete" color="negative" @click="removeCase(i)" />
          </div>
          <div class="row q-col-gutter-sm">
            <q-input class="col-12 col-sm-6" :model-value="tc.input" label="Input (stdin)" type="textarea" outlined dense autogrow input-class="text-mono"
              @update:model-value="setCase(i, 'input', String($event ?? ''))" />
            <q-input class="col-12 col-sm-6" :model-value="tc.expectedOutput" label="Expected output" type="textarea" outlined dense autogrow input-class="text-mono"
              @update:model-value="setCase(i, 'expectedOutput', String($event ?? ''))" />
          </div>
        </q-card-section>
      </q-card>
      <div v-if="modelValue.testCases.length === 0" class="text-caption text-grey">ยังไม่มี test case — เพิ่มอย่างน้อย 1 ชุด</div>
    </div>
  </div>
</template>

<script lang="ts">
import type { CodeProblem, TestCase } from 'src/types';
export type CodeProblemForm = Partial<CodeProblem> & { testCases: TestCase[] };
export function emptyCodeProblem(): CodeProblemForm {
  return { statement: '', languages: ['PYTHON'], timeLimitSec: 2, memoryLimitMb: 128, testCases: [] };
}
</script>

<script setup lang="ts">
const props = defineProps<{ modelValue: CodeProblemForm }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: CodeProblemForm): void }>();

const languageOptions = [
  { label: 'Python 3', value: 'PYTHON' },
  { label: 'C', value: 'C' },
  { label: 'C++', value: 'CPP' },
  { label: 'Java', value: 'JAVA' },
  { label: 'JavaScript (Node)', value: 'JAVASCRIPT' },
];

function set<K extends keyof CodeProblemForm>(k: K, v: CodeProblemForm[K]) {
  emit('update:modelValue', { ...props.modelValue, [k]: v });
}
function setCase<K extends keyof TestCase>(i: number, k: K, v: TestCase[K]) {
  const testCases = props.modelValue.testCases.map((t, idx) => (idx === i ? { ...t, [k]: v } : t));
  set('testCases', testCases);
}
function addCase() {
  const n = props.modelValue.testCases.length;
  set('testCases', [...props.modelValue.testCases, { input: '', expectedOutput: '', isSample: n === 0, weight: 1, order: n }]);
}
function removeCase(i: number) {
  set('testCases', props.modelValue.testCases.filter((_, idx) => idx !== i).map((t, idx) => ({ ...t, order: idx })));
}
</script>
