<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md" style="gap: 12px">
      <div>
        <div class="text-subtitle1 text-weight-bold text-dark">งานและแบบฝึกหัด ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">มอบหมายงาน ตรวจการส่ง และให้คะแนนนักศึกษา</div>
      </div>
      <q-btn
        class="bg-gradient-primary text-white text-weight-bold shadow-1 full-width-xs"
        icon="add"
        label="สร้างงานใหม่"
        unelevated
        :to="{ name: 't-assignment-new', params: { id: classId } }"
      />
    </div>

    <q-inner-loading :showing="loading" />

    <div v-if="!loading && rows.length === 0" class="text-center q-pa-xl empty-box">
      <q-icon name="assignment" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">ยังไม่มีงานในชั้นเรียนนี้</div>
      <div class="text-caption text-grey">กดปุ่ม "สร้างงานใหม่" เพื่อเริ่มต้นมอบหมายงาน</div>
    </div>

    <div v-else class="q-gutter-y-sm">
      <q-card
        v-for="a in rows"
        :key="a.id"
        class="assignment-row-card card-hover cursor-pointer"
        @click="$router.push({ name: 't-submissions', params: { aid: a.id } })"
      >
        <div class="row items-center q-pa-md justify-between" style="gap: 12px">
          <div class="row items-center col-12 col-md no-wrap" style="min-width: 0">
            <div
              :class="['icon-bubble q-mr-md flex flex-center', a.type === 'CODE' ? 'bg-purple-1 text-accent' : 'bg-indigo-1 text-primary']"
            >
              <q-icon :name="a.type === 'CODE' ? 'code' : 'assignment'" size="24px" />
            </div>

            <div class="ellipsis col">
              <div class="row items-center no-wrap ellipsis">
                <span class="text-subtitle1 text-weight-bold text-dark ellipsis">{{ a.title }}</span>
                <q-badge v-if="!a.published" color="grey-5" class="q-ml-sm badge-pill">ร่าง</q-badge>
                <q-badge v-if="a.type === 'CODE'" color="purple-1" text-color="purple-9" class="q-ml-xs badge-pill">
                  เขียนโค้ด (Judge0)
                </q-badge>
              </div>
              <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
                <span><q-icon name="event" size="14px" class="q-mr-xs" /> กำหนดส่ง {{ fmtDate(a.dueAt) }}</span>
                <span>·</span>
                <span>เต็ม {{ a.maxScore }} คะแนน</span>
                <span>·</span>
                <span v-if="a.allowLate" class="text-amber-9">รับส่งช้า (หัก {{ a.latePenaltyPct }}%)</span>
                <span v-else class="text-grey-6">ไม่รับส่งช้า</span>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-auto row items-center justify-between justify-md-end" style="gap: 8px">
            <q-chip dense rounded color="indigo-1" text-color="primary" class="text-weight-bold q-px-sm" style="margin: 0">
              <q-icon name="send" size="14px" class="q-mr-xs" />
              ส่งแล้ว {{ a._count?.submissions ?? 0 }} คน
            </q-chip>
            <div class="row items-center no-wrap">
              <q-btn flat round dense icon="edit" color="grey-7" :to="{ name: 't-assignment-edit', params: { aid: a.id } }" @click.stop>
                <q-tooltip>แก้ไขงาน</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="delete" color="negative" @click.stop.prevent="remove(a)">
                <q-tooltip>ลบงาน</q-tooltip>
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
import { assignmentsApi } from 'src/api';
import { fmtDate } from 'src/composables/useFormat';
import type { Assignment } from 'src/types';

const props = defineProps<{ classId: string }>();
const $q = useQuasar();
const rows = ref<Assignment[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    rows.value = await assignmentsApi.list(props.classId);
  } finally {
    loading.value = false;
  }
}

function remove(a: Assignment) {
  $q.dialog({
    title: 'ยืนยันการลบงาน',
    message: `ต้องการลบ "${a.title}" และประวัติการส่งทั้งหมดหรือไม่? ไม่สามารถย้อนกลับได้`,
    cancel: { label: 'ยกเลิก', flat: true },
    ok: { label: 'ลบข้อมูล', color: 'negative', unelevated: true },
    persistent: true,
  }).onOk(async () => {
    await assignmentsApi.remove(a.id);
    await load();
    $q.notify({ type: 'positive', message: 'ลบงานแล้ว' });
  });
}

onMounted(load);
</script>

<style scoped lang="scss">
.assignment-row-card {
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
