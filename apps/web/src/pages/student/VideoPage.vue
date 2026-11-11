<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!data" />
    <template v-if="data">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 's-classes' }" />
        <q-breadcrumbs-el label="คลิป" :to="{ name: 's-class', params: { id: data.video.classId }, query: { tab: 'videos' } }" />
        <q-breadcrumbs-el :label="data.video.title" />
      </q-breadcrumbs>
      <div class="text-h5 q-mb-xs">{{ data.video.title }}</div>
      <div class="text-caption text-grey q-mb-sm">
        <span v-if="data.video.forceComplete"><q-icon name="lock" /> บังคับดูให้จบ (กรอไปข้างหน้าได้เฉพาะส่วนที่เคยดูแล้ว)</span>
        <span v-if="data.video.resumePolicy === 'RESTART_ON_EXIT'"> · <q-icon name="restart_alt" /> ออกก่อนดูจบจะเริ่มใหม่ตั้งแต่ต้น</span>
        <span v-else> · <q-icon name="history" /> ดูต่อจากที่ค้างไว้</span>
      </div>

      <q-card flat bordered>
        <video ref="videoEl" class="video-js vjs-big-play-centered vjs-fluid" playsinline />
        <q-card-section class="row items-center q-py-sm">
          <q-linear-progress :value="(tracker?.progress?.watchedPct ?? 0) / 100" :color="tracker?.progress?.completed ? 'green' : 'teal'" class="col" size="8px" rounded />
          <div class="q-ml-md text-caption">
            ดูแล้ว <b>{{ tracker?.progress?.watchedPct ?? 0 }}%</b>
            <span v-if="tracker?.progress?.completed" class="text-green"> · ดูจบแล้ว</span>
          </div>
        </q-card-section>
        <q-banner v-if="(tracker?.blockedSeek ?? 0) > 0" class="bg-orange-1" dense>
          <template #avatar><q-icon name="block" color="orange" /></template>
          ไม่สามารถกรอข้ามส่วนที่ยังไม่ได้ดู ({{ tracker?.blockedSeek }} ครั้ง)
        </q-banner>
      </q-card>
      <q-card v-if="data.video.description" flat bordered class="q-mt-md"><q-card-section style="white-space: pre-wrap">{{ data.video.description }}</q-card-section></q-card>
    </template>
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
