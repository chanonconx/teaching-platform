<template>
  <div>
    <q-card v-for="(q, i) in attempt.questions" :key="q.id" flat bordered class="q-mb-sm">
      <q-card-section class="q-pb-xs">
        <div class="row items-center">
          <div class="text-subtitle2">ข้อ {{ i + 1 }} <span class="text-grey">({{ typeLabel[q.type] }} · {{ q.points }} คะแนน)</span></div>
          <q-space />
          <q-chip v-if="ans(q.id)?.score != null" dense :color="ans(q.id)!.isCorrect ? 'green' : (ans(q.id)!.score ?? 0) > 0 ? 'orange' : 'red'" text-color="white">
            {{ ans(q.id)!.score }}/{{ q.points }}
          </q-chip>
          <q-chip v-else dense color="grey-4">รอตรวจ</q-chip>
        </div>
        <div style="white-space: pre-wrap" class="q-mt-xs">{{ q.prompt }}</div>
      </q-card-section>
      <q-card-section class="q-pt-xs">
        <template v-if="q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE'">
          <div v-for="o in q.options" :key="o.id" class="row items-center q-gutter-xs">
            <q-icon :name="o.id === ans(q.id)?.optionId ? 'radio_button_checked' : 'radio_button_unchecked'" :color="o.id === ans(q.id)?.optionId ? 'primary' : 'grey'" />
            <span :class="{ 'text-green text-weight-medium': o.isCorrect }">{{ o.text }}</span>
            <q-icon v-if="o.isCorrect" name="check" color="green" size="xs" />
          </div>
        </template>
        <template v-else-if="q.type === 'FILL_BLANK'">
          <div>คำตอบ: <b>{{ ans(q.id)?.text || '-' }}</b></div>
          <div v-if="q.acceptedAnswers?.length" class="text-caption text-green">เฉลย: {{ q.acceptedAnswers.join(' / ') }}</div>
        </template>
        <template v-else-if="q.type === 'ESSAY'">
          <div class="bg-grey-1 q-pa-sm rounded-borders" style="white-space: pre-wrap">{{ ans(q.id)?.text || '(ไม่ได้ตอบ)' }}</div>
          <div v-if="ans(q.id)?.feedback" class="text-caption q-mt-xs"><q-icon name="comment" /> {{ ans(q.id)!.feedback }}</div>
          <div v-if="gradable" class="row q-col-gutter-sm q-mt-sm items-center">
            <q-input class="col-3" :model-value="draft[q.id]?.score ?? ans(q.id)?.score ?? 0" type="number" dense outlined :label="`คะแนน (เต็ม ${q.points})`" step="0.5"
              @update:model-value="setDraft(q.id, 'score', Number($event))" />
            <q-input class="col-6" :model-value="draft[q.id]?.feedback ?? ans(q.id)?.feedback ?? ''" dense outlined label="ความคิดเห็น" @update:model-value="setDraft(q.id, 'feedback', String($event ?? ''))" />
            <q-btn class="col-auto" color="primary" unelevated dense label="บันทึก" :loading="saving === q.id" @click="$emit('grade', q.id, draft[q.id]?.score ?? ans(q.id)?.score ?? 0, draft[q.id]?.feedback ?? ans(q.id)?.feedback ?? '')" />
          </div>
        </template>
        <template v-else-if="q.type === 'CODE'">
          <div class="text-caption text-grey">โจทย์เขียนโปรแกรม · คะแนนจากระบบตรวจอัตโนมัติ</div>
          <q-btn v-if="ans(q.id)?.codeSubmissionId" flat dense color="deep-purple" icon="code" label="ดูโค้ดที่ส่ง" @click="$emit('view-code', ans(q.id)!.codeSubmissionId!)" />
          <div v-else class="text-caption">ไม่ได้ส่งโค้ด</div>
        </template>
      </q-card-section>
    </q-card>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import type { ExamAttempt, ExamAnswer, QuestionType } from 'src/types';

const props = defineProps<{ attempt: ExamAttempt; gradable?: boolean; saving?: string | null }>();
defineEmits<{ (e: 'grade', questionId: string, score: number, feedback: string): void; (e: 'view-code', codeSubmissionId: string): void }>();

const typeLabel: Record<QuestionType, string> = { MULTIPLE_CHOICE: 'ปรนัย', TRUE_FALSE: 'ถูก/ผิด', FILL_BLANK: 'เติมคำ', ESSAY: 'อัตนัย', CODE: 'เขียนโปรแกรม' };
const ans = (qid: string): ExamAnswer | undefined => props.attempt.answers?.find((a) => a.questionId === qid);
const draft = reactive<Record<string, { score?: number; feedback?: string }>>({});
function setDraft(qid: string, k: 'score' | 'feedback', v: number | string) {
  draft[qid] = { ...draft[qid], [k]: v };
}
</script>
