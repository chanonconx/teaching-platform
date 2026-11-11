<template>
  <div>
    <q-card v-for="(q, i) in modelValue" :key="i" flat bordered class="q-mb-md">
      <q-card-section class="q-pb-xs">
        <div class="row items-center q-gutter-sm">
          <q-btn flat dense round icon="arrow_upward" :disable="i === 0" @click="move(i, -1)" />
          <q-btn flat dense round icon="arrow_downward" :disable="i === modelValue.length - 1" @click="move(i, 1)" />
          <div class="text-subtitle2">ข้อ {{ i + 1 }}</div>
          <q-select :model-value="q.type" :options="typeOptions" emit-value map-options dense outlined style="min-width: 180px" :disable="locked" @update:model-value="setType(i, $event)" />
          <q-input :model-value="q.points" type="number" dense outlined label="คะแนน" style="width: 100px" step="0.5" :disable="locked" @update:model-value="set(i, 'points', Number($event))" />
          <q-space />
          <q-btn flat dense round icon="content_copy" :disable="locked" @click="duplicate(i)"><q-tooltip>ทำซ้ำ</q-tooltip></q-btn>
          <q-btn flat dense round icon="delete" color="negative" :disable="locked" @click="remove(i)" />
        </div>
      </q-card-section>
      <q-card-section class="q-pt-xs q-gutter-sm">
        <q-input :model-value="q.prompt" type="textarea" autogrow outlined dense label="โจทย์ *" :disable="locked" @update:model-value="set(i, 'prompt', String($event ?? ''))" />

        <!-- ปรนัย / ถูกผิด -->
        <template v-if="q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE'">
          <div class="text-caption text-grey">ตัวเลือก (ติ๊กเฉลย)</div>
          <div v-for="(o, j) in q.options" :key="j" class="row items-center q-gutter-xs q-mb-xs">
            <q-radio :model-value="correctIndex(q)" :val="j" dense :disable="locked" @update:model-value="setCorrect(i, $event)" />
            <q-input class="col" :model-value="o.text" dense outlined :label="`ตัวเลือก ${j + 1}`" :disable="locked || q.type === 'TRUE_FALSE'" @update:model-value="setOption(i, j, String($event ?? ''))" />
            <q-btn v-if="q.type === 'MULTIPLE_CHOICE'" flat dense round icon="close" :disable="locked || q.options.length <= 2" @click="removeOption(i, j)" />
          </div>
          <q-btn v-if="q.type === 'MULTIPLE_CHOICE'" flat dense color="primary" icon="add" label="เพิ่มตัวเลือก" :disable="locked" @click="addOption(i)" />
        </template>

        <!-- เติมคำ -->
        <template v-else-if="q.type === 'FILL_BLANK'">
          <q-select :model-value="q.acceptedAnswers" use-input use-chips multiple hide-dropdown-icon input-debounce="0" new-value-mode="add-unique" dense outlined
            label="คำตอบที่ยอมรับ (พิมพ์แล้ว Enter เพิ่มได้หลายค่า ไม่สนตัวพิมพ์เล็ก-ใหญ่)" :disable="locked" @update:model-value="set(i, 'acceptedAnswers', $event)" />
        </template>

        <!-- อัตนัย -->
        <div v-else-if="q.type === 'ESSAY'" class="text-caption text-grey">อาจารย์ตรวจให้คะแนนเองหลังนิสิตส่ง</div>

        <!-- โค้ด -->
        <template v-else-if="q.type === 'CODE'">
          <q-separator class="q-my-sm" />
          <CodeProblemEditor :model-value="q.codeProblem as CodeProblemForm" @update:model-value="set(i, 'codeProblem', $event)" />
        </template>
      </q-card-section>
    </q-card>

    <div class="row q-gutter-sm">
      <q-btn v-for="t in typeOptions" :key="t.value" outline color="primary" :icon="t.icon" :label="`+ ${t.label}`" :disable="locked" @click="add(t.value)" />
    </div>
    <div v-if="modelValue.length === 0" class="text-caption text-grey q-mt-sm">ยังไม่มีคำถาม กดปุ่มด้านบนเพื่อเพิ่ม</div>
  </div>
</template>

<script setup lang="ts">
import type { ExamQuestion, QuestionType } from 'src/types';
import CodeProblemEditor, { emptyCodeProblem, type CodeProblemForm } from './CodeProblemEditor.vue';

const props = defineProps<{ modelValue: ExamQuestion[]; locked?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: ExamQuestion[]): void }>();

const typeOptions: { label: string; value: QuestionType; icon: string }[] = [
  { label: 'ปรนัย', value: 'MULTIPLE_CHOICE', icon: 'radio_button_checked' },
  { label: 'ถูก/ผิด', value: 'TRUE_FALSE', icon: 'rule' },
  { label: 'เติมคำ', value: 'FILL_BLANK', icon: 'short_text' },
  { label: 'อัตนัย', value: 'ESSAY', icon: 'notes' },
  { label: 'เขียนโปรแกรม', value: 'CODE', icon: 'code' },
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
