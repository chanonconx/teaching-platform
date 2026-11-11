<template>
  <div class="code-problem-editor q-gutter-y-lg">
    <!-- Statement Section -->
    <div>
      <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">รายละเอียดโจทย์ / ข้อกำหนด (Markdown) *</div>
      <q-input
        :model-value="modelValue.statement"
        type="textarea"
        outlined
        dense
        rows="5"
        placeholder="อธิบายโจทย์ ข้อกำหนด ข้อมูลนำเข้า (Input) ข้อมูลส่งออก (Output) และตัวอย่างเงื่อนไข..."
        @update:model-value="set('statement', String($event ?? ''))"
        :rules="[(v) => !!v || 'กรุณากรอกโจทย์']"
      />
    </div>

    <!-- Execution Limits & Languages -->
    <div class="row q-col-gutter-md items-start">
      <div class="col-12 col-md-6">
        <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ภาษาที่อนุญาตให้นิสิตเลือกใช้ *</div>
        <q-select
          :model-value="modelValue.languages"
          outlined
          dense
          multiple
          use-chips
          :options="languageOptions"
          emit-value
          map-options
          placeholder="เลือกภาษาที่รองรับ"
          @update:model-value="set('languages', $event)"
          :rules="[(v) => (v && v.length > 0) || 'เลือกอย่างน้อย 1 ภาษา']"
        />
      </div>

      <div class="col-6 col-md-3">
        <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">เวลารันสูงสุดต่อเคส</div>
        <q-input
          :model-value="modelValue.timeLimitSec"
          type="number"
          step="0.5"
          min="0.5"
          outlined
          dense
          suffix="วินาที"
          @update:model-value="set('timeLimitSec', Number($event))"
        />
      </div>

      <div class="col-6 col-md-3">
        <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">หน่วยความจำสูงสุด</div>
        <q-input
          :model-value="modelValue.memoryLimitMb"
          type="number"
          step="16"
          min="16"
          outlined
          dense
          suffix="MB"
          @update:model-value="set('memoryLimitMb', Number($event))"
        />
      </div>
    </div>

    <!-- Test Cases Section -->
    <div class="testcases-section">
      <div class="row items-center justify-between q-mb-sm">
        <div class="row items-center">
          <q-icon name="playlist_add_check" size="20px" color="primary" class="q-mr-xs" />
          <span class="text-subtitle2 text-weight-bold text-dark">ชุดทดสอบ (Test Cases: {{ modelValue.testCases.length }})</span>
        </div>
        <q-btn
          unelevated
          no-caps
          size="sm"
          class="bg-gradient-primary text-white text-weight-bold q-px-sm"
          icon="add"
          label="เพิ่ม Test Case"
          @click="addCase"
        />
      </div>

      <!-- Empty Cases Box -->
      <div v-if="modelValue.testCases.length === 0" class="empty-cases-box text-center q-pa-lg">
        <q-icon name="terminal" size="36px" color="grey-5" />
        <div class="text-body2 text-weight-medium text-dark q-mt-xs">ยังไม่มีชุดทดสอบ</div>
        <div class="text-caption text-grey-6 q-mb-sm">ต้องเพิ่มชุดทดสอบอย่างน้อย 1 ชุดเพื่อให้ระบบ Judge0 ตรวจโค้ด</div>
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="add"
          size="sm"
          label="สร้าง Test Case ชุดแรก"
          @click="addCase"
        />
      </div>

      <!-- Test Cases List -->
      <div v-else class="q-gutter-y-md">
        <q-card v-for="(tc, i) in modelValue.testCases" :key="i" class="testcase-card shadow-1 overflow-hidden">
          <div class="bg-grey-1 q-px-md q-py-sm row items-center justify-between border-bottom" style="gap: 8px">
            <div class="col-12 col-sm-auto row items-center justify-between q-gutter-x-sm">
              <div class="row items-center q-gutter-x-xs no-wrap">
                <span class="case-number-badge">Case #{{ i + 1 }}</span>
                <q-toggle
                  :model-value="tc.isSample"
                  color="positive"
                  dense
                  label="ตัวอย่าง"
                  @update:model-value="setCase(i, 'isSample', $event)"
                >
                  <q-tooltip>เปิดเผย Input/Output นี้ให้นิสิตเห็นเป็นตัวอย่าง</q-tooltip>
                </q-toggle>
              </div>

              <!-- Mobile delete button on top right -->
              <div class="lt-sm">
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  icon="delete"
                  color="negative"
                  @click="removeCase(i)"
                />
              </div>
            </div>

            <div class="col-12 col-sm-auto row items-center justify-between justify-sm-end q-gutter-x-sm q-mt-xs q-mt-sm-none">
              <div class="row items-center no-wrap">
                <span class="text-caption text-grey-7 q-mr-xs">น้ำหนัก:</span>
                <q-input
                  :model-value="tc.weight"
                  type="number"
                  dense
                  outlined
                  class="bg-white"
                  style="width: 80px"
                  step="0.5"
                  min="0.1"
                  @update:model-value="setCase(i, 'weight', Number($event))"
                />
              </div>
              <q-btn
                flat
                dense
                round
                size="sm"
                icon="delete"
                color="negative"
                class="gt-xs"
                @click="removeCase(i)"
              >
                <q-tooltip>ลบเคสนี้</q-tooltip>
              </q-btn>
            </div>
          </div>

          <q-card-section class="q-pa-md">
            <div class="row q-col-gutter-md">
              <div class="col-12 col-sm-6">
                <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">ข้อมูลนำเข้า (Standard Input)</div>
                <q-input
                  :model-value="tc.input"
                  placeholder="เช่น 5\n1 2 3 4 5"
                  type="textarea"
                  outlined
                  dense
                  rows="3"
                  autogrow
                  input-class="code-textarea"
                  @update:model-value="setCase(i, 'input', String($event ?? ''))"
                />
              </div>

              <div class="col-12 col-sm-6">
                <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">ผลลัพธ์ที่ถูกต้อง (Expected Output)</div>
                <q-input
                  :model-value="tc.expectedOutput"
                  placeholder="เช่น 15"
                  type="textarea"
                  outlined
                  dense
                  rows="3"
                  autogrow
                  input-class="code-textarea"
                  @update:model-value="setCase(i, 'expectedOutput', String($event ?? ''))"
                />
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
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
  { label: 'JavaScript (Node.js)', value: 'JAVASCRIPT' },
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

<style scoped lang="scss">
.testcase-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid #e2e8f0;
}

.case-number-badge {
  background: #eef2ff;
  color: #4f46e5;
  font-weight: 700;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: var(--radius-badge, 10px);
  font-family: 'JetBrains Mono', monospace;
}

.empty-cases-box {
  background: #f8fafc;
  border-radius: var(--radius-card, 12px);
  border: 1px dashed #cbd5e1;
}

:deep(.code-textarea) {
  font-family: 'JetBrains Mono', monospace !important;
  font-size: 13px !important;
  line-height: 1.4 !important;
}

.border-bottom {
  border-bottom: 1px solid #f1f5f9;
}
</style>
