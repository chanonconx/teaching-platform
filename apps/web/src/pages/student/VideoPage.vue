<template>
  <q-page class="page-container">
    <div class="video-container-fluid">
      <q-inner-loading :showing="loading" />

      <!-- Error State -->
      <q-banner v-if="errorMessage" class="bg-red-1 text-negative q-pa-md rounded-borders shadow-1 q-mb-md">
        <template #avatar><q-icon name="error_outline" color="negative" size="24px" /></template>
        <div class="text-subtitle2 text-weight-bold">ไม่สามารถเปิดวิดีโอได้</div>
        <div>{{ errorMessage }}</div>
        <template #action>
          <q-btn flat dense label="กลับหน้าชั้นเรียน" icon="arrow_back" @click="$router.back()" />
        </template>
      </q-banner>

      <template v-if="data">
        <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
          <template #separator>
            <q-icon size="14px" name="chevron_right" color="grey-5" />
          </template>
          <q-breadcrumbs-el :label="isTeacher ? 'จัดการชั้นเรียน' : 'ชั้นเรียน'" icon="school" :to="isTeacher ? { name: 't-classes' } : { name: 's-classes' }" />
          <q-breadcrumbs-el label="วิดีโอการสอน" icon="play_circle" :to="isTeacher ? { name: 't-class', params: { id: data.video.classId }, query: { tab: 'videos' } } : { name: 's-class', params: { id: data.video.classId }, query: { tab: 'videos' } }" />
          <q-breadcrumbs-el :label="data.video.title" class="text-weight-bold text-dark" />
        </q-breadcrumbs>

        <!-- Teacher Preview Banner -->
        <q-banner v-if="isTeacher" class="bg-indigo-1 text-indigo-9 q-pa-sm rounded-borders q-mb-md" dense style="border: 1px solid rgba(99, 102, 241, 0.2)">
          <template #avatar><q-icon name="visibility" color="primary" size="20px" /></template>
          <span class="text-weight-medium">โหมดอาจารย์ผู้สอน: ตรวจสอบสื่อการสอนและเล่นตัวอย่าง (ไม่จำกัดการกรอข้ามเวลา)</span>
        </q-banner>

        <div class="row items-center justify-between q-mb-sm">
          <div>
            <div class="row items-center wrap">
              <div class="text-h5 text-weight-bold text-dark">{{ data.video.title }}</div>
              <q-badge v-if="isYouTube" color="red-1" text-color="red-9" class="q-ml-sm badge-pill" style="border: 1px solid rgba(239, 68, 68, 0.3)">
                <q-icon name="play_arrow" size="12px" class="q-mr-xs" /> YouTube
              </q-badge>
            </div>
            <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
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
          <!-- YouTube Error Warning -->
          <q-banner v-if="ytError" class="bg-red-1 text-negative q-pa-sm" dense style="border-bottom: 1px solid rgba(239, 68, 68, 0.2)">
            <template #avatar><q-icon name="warning" color="negative" size="18px" /></template>
            {{ ytError }}
            <template #action>
              <q-btn flat dense label="เปิดใน YouTube" icon="open_in_new" :href="data.video.youtubeUrl || data.url" target="_blank" />
            </template>
          </q-banner>

          <!-- YouTube Player -->
          <div v-if="isYouTube" class="youtube-player-wrapper">
            <iframe
              v-if="currentYtId"
              id="youtube-player-el"
              ref="ytIframeEl"
              class="youtube-iframe"
              :src="`https://www.youtube.com/embed/${currentYtId}?enablejsapi=1&playsinline=1&rel=0`"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
            ></iframe>
          </div>

          <!-- Video.js Player for MP4/WebM/File -->
          <video v-else ref="videoEl" class="video-js vjs-big-play-centered vjs-fluid" playsinline />

          <q-card-section class="row items-center q-pa-md bg-white">
            <q-linear-progress :value="(tracker?.progress?.watchedPct ?? 0) / 100" :color="tracker?.progress?.completed ? 'positive' : 'teal'" class="col" size="8px" rounded />
            <div class="q-ml-md text-caption text-weight-bold" :class="tracker?.progress?.completed ? 'text-positive' : 'text-teal-9'">
              รับชมแล้ว {{ tracker?.progress?.watchedPct ?? 0 }}%
              <span v-if="tracker?.progress?.completed"> (ดูจบสมบูรณ์)</span>
            </div>
          </q-card-section>
          <q-banner v-if="!isTeacher && (tracker?.blockedSeek ?? 0) > 0" class="bg-amber-1 text-amber-9 q-pa-sm" dense style="border-top: 1px solid #fde68a">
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import videojs from 'video.js';
import type Player from 'video.js/dist/types/player';
import 'video.js/dist/video-js.css';
import { videosApi } from 'src/api';
import { useAuthStore } from 'src/stores/auth';
import { useVideoTracker } from 'src/composables/useVideoTracker';
import type { Video, VideoProgress } from 'src/types';

const props = defineProps<{ vid: string }>();
const auth = useAuthStore();
const data = ref<{ url: string; mimeType: string; video: Video; progress: VideoProgress | null } | null>(null);
const videoEl = ref<HTMLVideoElement | null>(null);
const tracker = ref<ReturnType<typeof useVideoTracker> | null>(null);
const loading = ref(true);
const errorMessage = ref('');
const ytError = ref('');
const currentYtId = ref('');
const ytIframeEl = ref<HTMLIFrameElement | null>(null);
let player: Player | null = null;
let ytInstance: any = null;

const isTeacher = computed(() => auth.user?.role === 'TEACHER');

const isYouTube = computed(() => {
  return !!(data.value?.video.youtubeUrl || (data.value?.mimeType && data.value.mimeType.includes('youtube')));
});

function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/);
  return match && match[1] ? match[1] : null;
}

function loadYouTubeIframeApi(): Promise<void> {
  return new Promise((resolve) => {
    if ((window as any).YT && (window as any).YT.Player) {
      resolve();
      return;
    }
    const prevReady = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      resolve();
    };

    if (!(window as any).YT) {
      const existing = document.getElementById('youtube-iframe-api');
      if (!existing) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    } else if ((window as any).YT.ready) {
      (window as any).YT.ready(() => resolve());
    }

    const interval = setInterval(() => {
      if ((window as any).YT && (window as any).YT.Player) {
        clearInterval(interval);
        resolve();
      }
    }, 100);

    setTimeout(() => {
      clearInterval(interval);
      resolve();
    }, 8000);
  });
}

onMounted(async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    data.value = (await videosApi.streamUrl(props.vid)) as any;
  } catch (err: any) {
    errorMessage.value = err?.response?.data?.message || err?.message || 'ไม่สามารถโหลดข้อมูลวิดีโอได้';
    loading.value = false;
    return;
  }
  loading.value = false;
  await nextTick();
  if (!data.value) return;

  // In teacher preview, bypass seek lock
  const effectiveVideo = isTeacher.value ? { ...data.value.video, forceComplete: false } : data.value.video;
  const t = useVideoTracker(effectiveVideo, data.value.progress);
  tracker.value = t;

  if (isYouTube.value) {
    const ytid = extractYouTubeId(data.value.video.youtubeUrl || data.value.url);
    if (!ytid) {
      ytError.value = 'ไม่พบรหัสวิดีโอ YouTube ที่ถูกต้องจากลิงก์ที่ระบุ';
      return;
    }
    currentYtId.value = ytid;

    void loadYouTubeIframeApi().then(() => {
      if ((window as any).YT && (window as any).YT.Player && ytIframeEl.value) {
        try {
          let ytTrackerHandle: { onStateChange: (s: number) => void; stop: () => void } | null = null;
          ytInstance = new (window as any).YT.Player(ytIframeEl.value, {
            events: {
              onReady: () => {
                ytTrackerHandle = t.attachYouTube(ytInstance);
              },
              onStateChange: (event: any) => {
                if (ytTrackerHandle) {
                  ytTrackerHandle.onStateChange(event.data);
                }
              },
              onError: (e: any) => {
                console.warn('YouTube Player error code:', e?.data);
                const code = e?.data;
                if (code === 150 || code === 101) {
                  ytError.value = 'วิดีโอ YouTube นี้เจ้าของคลิปปิดการอนุญาตให้เล่นบนเว็บไซต์ภายนอก (Error 150/101) ท่านสามารถกดปุ่ม "เปิดใน YouTube" เพื่อรับชมโดยตรง';
                } else if (code === 100 || code === 2) {
                  ytError.value = 'ไม่พบวิดีโอนี้ หรือวิดีโอถูกตั้งค่าเป็นส่วนตัว/ถูกลบแล้ว';
                } else {
                  ytError.value = 'ไม่สามารถเล่นวิดีโอ YouTube นี้ในหน้าต่างนี้ได้ กรุณากดเปิดใน YouTube';
                }
              },
            },
          });
        } catch (e: any) {
          console.warn('YouTube API player wrap failed:', e);
        }
      }
    });
  } else {
    if (!videoEl.value) return;
    const finalUrl = data.value.url.startsWith('/')
      ? `${data.value.url}?token=${encodeURIComponent(auth.accessToken || '')}`
      : data.value.url;
    const mime = data.value.mimeType === 'video/quicktime' ? 'video/mp4' : (data.value.mimeType || 'video/mp4');

    player = videojs(videoEl.value, {
      controls: true,
      preload: 'metadata',
      playbackRates: [0.75, 1, 1.25, 1.5, 2],
      sources: [{ src: finalUrl, type: mime }],
    });
    t.attach(player);
  }
});

onBeforeUnmount(() => {
  void tracker.value?.dispose();
  if (ytInstance && typeof ytInstance.destroy === 'function') {
    try {
      ytInstance.destroy();
    } catch {
      /* ignore */
    }
  }
  player?.dispose();
});
</script>

<style scoped lang="scss">
.video-container-fluid {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
}

.video-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  overflow: hidden;
}

.youtube-player-wrapper {
  position: relative;
  width: 100%;
  height: 0;
  padding-top: 56.25%; /* 16:9 Aspect Ratio */
  background: #000000;
  overflow: hidden;

  :deep(iframe),
  :deep(#youtube-player-el),
  .youtube-iframe {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    height: 100% !important;
    border: none !important;
    display: block !important;
  }
}

.badge-pill {
  border-radius: 20px;
  padding: 4px 8px;
  font-weight: 600;
}
</style>