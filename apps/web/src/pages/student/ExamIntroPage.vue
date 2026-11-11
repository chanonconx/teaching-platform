<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!exam" />
    <q-card v-if="exam" flat bordered style="max-width: 720px; margin: 0 auto">
      <q-card-section>
        <div class="text-h5">{{ exam.title }}</div>
        <div class="text-caption text-grey">{{ exam._count?.questions }} ข้อ · {{ exam.totalPoints }} คะแนน · {{ exam.durationMin ? `เวลาทำ ${exam.durationMin} นาที` : 'ไม่จับเวลา' }}</div>
      </q-card-section>
      <q-card-section v-if="exam.description" style="white-space: pre-wrap">{{ exam.description }}</q-card-section>
      <q-card-section>
        <div class="text-subtitle2 q-mb-xs">กติกา</div>
        <ul class="q-pl-md q-my-none">
          <li>เมื่อกด "เริ่มสอบ" ระบบจะเริ่มจับเวลาทันที{{ exam.durationMin ? ` (${exam.durationMin} นาที)` : '' }} และส่งอัตโนมัติเมื่อหมดเวลา</li>
          <li>คำตอบจะถูกบันทึกอัตโนมัติทุกครั้งที่เปลี่ยน</li>
          <li v-if="exam.shuffleQuestions || exam.shuffleOptions">ลำดับข้อ/ตัวเลือกจะถูกสลับ</li>
          <li v-if="exam.closeAt">ต้องส่งก่อน {{ fmtDate(exam.closeAt) }}</li>
        </ul>
      </q-card-section>
      <q-card-section v-if="exam.antiCheat">
        <q-banner class="bg-red-1" dense rounded>
          <template #avatar><q-icon name="gpp_maybe" color="red" /></template>
          <div class="text-weight-medium">ข้อสอบนี้เปิดระบบป้องกันการออกจากหน้าสอบ</div>
          <div class="text-caption">
            ห้ามสลับแท็บ ย่อหน้าต่าง หรือออกจากหน้าสอบ หากตรวจพบ การสอบจะถูก<b>ล็อกทันที</b>และแจ้งอาจารย์
            อาจารย์จะเป็นผู้ตัดสินใจว่าจะให้สอบต่อ สอบใหม่ หรือปิดการสอบ กรุณาปิดโปรแกรมอื่นและการแจ้งเตือนก่อนเริ่ม
          </div>
        </q-banner>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat label="กลับ" :to="{ name: 's-class', params: { id: exam.classId }, query: { tab: 'exams' } }" />
        <q-btn color="primary" unelevated icon="play_arrow" :label="exam.myAttempt ? 'เข้าสู่การสอบ' : 'เริ่มสอบ'" :loading="starting" :disable="!canStart" @click="start" />
      </q-card-actions>
      <q-card-section v-if="!canStart" class="text-caption text-negative q-pt-none">{{ reason }}</q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { examsApi } from 'src/api';
import { fmtDate } from 'src/composables/useFormat';
import type { Exam } from 'src/types';

const props = defineProps<{ eid: string }>();
const router = useRouter();
const exam = ref<Exam | null>(null);
const starting = ref(false);

const reason = computed(() => {
  const e = exam.value;
  if (!e) return '';
  const a = e.myAttempt;
  if (a && !['IN_PROGRESS', 'LOCKED'].includes(a.status)) return 'คุณส่งข้อสอบนี้แล้ว';
  if (e.openAt && new Date(e.openAt).getTime() > Date.now()) return `ยังไม่ถึงเวลาเปิดสอบ (${fmtDate(e.openAt)})`;
  if (e.closeAt && new Date(e.closeAt).getTime() <= Date.now()) return 'ปิดรับการสอบแล้ว';
  return '';
});
const canStart = computed(() => !!exam.value && !reason.value);

onMounted(async () => {
  exam.value = await examsApi.get(props.eid);
  const a = exam.value.myAttempt;
  if (a && !['IN_PROGRESS', 'LOCKED'].includes(a.status)) await router.replace({ name: 's-attempt-result', params: { id: a.id } });
});

async function start() {
  starting.value = true;
  try {
    const a = await examsApi.start(props.eid);
    await router.replace({ name: 's-attempt', params: { id: a.id } });
  } catch {
    starting.value = false;
  }
}
</script>
