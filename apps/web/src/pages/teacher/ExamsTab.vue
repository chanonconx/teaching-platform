<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md" style="gap: 12px">
      <div>
        <div class="text-subtitle1 text-weight-bold text-dark">ชุดแบบทดสอบและข้อสอบ ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">สร้างข้อสอบ 5 รูปแบบ ตรวจข้อสอบ และติดตาม Live Monitor ป้องกันทุจริต</div>
      </div>
      <q-btn
        class="bg-gradient-primary text-white text-weight-bold shadow-1 full-width-xs"
        icon="add"
        label="สร้างข้อสอบใหม่"
        unelevated
        :to="{ name: 't-exam-new', params: { id: classId } }"
      />
    </div>

    <q-inner-loading :showing="loading" />

    <div v-if="!loading && rows.length === 0" class="text-center q-pa-xl empty-box">
      <q-icon name="quiz" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">ยังไม่มีข้อสอบในชั้นเรียนนี้</div>
      <div class="text-caption text-grey">กดปุ่ม "สร้างข้อสอบใหม่" เพื่อเริ่มสร้างข้อสอบ</div>
    </div>

    <div v-else class="q-gutter-y-sm">
      <q-card
        v-for="e in rows"
        :key="e.id"
        class="exam-row-card card-hover cursor-pointer"
        @click="$router.push({ name: 't-exam-monitor', params: { eid: e.id } })"
      >
        <div class="row items-center q-pa-md justify-between" style="gap: 12px">
          <div class="row items-center col-12 col-md no-wrap" style="min-width: 0">
            <div
              :class="['icon-bubble q-mr-md flex flex-center', e.antiCheat ? 'bg-red-1 text-negative' : 'bg-indigo-1 text-primary']"
            >
              <q-icon :name="e.antiCheat ? 'security' : 'quiz'" size="24px" />
            </div>

            <div class="ellipsis col">
              <div class="row items-center no-wrap ellipsis">
                <span class="text-subtitle1 text-weight-bold text-dark ellipsis">{{ e.title }}</span>
                <q-badge v-if="!e.published" color="grey-5" class="q-ml-sm badge-pill">ร่าง</q-badge>
                <q-badge v-if="e.antiCheat" color="red-1" text-color="red-9" class="q-ml-xs badge-pill" style="border: 1px solid rgba(239, 68, 68, 0.3)">
                  <q-icon name="shield" size="12px" class="q-mr-xs" /> Anti-Cheat
                </q-badge>
              </div>
              <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
                <span>{{ e._count?.questions ?? 0 }} ข้อ</span>
                <span>·</span>
                <span>เต็ม {{ e.totalPoints }} คะแนน</span>
                <span>·</span>
                <span><q-icon name="timer" size="14px" class="q-mr-xs" /> {{ e.durationMin ? `${e.durationMin} นาที` : 'ไม่จำกัดเวลา' }}</span>
                <span>·</span>
                <span>เปิด {{ fmtDate(e.openAt) }} – ปิด {{ fmtDate(e.closeAt) }}</span>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-auto row items-center justify-between justify-md-end" style="gap: 8px">
            <q-chip dense rounded color="indigo-1" text-color="primary" class="text-weight-bold q-px-sm" style="margin: 0">
              <q-icon name="people" size="14px" class="q-mr-xs" />
              สอบแล้ว {{ e._count?.attempts ?? 0 }} คน
            </q-chip>
            <div class="row items-center no-wrap">
              <q-btn flat round dense icon="grading" color="teal-8" :to="{ name: 't-exam-grade', params: { eid: e.id } }" @click.stop>
                <q-tooltip>ตรวจข้อเขียน / อัตนัย</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="edit" color="grey-7" :to="{ name: 't-exam-edit', params: { eid: e.id } }" @click.stop>
                <q-tooltip>แก้ไขชุดข้อสอบ</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="delete" color="negative" @click.stop.prevent="remove(e)">
                <q-tooltip>ลบข้อสอบ</q-tooltip>
              </q-btn>
            </div>
          </div>
        </div>
      </q-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { examsApi } from 'src/api';
import { fmtDate } from 'src/composables/useFormat';
import type { Exam } from 'src/types';

const props = defineProps<{ classId: string }>();
const $q = useQuasar();
const rows = ref<Exam[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    rows.value = await examsApi.list(props.classId);
  } finally {
    loading.value = false;
  }
}

function remove(e: Exam) {
  $q.dialog({
    title: 'ยืนยันการลบข้อสอบ',
    message: `ต้องการลบชุดข้อสอบ "${e.title}" และผลการสอบทั้งหมดหรือไม่?`,
    cancel: { label: 'ยกเลิก', flat: true },
    ok: { label: 'ลบข้อสอบ', color: 'negative', unelevated: true },
    persistent: true,
  }).onOk(async () => {
    await examsApi.remove(e.id);
    await load();
    $q.notify({ type: 'positive', message: 'ลบชุดข้อสอบแล้ว' });
  });
}

onMounted(load);
</script>

<style scoped lang="scss">
.exam-row-card {
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.icon-bubble {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  flex-shrink: 0;
}

.empty-box {
  background: #ffffff;
  border-radius: 16px;
  border: 1px dashed #cbd5e1;
}
</style>
