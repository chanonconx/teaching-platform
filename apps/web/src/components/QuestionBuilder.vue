<template>
  <div class="question-builder q-gutter-y-md">
    <div v-if="modelValue.length === 0" class="empty-questions-box text-center q-pa-xl">
      <q-icon name="quiz" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-bold text-dark q-mt-sm">ยังไม่มีคำถามในชุดข้อสอบ</div>
      <div class="text-caption text-grey-6 q-mb-md">เลือกรูปแบบข้อสอบด้านล่างเพื่อเริ่มสร้างคำถามข้อแรก</div>
    </div>

    <!-- Question Cards List -->
    <q-card
      v-for="(q, i) in modelValue"
      :key="i"
      class="question-item-card shadow-1 overflow-hidden"
    >
      <!-- Question Card Header (Fully Responsive on Mobile & Desktop) -->
      <div class="question-header-bar q-pa-sm q-px-md border-bottom bg-grey-1">
        <div class="row items-center justify-between" style="gap: 8px">
          <!-- Top / Left Bar: Arrows, Question Badge & Mobile Actions -->
          <div class="col-12 col-sm-auto row items-center justify-between q-gutter-x-sm">
            <div class="row items-center q-gutter-x-xs no-wrap">
              <q-btn flat dense round size="sm" icon="arrow_upward" :disable="i === 0" @click="move(i, -1)">
                <q-tooltip>เลื่อนขึ้น</q-tooltip>
              </q-btn>
              <q-btn flat dense round size="sm" icon="arrow_downward" :disable="i === modelValue.length - 1" @click="move(i, 1)">
                <q-tooltip>เลื่อนลง</q-tooltip>
              </q-btn>
              <span class="question-num-badge">ข้อ {{ i + 1 }}</span>
            </div>

            <!-- Mobile actions (copy, delete) on top right -->
            <div class="row items-center q-gutter-x-xs lt-sm no-wrap">
              <q-btn flat dense round size="sm" icon="content_copy" color="grey-7" :disable="locked" @click="duplicate(i)">
                <q-tooltip>คัดลอกข้อนี้</q-tooltip>
              </q-btn>
              <q-btn flat dense round size="sm" icon="delete" color="negative" :disable="locked" @click="remove(i)">
                <q-tooltip>ลบข้อนี้</q-tooltip>
              </q-btn>
            </div>
          </div>

          <!-- Type Select, Points & Desktop Actions -->
          <div class="col-12 col-sm row items-center q-gutter-x-sm q-mt-xs q-mt-sm-none">
            <q-select
              :model-value="q.type"
              :options="typeOptions"
              emit-value
              map-options
              dense
              outlined
              class="col bg-white"
              style="min-width: 140px"
              :disable="locked"
              @update:model-value="setType(i, $event)"
            />

            <div class="row items-center no-wrap col-auto">
              <q-input
                :model-value="q.points"
                type="number"
                dense
                outlined
                class="bg-white"
                style="width: 110px"
                step="0.5"
                min="0.5"
                suffix="คะแนน"
                :disable="locked"
                @update:model-value="set(i, 'points', Number($event))"
              />
            </div>

            <!-- Desktop actions (copy, delete) -->
            <div class="row items-center q-gutter-x-xs gt-xs col-auto">
              <q-btn flat dense round size="sm" icon="content_copy" color="grey-7" :disable="locked" @click="duplicate(i)">
                <q-tooltip>คัดลอกข้อนี้</q-tooltip>
              </q-btn>
              <q-btn flat dense round size="sm" icon="delete" color="negative" :disable="locked" @click="remove(i)">
                <q-tooltip>ลบข้อนี้</q-tooltip>
              </q-btn>
            </div>
          </div>
        </div>
      </div>

      <!-- Question Card Body -->
      <q-card-section class="q-pa-md q-gutter-y-md">
        <div>
          <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">โจทย์คำถาม *</div>
          <q-input
            :model-value="q.prompt"
            type="textarea"
            rows="3"
            autogrow
            outlined
            dense
            placeholder="พิมพ์คำถาม หรือข้อความที่ต้องการถามนิสิต..."
            :disable="locked"
            @update:model-value="set(i, 'prompt', String($event ?? ''))"
          />
        </div>

        <!-- Multiple Choice / True-False -->
        <template v-if="q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE'">
          <div>
            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs row items-center">
              <q-icon name="radio_button_checked" size="16px" color="primary" class="q-mr-xs" />
              ตัวเลือกคำตอบ (เลือกข้อที่ถูกต้องเป็นเฉลย)
            </div>
            <div class="q-gutter-y-sm">
              <div v-for="(o, j) in q.options" :key="j" class="row items-center q-gutter-x-sm">
                <q-radio
                  :model-value="correctIndex(q)"
                  :val="j"
                  dense
                  color="positive"
                  :disable="locked"
                  @update:model-value="setCorrect(i, $event)"
                >
                  <q-tooltip>กำหนดให้ตัวเลือกนี้เป็นคำตอบที่ถูกต้อง</q-tooltip>
                </q-radio>
                <q-input
                  class="col"
                  :model-value="o.text"
                  dense
                  outlined
                  :placeholder="`ตัวเลือกที่ ${j + 1}`"
                  :disable="locked || q.type === 'TRUE_FALSE'"
                  @update:model-value="setOption(i, j, String($event ?? ''))"
                />
                <q-btn
                  v-if="q.type === 'MULTIPLE_CHOICE'"
                  flat
                  dense
                  round
                  size="sm"
                  icon="close"
                  color="grey-6"
                  :disable="locked || q.options.length <= 2"
                  @click="removeOption(i, j)"
                />
              </div>
            </div>
            <q-btn
              v-if="q.type === 'MULTIPLE_CHOICE'"
              flat
              dense
              no-caps
              color="primary"
              icon="add"
              label="เพิ่มตัวเลือกใหม่"
              class="q-mt-sm"
              :disable="locked"
              @click="addOption(i)"
            />
          </div>
        </template>

        <!-- Fill Blank -->
        <template v-else-if="q.type === 'FILL_BLANK'">
          <div>
            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">คำตอบที่ยอมรับ (เฉลย)</div>
            <q-select
              :model-value="q.acceptedAnswers"
              use-input
              use-chips
              multiple
              hide-dropdown-icon
              input-debounce="0"
              new-value-mode="add-unique"
              dense
              outlined
              placeholder="พิมพ์คำตอบแล้วกด Enter เพื่อเพิ่มเฉลย (ระบบไม่สนใจพิมพ์เล็ก-ใหญ่)"
              :disable="locked"
              @update:model-value="set(i, 'acceptedAnswers', $event)"
            />
          </div>
        </template>

        <!-- Essay -->
        <div v-else-if="q.type === 'ESSAY'" class="bg-grey-1 q-pa-sm rounded-borders text-caption text-grey-8 row items-center">
          <q-icon name="info" size="16px" color="primary" class="q-mr-xs" />
          ข้อสอบประเภทอัตนัย นิสิตจะพิมพ์คำตอบแบบยาว และอาจารย์สามารถตรวจให้คะแนนได้ในหน้า "ตรวจข้อสอบ" หลังส่ง
        </div>

        <!-- Code -->
        <template v-else-if="q.type === 'CODE'">
          <q-separator />
          <div>
            <div class="text-subtitle2 text-weight-bold text-dark q-mb-sm row items-center">
              <q-icon name="terminal" size="18px" color="accent" class="q-mr-xs" />
              โจทย์เขียนโปรแกรมและการทดสอบ
            </div>
            <CodeProblemEditor :model-value="q.codeProblem as CodeProblemForm" @update:model-value="set(i, 'codeProblem', $event)" />
          </div>
        </template>
      </q-card-section>
    </q-card>

    <!-- Add Question Type Buttons -->
    <div class="add-question-bar q-pa-md bg-white shadow-1">
      <div class="text-caption text-weight-bold text-grey-7 q-mb-xs">เพิ่มข้อสอบใหม่:</div>
      <div class="row q-gutter-sm">
        <q-btn
          v-for="t in typeOptions"
          :key="t.value"
          outline
          no-caps
          color="primary"
          :icon="t.icon"
          :label="`+ ${t.label}`"
          :disable="locked"
          class="q-px-sm"
          @click="add(t.value)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ExamQuestion, QuestionType } from 'src/types';
import CodeProblemEditor, { emptyCodeProblem, type CodeProblemForm } from './CodeProblemEditor.vue';

const props = defineProps<{ modelValue: ExamQuestion[]; locked?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: ExamQuestion[]): void }>();

const typeOptions: { label: string; value: QuestionType; icon: string }[] = [
  { label: 'ปรนัย (Multiple Choice)', value: 'MULTIPLE_CHOICE', icon: 'radio_button_checked' },
  { label: 'ถูก/ผิด (True/False)', value: 'TRUE_FALSE', icon: 'rule' },
  { label: 'เติมคำ (Fill in Blank)', value: 'FILL_BLANK', icon: 'short_text' },
  { label: 'อัตนัย (Essay)', value: 'ESSAY', icon: 'notes' },
  { label: 'เขียนโปรแกรม (Code)', value: 'CODE', icon: 'code' },
];

function blank(type: QuestionType, order: number): ExamQuestion {
  const base: ExamQuestion = { type, order, prompt: '', points: 1, acceptedAnswers: [], options: [] };
  if (type === 'MULTIPLE_CHOICE') base.options = [0, 1, 2, 3].map((j) => ({ text: '', isCorrect: j === 0, order: j }));
  if (type === 'TRUE_FALSE') base.options = [{ text: 'ถูก', isCorrect: true, order: 0 }, { text: 'ผิด', isCorrect: false, order: 1 }];
  if (type === 'CODE') base.codeProblem = emptyCodeProblem();
  return base;
}

const update = (qs: ExamQuestion[]) => emit('update:modelValue', qs.map((q, i) => ({ ...q, order: i })));
const set = <K extends keyof ExamQuestion>(i: number, k: K, v: ExamQuestion[K]) =>
  update(props.modelValue.map((q, idx) => (idx === i ? { ...q, [k]: v } : q)));

function add(type: QuestionType) {
  update([...props.modelValue, blank(type, props.modelValue.length)]);
}
function remove(i: number) {
  update(props.modelValue.filter((_, idx) => idx !== i));
}
function duplicate(i: number) {
  const { id: _id, ...src } = props.modelValue[i]!;
  const copy = JSON.parse(JSON.stringify(src)) as ExamQuestion;
  copy.options = copy.options.map(({ id: _oid, ...o }) => o);
  const qs = [...props.modelValue];
  qs.splice(i + 1, 0, copy);
  update(qs);
}
function move(i: number, d: number) {
  const qs = [...props.modelValue];
  const [q] = qs.splice(i, 1);
  qs.splice(i + d, 0, q!);
  update(qs);
}
function setType(i: number, type: QuestionType) {
  const q = props.modelValue[i]!;
  update(props.modelValue.map((x, idx) => (idx === i ? { ...blank(type, i), prompt: q.prompt, points: q.points } : x)));
}
const correctIndex = (q: ExamQuestion) => Math.max(0, q.options.findIndex((o) => o.isCorrect));
function setCorrect(i: number, j: number) {
  set(i, 'options', props.modelValue[i]!.options.map((o, idx) => ({ ...o, isCorrect: idx === j })));
}
function setOption(i: number, j: number, text: string) {
  set(i, 'options', props.modelValue[i]!.options.map((o, idx) => (idx === j ? { ...o, text } : o)));
}
function addOption(i: number) {
  const opts = props.modelValue[i]!.options;
  set(i, 'options', [...opts, { text: '', isCorrect: false, order: opts.length }]);
}
function removeOption(i: number, j: number) {
  const opts = props.modelValue[i]!.options.filter((_, idx) => idx !== j).map((o, idx) => ({ ...o, order: idx }));
  if (!opts.some((o) => o.isCorrect) && opts[0]) opts[0].isCorrect = true;
  set(i, 'options', opts);
}
</script>

<style scoped lang="scss">
.question-item-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.question-num-badge {
  background: #eef2ff;
  color: #4f46e5;
  font-weight: 700;
  font-size: 13px;
  padding: 4px 10px;
  border-radius: var(--radius-badge, 10px);
}

.empty-questions-box {
  background: #ffffff;
  border-radius: var(--radius-card, 12px);
  border: 1px dashed #cbd5e1;
}

.add-question-bar {
  border-radius: var(--radius-card, 12px);
  border: 1px solid #e2e8f0;
}

.border-bottom {
  border-bottom: 1px solid #f1f5f9;
}
</style>
