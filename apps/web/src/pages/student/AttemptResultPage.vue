<template>
  <q-page class="page-container">
    <div style="max-width: 1100px; width: 100%; margin: 0 auto">
      <q-inner-loading :showing="!attempt" />
      <template v-if="attempt">
        <!-- Breadcrumbs -->
        <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
          <template #separator>
            <q-icon size="14px" name="chevron_right" color="grey-5" />
          </template>
          <q-breadcrumbs-el label="ชั้นเรียน" icon="school" :to="{ name: 's-classes' }" />
          <q-breadcrumbs-el label="ข้อสอบ" icon="quiz" :to="{ name: 's-class', params: { id: attempt.exam!.classId }, query: { tab: 'exams' } }" />
          <q-breadcrumbs-el :label="attempt.exam!.title" class="text-weight-bold text-dark" />
        </q-breadcrumbs>

        <!-- Result Overview Card -->
        <q-card class="result-card shadow-1 q-mb-lg overflow-hidden">
          <div class="bg-gradient-header text-white q-pa-lg">
            <div class="row items-center justify-between" style="gap: 12px">
              <div>
                <span class="exam-pill q-mb-xs">ผลการสอบ</span>
                <div class="text-h5 text-weight-bold q-mt-xs">{{ attempt.exam!.title }}</div>
                <div class="text-caption text-indigo-1 q-mt-xs">
                  ส่งคำตอบเมื่อ {{ fmtDate(attempt.submittedAt) }} · ความพยายามครั้งที่ {{ attempt.attemptNo }}
                </div>
              </div>
              <q-chip
                dense
                rounded
                :color="attemptStatusMeta[attempt.status].color"
                text-color="white"
                class="text-weight-bold q-px-md q-py-sm"
              >
                {{ statusText }}
              </q-chip>
            </div>
          </div>

          <!-- Score Metrics Row -->
          <q-card-section v-if="attempt.exam!.showResult" class="q-pa-lg">
            <div class="row q-col-gutter-md text-center">
              <div class="col-12 col-sm-4">
                <div class="score-box q-pa-md bg-indigo-1">
                  <div class="text-caption text-grey-7">คะแนนรวมทั้งหมด</div>
                  <div class="text-h4 text-weight-bold text-primary q-mt-xs">
                    {{ attempt.totalScore ?? '-' }} <span class="text-h6 text-grey">/ {{ attempt.totalPoints }}</span>
                  </div>
                </div>
              </div>

              <div class="col-12 col-sm-4">
                <div class="score-box q-pa-md bg-teal-1">
                  <div class="text-caption text-grey-7">ตรวจอัตโนมัติ (ปรนัย)</div>
                  <div class="text-h5 text-weight-bold text-teal-9 q-mt-xs">
                    {{ attempt.autoScore ?? '-' }} <span class="text-caption text-grey">คะแนน</span>
                  </div>
                </div>
              </div>

              <div class="col-12 col-sm-4">
                <div class="score-box q-pa-md bg-purple-1">
                  <div class="text-caption text-grey-7">ตรวจโดยอาจารย์ (อัตนัย)</div>
                  <div class="text-h5 text-weight-bold text-accent q-mt-xs">
                    {{ attempt.status === 'SUBMITTED' ? 'รอตรวจ' : `${attempt.manualScore ?? 0} คะแนน` }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Anti-Cheat Violation Alert -->
            <div v-if="attempt.violations?.length" class="q-mt-lg">
              <q-banner dense rounded class="bg-amber-1 text-amber-9 q-pa-md" style="border: 1px solid #fde68a">
                <template #avatar><q-icon name="warning" color="warning" size="24px" /></template>
                ระบบบันทึกพบการออกจากหน้าต่างสอบจำนวน <b>{{ attempt.violations.length }} ครั้ง</b> ระหว่างการทำข้อสอบ
              </q-banner>
            </div>
          </q-card-section>

          <q-card-section v-else class="text-center q-pa-lg text-grey-7">
            <q-icon name="visibility_off" size="36px" color="grey-5" class="q-mb-xs" />
            <div class="text-subtitle1 text-weight-medium">อาจารย์ยังไม่เปิดให้ดูผลคะแนนในขณะนี้</div>
          </q-card-section>
        </q-card>

        <!-- Question Review Component -->
        <AttemptReview v-if="attempt.exam!.showResult && attempt.status !== 'IN_PROGRESS'" :attempt="attempt" />
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { examsApi } from 'src/api';
import { attemptStatusMeta, fmtDate } from 'src/composables/useFormat';
import type { ExamAttempt } from 'src/types';
import AttemptReview from 'components/AttemptReview.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const attempt = ref<ExamAttempt | null>(null);

const statusText = computed(() => {
  const s = attempt.value?.status;
  if (s === 'SUBMITTED') return 'ส่งแล้ว · รออาจารย์ตรวจข้อเขียน';
  if (s === 'CLOSED') return 'อาจารย์ปิดการสอบ';
  return s ? attemptStatusMeta[s].label : '';
});

onMounted(async () => {
  attempt.value = await examsApi.attempt(props.id);
  if (['IN_PROGRESS', 'LOCKED'].includes(attempt.value.status)) {
    await router.replace({ name: 's-attempt', params: { id: props.id } });
  }
});
</script>

<style scoped lang="scss">
.result-card {
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.exam-pill {
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 10px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  display: inline-block;
}

.score-box {
  border-radius: 14px;
}
</style>
