<template>
  <q-page class="page-container">
    <div style="max-width: 900px; width: 100%; margin: 0 auto">
      <q-inner-loading :showing="!exam" />

      <q-card v-if="exam" class="intro-card shadow-1 overflow-hidden">
        <!-- Header Banner -->
        <div class="bg-gradient-header text-white q-pa-lg">
          <div class="row items-center q-gutter-x-sm q-mb-xs">
            <span class="info-pill">{{ exam._count?.questions ?? 0 }} ข้อ</span>
            <span class="info-pill">เต็ม {{ exam.totalPoints }} คะแนน</span>
            <span class="info-pill">{{ exam.durationMin ? `เวลาทำ ${exam.durationMin} นาที` : 'ไม่จำกัดเวลา' }}</span>
          </div>
          <div class="text-h5 text-weight-bold q-mt-sm">{{ exam.title }}</div>
          <div v-if="exam.description" class="text-caption text-indigo-1 q-mt-xs" style="white-space: pre-wrap">
            {{ exam.description }}
          </div>
        </div>

        <q-card-section class="q-pa-lg q-gutter-y-md">
          <!-- Rules & Requirements -->
          <div class="rules-box q-pa-md">
            <div class="text-subtitle2 text-weight-bold text-dark q-mb-sm row items-center">
              <q-icon name="rule" color="primary" size="20px" class="q-mr-xs" /> ข้อตกลงและกติกาการสอบ
            </div>
            <div class="q-gutter-y-sm text-body2 text-grey-8">
              <div class="row items-center">
                <q-icon name="check_circle" color="positive" size="18px" class="q-mr-sm" />
                <span>เมื่อกด <b>"เริ่มทำข้อสอบ"</b> ระบบจะเริ่มนับเวลาถอยหลังทันที และจะส่งคำตอบอัตโนมัติเมื่อหมดเวลา</span>
              </div>
              <div class="row items-center">
                <q-icon name="cloud_done" color="primary" size="18px" class="q-mr-sm" />
                <span>คำตอบของคุณจะถูกบันทึกอัตโนมัติ (Autosave) ทุกครั้งที่มีการเลือกหรือพิมพ์คำตอบ</span>
              </div>
              <div v-if="exam.shuffleQuestions || exam.shuffleOptions" class="row items-center">
                <q-icon name="shuffle" color="accent" size="18px" class="q-mr-sm" />
                <span>ลำดับข้อสอบและตัวเลือกจะถูกสุ่มสลับตามระบบจัดสอบ</span>
              </div>
              <div v-if="exam.closeAt" class="row items-center">
                <q-icon name="alarm" color="amber-9" size="18px" class="q-mr-sm" />
                <span>ต้องส่งคำตอบก่อนเวลา {{ fmtDate(exam.closeAt) }}</span>
              </div>
            </div>
          </div>

          <!-- Anti-cheat Alert Banner -->
          <div v-if="exam.antiCheat" class="anticheat-alert q-pa-md">
            <div class="row items-center text-negative text-subtitle2 text-weight-bold q-mb-xs">
              <q-icon name="security" size="22px" class="q-mr-xs" />
              ข้อสอบนี้เปิดระบบตรวจจับการทุจริต (Anti-Cheat & Tab Guard)
            </div>
            <div class="text-caption text-grey-8">
              • ระบบจะตรวจจับการสลับแท็บเบราว์เซอร์ ย่อหน้าต่าง หรือสลับหน้าจอไปโปรแกรมอื่น<br />
              • หากตรวจพบ การสอบจะถูก <b>ล็อกทันที (Locked)</b> และส่งสัญญาณแจ้งเตือนไปยังอาจารย์ผู้สอน<br />
              • อาจารย์จะเป็นผู้ตัดสินใจว่าอนุญาตให้ <b>สอบต่อ / เริ่มสอบใหม่ / ปิดการสอบ</b><br />
              • กรุณาปิดโปรแกรมสื่อสารและการแจ้งเตือนทุกชนิดก่อนเริ่มการสอบ
            </div>
          </div>
        </q-card-section>

        <q-separator />

        <!-- Card Actions -->
        <q-card-actions align="between" class="q-pa-md bg-grey-1">
          <q-btn
            flat
            no-caps
            label="กลับไปยังหน้ารายการ"
            color="grey-8"
            icon="arrow_back"
            :to="{ name: 's-class', params: { id: exam.classId }, query: { tab: 'exams' } }"
          />

          <div class="row items-center q-gutter-x-sm">
            <span v-if="!canStart" class="text-caption text-negative text-weight-medium">{{ reason }}</span>
            <q-btn
              unelevated
              class="bg-gradient-teal text-white text-weight-bold q-px-lg shadow-1"
              icon="play_arrow"
              :label="exam.myAttempt ? 'เข้าสู่ห้องสอบเดิม' : 'เริ่มทำข้อสอบ'"
              :loading="starting"
              :disable="!canStart"
              @click="start"
            />
          </div>
        </q-card-actions>
      </q-card>
    </div>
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
  if (a && !['IN_PROGRESS', 'LOCKED'].includes(a.status)) return 'คุณได้ส่งข้อสอบนี้เรียบร้อยแล้ว';
  if (e.openAt && new Date(e.openAt).getTime() > Date.now()) return `ยังไม่ถึงเวลาเปิดสอบ (${fmtDate(e.openAt)})`;
  if (e.closeAt && new Date(e.closeAt).getTime() <= Date.now()) return 'หมดเวลาเปิดสอบแล้ว';
  return '';
});
const canStart = computed(() => !!exam.value && !reason.value);

onMounted(async () => {
  exam.value = await examsApi.get(props.eid);
  const a = exam.value.myAttempt;
  if (a && !['IN_PROGRESS', 'LOCKED'].includes(a.status)) {
    await router.replace({ name: 's-attempt-result', params: { id: a.id } });
  }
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

<style scoped lang="scss">
.intro-card {
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.info-pill {
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
  padding: 3px 12px;
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 500;
}

.rules-box {
  background: #f8fafc;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
}

.anticheat-alert {
  background: #fdf2f2;
  border-radius: 14px;
  border: 1px solid #fecaca;
}
</style>
