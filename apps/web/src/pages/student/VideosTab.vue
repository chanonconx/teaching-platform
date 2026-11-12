<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-subtitle1 text-weight-bold text-dark">วิดีโอและคลิปสื่อการสอน ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">เรียนรู้ผ่านสื่อวิดีโอ บันทึกความคืบหน้าการรับชมอัตโนมัติ</div>
      </div>
    </div>

    <q-inner-loading :showing="loading" />

    <div v-if="!loading && rows.length === 0" class="text-center q-pa-xl empty-box">
      <q-icon name="smart_display" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">ยังไม่มีคลิปการสอน</div>
      <div class="text-caption text-grey">อาจารย์ยังไม่ได้อัปโหลดวิดีโอในขณะนี้</div>
    </div>

    <div v-else class="q-gutter-y-sm">
      <q-card
        v-for="v in rows"
        :key="v.id"
        class="video-row-card card-hover cursor-pointer"
        @click="$router.push({ name: 's-video', params: { vid: v.id } })"
      >
        <div class="row items-center q-pa-md justify-between" style="gap: 12px">
          <div class="row items-center col-12 col-md no-wrap" style="min-width: 0">
            <div
              :class="['icon-bubble q-mr-md flex flex-center', v.youtubeUrl ? (v.myProgress?.completed ? 'bg-green-1 text-positive' : 'bg-red-1 text-negative') : (v.myProgress?.completed ? 'bg-green-1 text-positive' : 'bg-teal-1 text-teal-8')]"
            >
              <q-icon :name="v.myProgress?.completed ? 'check_circle' : (v.youtubeUrl ? 'smart_display' : 'play_circle')" size="26px" />
            </div>

            <div class="ellipsis col">
              <div class="row items-center no-wrap ellipsis">
                <span class="text-subtitle1 text-weight-bold text-dark ellipsis">{{ v.title }}</span>
                <q-badge v-if="v.youtubeUrl" color="red-1" text-color="red-9" class="q-ml-sm badge-pill" style="border: 1px solid rgba(239, 68, 68, 0.3)">
                  <q-icon name="play_arrow" size="12px" class="q-mr-xs" /> YouTube
                </q-badge>
              </div>
              <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
                <span>{{ v.durationSec ? fmtDuration(v.durationSec) + ' นาที' : 'วิดีโอ' }}</span>
                <span v-if="v.forceComplete">· <span class="text-amber-9">บังคับดูจบ</span></span>
                <span v-if="v.resumePolicy === 'RESTART_ON_EXIT'">· <span class="text-grey-7">ออกก่อนต้องเริ่มใหม่</span></span>
              </div>
              <q-linear-progress
                :value="(v.myProgress?.watchedPct ?? 0) / 100"
                :color="v.myProgress?.completed ? 'positive' : 'teal'"
                rounded
                size="6px"
                class="q-mt-sm"
              />
            </div>
          </div>

          <div class="col-12 col-md-auto row items-center justify-between justify-md-end" style="gap: 8px">
            <q-chip
              dense
              rounded
              :color="v.myProgress?.completed ? 'green-1' : 'teal-1'"
              :text-color="v.myProgress?.completed ? 'green-9' : 'teal-9'"
              class="text-weight-bold q-px-sm"
            >
              <q-icon :name="v.myProgress?.completed ? 'done_all' : 'timelapse'" size="14px" class="q-mr-xs" />
              {{ v.myProgress?.completed ? 'ดูจบสมบูรณ์' : `ดูแล้ว ${v.myProgress?.watchedPct ?? 0}%` }}
            </q-chip>
            <q-icon name="chevron_right" size="20px" color="grey-5" />
          </div>
        </div>
      </q-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { videosApi } from 'src/api';
import { fmtDuration } from 'src/composables/useFormat';
import type { Video } from 'src/types';

const props = defineProps<{ classId: string }>();
const rows = ref<Video[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    rows.value = await videosApi.list(props.classId);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped lang="scss">
.video-row-card {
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

.badge-pill {
  border-radius: 20px;
  padding: 4px 8px;
  font-weight: 600;
}
</style>
