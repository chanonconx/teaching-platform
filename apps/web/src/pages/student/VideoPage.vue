<template>
  <q-page class="page-container">
    <div style="max-width: 960px; margin: 0 auto">
      <q-inner-loading :showing="!data" />
      <template v-if="data">
        <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
          <template #separator>
            <q-icon size="14px" name="chevron_right" color="grey-5" />
          </template>
          <q-breadcrumbs-el label="ชั้นเรียน" icon="school" :to="{ name: 's-classes' }" />
          <q-breadcrumbs-el label="วิดีโอการสอน" icon="play_circle" :to="{ name: 's-class', params: { id: data.video.classId }, query: { tab: 'videos' } }" />
          <q-breadcrumbs-el :label="data.video.title" class="text-weight-bold text-dark" />
        </q-breadcrumbs>

        <div class="row items-center justify-between q-mb-sm">
          <div>
            <div class="text-h5 text-weight-bold text-dark">{{ data.video.title }}</div>
            <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm">
              <span v-if="data.video.forceComplete" class="text-amber-9 row items-center">
                <q-icon name="lock" size="14px" class="q-mr-xs" /> บังคับดูให้จบ (ห้ามกรอข้ามส่วนที่ยังไม่ได้ดู)
              </span>
              <span v-if="data.video.resumePolicy === 'RESTART_ON_EXIT'" class="row items-center">
                <q-icon name="restart_alt" size="14px" class="q-mr-xs" /> ออกก่อนดูจบจะเริ่มใหม่ตั้งแต่ต้น
              </span>
              <span v-else class="row items-center">
                <q-icon name="history" size="14px" class="q-mr-xs" /> ดูต่อจากจุดเดิมอัตโนมัติ
              </span>
            </div>
          </div>
        </div>

        <q-card class="video-card shadow-1 q-mb-md overflow-hidden">
          <video ref="videoEl" class="video-js vjs-big-play-centered vjs-fluid" playsinline />
          <q-card-section class="row items-center q-pa-md bg-white">
            <q-linear-progress :value="(tracker?.progress?.watchedPct ?? 0) / 100" :color="tracker?.progress?.completed ? 'positive' : 'teal'" class="col" size="8px" rounded />
            <div class="q-ml-md text-caption text-weight-bold" :class="tracker?.progress?.completed ? 'text-positive' : 'text-teal-9'">
              รับชมแล้ว {{ tracker?.progress?.watchedPct ?? 0 }}%
              <span v-if="tracker?.progress?.completed"> (ดูจบสมบูรณ์)</span>
            </div>
          </q-card-section>
          <q-banner v-if="(tracker?.blockedSeek ?? 0) > 0" class="bg-amber-1 text-amber-9 q-pa-sm" dense style="border-top: 1px solid #fde68a">
            <template #avatar><q-icon name="block" color="warning" size="18px" /></template>
            ไม่สามารถกรอข้ามส่วนที่ยังไม่ได้ดู (ตรวจพบการพยายามกรอ {{ tracker?.blockedSeek }} ครั้ง)
          </q-banner>
        </q-card>

        <q-card v-if="data.video.description" class="form-card shadow-1 q-mb-xl">
          <q-card-section class="q-pa-md">
            <div class="text-subtitle2 text-weight-bold text-dark q-mb-xs">คำอธิบายวิดีโอ</div>
            <div class="text-body2 text-grey-8" style="white-space: pre-wrap">{{ data.video.description }}</div>
          </q-card-section>
        </q-card>
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import videojs from 'video.js';
import type Player from 'video.js/dist/types/player';
import 'video.js/dist/video-js.css';
import { videosApi } from 'src/api';
import { useVideoTracker } from 'src/composables/useVideoTracker';
import type { Video, VideoProgress } from 'src/types';

const props = defineProps<{ vid: string }>();
const data = ref<{ url: string; mimeType: string; video: Video; progress: VideoProgress | null } | null>(null);
const videoEl = ref<HTMLVideoElement | null>(null);
const tracker = ref<ReturnType<typeof useVideoTracker> | null>(null);
let player: Player | null = null;

onMounted(async () => {
  data.value = (await videosApi.streamUrl(props.vid)) as any;
  await nextTick();
  if (!videoEl.value || !data.value) return;
  player = videojs(videoEl.value, {
    controls: true,
    preload: 'metadata',
    playbackRates: [0.75, 1, 1.25, 1.5, 2],
    sources: [{ src: data.value.url, type: data.value.mimeType || 'video/mp4' }],
  });
  const t = useVideoTracker(data.value.video, data.value.progress);
  t.attach(player);
  tracker.value = t;
});

onBeforeUnmount(() => {
  void tracker.value?.dispose();
  player?.dispose();
});
</script>
