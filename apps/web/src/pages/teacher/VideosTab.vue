<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md" style="gap: 12px">
      <div>
        <div class="text-subtitle1 text-weight-bold text-dark">วิดีโอและคลิปสื่อการสอน ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">อัปโหลดไฟล์วิดีโอ หรือแนบลิงก์ YouTube พร้อมระบบติดตามการรับชม</div>
      </div>
      <q-btn
        class="bg-gradient-teal text-white text-weight-bold shadow-1 full-width-xs"
        icon="video_call"
        label="เพิ่มคลิปวิดีโอ"
        unelevated
        @click="openForm()"
      />
    </div>

    <q-inner-loading :showing="loading" />

    <div v-if="!loading && rows.length === 0" class="text-center q-pa-xl empty-box">
      <q-icon name="smart_display" size="48px" color="grey-5" />
      <div class="text-subtitle1 text-weight-medium text-dark q-mt-sm">ยังไม่มีวิดีโอในชั้นเรียนนี้</div>
      <div class="text-caption text-grey">กดปุ่ม "เพิ่มคลิปวิดีโอ" เพื่อแนบลิงก์ YouTube หรืออัปโหลดไฟล์</div>
    </div>

    <div v-else class="q-gutter-y-sm">
      <q-card
        v-for="v in rows"
        :key="v.id"
        class="video-row-card card-hover cursor-pointer"
        @click="openProgress(v)"
      >
        <div class="row items-center q-pa-md justify-between" style="gap: 12px">
          <div class="row items-center col-12 col-md no-wrap" style="min-width: 0">
            <div :class="['icon-bubble q-mr-md flex flex-center', v.youtubeUrl ? 'bg-red-1 text-negative' : 'bg-teal-1 text-teal-8']">
              <q-icon :name="v.youtubeUrl ? 'smart_display' : 'movie'" size="26px" />
            </div>

            <div class="ellipsis col">
              <div class="row items-center no-wrap ellipsis">
                <span class="text-subtitle1 text-weight-bold text-dark ellipsis">{{ v.title }}</span>
                <q-badge v-if="v.youtubeUrl" color="red-1" text-color="red-9" class="q-ml-sm badge-pill" style="border: 1px solid rgba(239, 68, 68, 0.3)">
                  <q-icon name="play_arrow" size="12px" class="q-mr-xs" /> YouTube
                </q-badge>
                <q-badge v-else color="teal-1" text-color="teal-9" class="q-ml-sm badge-pill">
                  ไฟล์วิดีโอ
                </q-badge>
              </div>
              <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm wrap">
                <span>
                  <q-icon name="schedule" size="14px" class="q-mr-xs" />
                  {{ v.durationSec ? fmtDuration(v.durationSec) + ' นาที' : 'ไม่ระบุความยาว' }}
                </span>
                <span>·</span>
                <span :class="v.forceComplete ? 'text-amber-9' : 'text-grey-6'">
                  {{ v.forceComplete ? 'บังคับดูจบ (ห้ามกรอ)' : 'กรอได้อิสระ' }}
                </span>
                <span>·</span>
                <span>{{ v.resumePolicy === 'RESUME' ? 'ดูต่อจากจุดเดิม' : 'ออกแล้วเริ่มใหม่' }}</span>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-auto row items-center justify-between justify-md-end" style="gap: 8px">
            <q-chip dense rounded color="teal-1" text-color="teal-9" class="text-weight-bold q-px-sm" style="margin: 0">
              ดูแล้ว {{ v.stats?.viewers ?? 0 }} คน · จบ {{ v.stats?.completed ?? 0 }} คน ({{ v.stats?.avgPct ?? 0 }}%)
            </q-chip>
            <div class="row items-center no-wrap">
              <q-btn flat round dense icon="play_circle" color="teal-8" @click.stop="$router.push({ name: 't-video', params: { vid: v.id } })">
                <q-tooltip>ดูวิดีโอ / เล่นตัวอย่าง</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="edit" color="grey-7" @click.stop="openForm(v)">
                <q-tooltip>แก้ไขข้อมูลคลิป</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="delete" color="negative" @click.stop="remove(v)">
                <q-tooltip>ลบคลิป</q-tooltip>
              </q-btn>
            </div>
          </div>
        </div>
      </q-card>
    </div>

    <!-- Video Form Dialog -->
    <q-dialog v-model="formDialog" persistent>
      <q-card style="width: 540px; max-width: 95vw" class="overflow-hidden">
        <div class="bg-gradient-teal text-white q-pa-md row items-center">
          <q-icon name="video_camera_front" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold">{{ editing ? 'แก้ไขข้อมูลคลิปวิดีโอ' : 'เพิ่มสื่อวิดีโอการสอนใหม่' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense class="text-white" v-close-popup />
        </div>

        <q-form @submit="save">
          <q-card-section class="q-pa-lg q-gutter-y-md">
            <!-- Source Type Toggle (Only when creating) -->
            <div v-if="!editing">
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">รูปแบบที่มาของวิดีโอ</div>
              <div class="source-toggle-wrap">
                <q-btn-toggle
                  v-model="sourceType"
                  spread
                  unelevated
                  no-caps
                  toggle-color="teal-8"
                  color="transparent"
                  text-color="grey-8"
                  :options="[
                    { label: 'ลิงก์ YouTube', value: 'YOUTUBE', icon: 'smart_display' },
                    { label: 'อัปโหลดไฟล์ (MP4 / WebM)', value: 'FILE', icon: 'file_upload' },
                  ]"
                />
              </div>
            </div>

            <!-- Title & Description -->
            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ชื่อคลิปวิดีโอ *</div>
              <q-input
                v-model="form.title"
                placeholder="เช่น แนะนำการเขียนโปรแกรมด้วยภาษา Python เบื้องต้น"
                outlined
                dense
                :rules="[(v) => !!v || 'กรุณาระบุชื่อคลิป']"
              >
                <template #prepend><q-icon name="title" size="20px" color="grey-6" /></template>
              </q-input>
            </div>

            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">คำอธิบายเพิ่มเติม</div>
              <q-input
                v-model="form.description"
                placeholder="ระบุเนื้อหาสำคัญหรือคำแนะนำสำหรับนิสิต"
                outlined
                dense
                type="textarea"
                rows="3"
                autogrow
              />
            </div>

            <!-- YouTube URL Input -->
            <div v-if="sourceType === 'YOUTUBE' && !editing">
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ลิงก์ YouTube (URL) *</div>
              <q-input
                v-model="form.youtubeUrl"
                placeholder="เช่น https://www.youtube.com/watch?v=... หรือ https://youtu.be/..."
                outlined
                dense
                :rules="[(v) => !v || !!extractYouTubeId(v) || 'ลิงก์ YouTube ไม่ถูกต้อง']"
              >
                <template #prepend><q-icon name="link" size="20px" color="grey-6" /></template>
              </q-input>

              <!-- Live YouTube Preview Thumbnail -->
              <div v-if="currentYoutubeId" class="youtube-preview-card q-pa-sm q-mt-xs row items-center">
                <img
                  :src="`https://img.youtube.com/vi/${currentYoutubeId}/mqdefault.jpg`"
                  alt="YouTube Thumbnail"
                  class="preview-thumb q-mr-md"
                />
                <div class="col">
                  <div class="text-caption text-weight-bold text-dark">ตรวจพบวิดีโอ YouTube</div>
                  <div class="text-caption text-mono text-grey-7">ID: {{ currentYoutubeId }}</div>
                  <div class="text-caption text-teal-9 row items-center q-mt-xs">
                    <q-icon name="check_circle" size="14px" class="q-mr-xs text-positive" /> รองรับระบบติดตามความคืบหน้าอัตโนมัติ
                  </div>
                  <div class="text-caption text-grey-7 q-mt-xs" style="font-size: 11px; line-height: 1.3">
                    * หมายเหตุ: ต้องเป็นวิดีโอที่เจ้าของเปิดให้อนุญาตเล่นบนเว็บภายนอก (Allow Embedding) หากเป็นคลิปเพลงลิขสิทธิ์บางประเภท YouTube อาจไม่อนุญาตให้เล่นนอกเว็บ
                  </div>
                </div>
              </div>
            </div>

            <!-- File Upload -->
            <div v-if="sourceType === 'FILE' && !editing">
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">เลือกไฟล์วิดีโอ (MP4/WebM) *</div>
              <q-file
                v-model="file"
                outlined
                dense
                label="คลิกเพื่อเลือกไฟล์วิดีโอจากคอมพิวเตอร์"
                accept="video/*"
                :disable="uploading"
              >
                <template #prepend><q-icon name="movie" size="20px" color="grey-6" /></template>
              </q-file>
              <q-linear-progress v-if="uploading" :value="uploadPct / 100" class="q-mt-sm" color="teal" rounded size="6px" />
              <div v-if="uploading" class="text-caption text-grey-7 q-mt-xs">กำลังอัปโหลดไฟล์ {{ uploadPct }}%...</div>
            </div>

            <q-separator />

            <!-- Policy Settings -->
            <div class="settings-box q-pa-md">
              <div class="text-subtitle2 text-weight-bold text-dark q-mb-sm row items-center">
                <q-icon name="tune" size="18px" color="teal-8" class="q-mr-xs" /> การตั้งค่าเงื่อนไขการรับชม
              </div>

              <q-toggle
                v-model="form.forceComplete"
                color="teal-8"
                label="บังคับดูให้จบ (ปิดการกรอข้ามส่วนที่ยังไม่เคยดู)"
              />
              <div class="text-caption text-grey-7 q-ml-lg q-mb-md">
                นิสิตจะไม่สามารถเลื่อนแถบเวลาข้ามไปยังส่วนที่ยังไม่ได้รับชมได้
              </div>

              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">นโยบายเมื่อออกจากหน้าวิดีโอ:</div>
              <q-option-group
                v-model="form.resumePolicy"
                color="teal-8"
                :options="[
                  { label: 'ดูต่อจากที่ค้างไว้ (Resume)', value: 'RESUME' },
                  { label: 'ออกแล้วต้องดูใหม่ (รีเซ็ตตำแหน่งหากยังดูไม่จบสมบูรณ์)', value: 'RESTART_ON_EXIT' },
                ]"
              />
            </div>
          </q-card-section>

          <q-separator />

          <q-card-actions align="right" class="q-pa-md bg-grey-1">
            <q-btn flat label="ยกเลิก" color="grey-7" v-close-popup />
            <q-btn
              type="submit"
              class="bg-gradient-teal text-white text-weight-bold q-px-lg shadow-1"
              unelevated
              :label="editing ? 'บันทึกการแก้ไข' : 'บันทึกวิดีโอ'"
              :loading="saving"
              :disable="!canSave"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Progress Table Dialog -->
    <q-dialog v-model="progressDialog">
      <q-card style="width: 760px; max-width: 95vw" class="overflow-hidden">
        <div class="bg-gradient-teal text-white q-pa-md row items-center">
          <q-icon name="insights" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold">สถิติการรับชม: {{ progressData?.video.title }}</div>
          <q-space />
          <q-btn
            v-if="progressData?.video"
            flat
            dense
            icon="play_circle"
            label="ดูคลิปวิดีโอ"
            class="text-white q-mr-sm"
            @click="$router.push({ name: 't-video', params: { vid: progressData.video.id } })"
          />
          <q-btn icon="close" flat round dense class="text-white" v-close-popup />
        </div>

        <q-card-section class="q-pa-none">
          <q-markup-table dense flat>
            <thead>
              <tr class="bg-grey-1">
                <th class="text-left">นิสิต</th>
                <th class="text-right">ดูถึงตำแหน่ง</th>
                <th class="text-center">ความคืบหน้า (%)</th>
                <th class="text-center">สถานะ</th>
                <th class="text-left">รับชมล่าสุด</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in progressData?.rows ?? []" :key="r.student.id">
                <td>
                  <div class="text-weight-medium text-dark">{{ r.student.firstName }} {{ r.student.lastName }}</div>
                  <div class="text-caption text-grey">{{ r.student.studentId }}</div>
                </td>
                <td class="text-right font-mono">
                  {{ r.progress ? fmtDuration(r.progress.maxPosition) : '-' }}
                  <span class="text-grey"> / {{ fmtDuration(progressData?.video.durationSec) }}</span>
                </td>
                <td class="text-center">
                  <q-linear-progress
                    :value="(r.progress?.watchedPct ?? 0) / 100"
                    :color="r.progress?.completed ? 'positive' : 'teal'"
                    style="width: 90px; display: inline-block; vertical-align: middle"
                    class="q-mr-xs"
                    rounded
                    size="6px"
                  />
                  <span class="text-caption text-weight-bold">{{ r.progress?.watchedPct ?? 0 }}%</span>
                </td>
                <td class="text-center">
                  <q-badge
                    rounded
                    :color="r.progress?.completed ? 'green-1' : 'amber-1'"
                    :text-color="r.progress?.completed ? 'green-9' : 'amber-9'"
                    class="q-px-sm q-py-xs"
                  >
                    <q-icon :name="r.progress?.completed ? 'check_circle' : 'timelapse'" size="13px" class="q-mr-xs" />
                    {{ r.progress?.completed ? 'ดูจบแล้ว' : 'กำลังรับชม' }}
                  </q-badge>
                </td>
                <td class="text-caption text-grey-8">{{ r.progress ? fmtDate(r.progress.updatedAt) : '-' }}</td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-card-section>
        <q-card-actions align="right" class="q-pa-md bg-grey-1">
          <q-btn flat label="ปิด" color="grey-8" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useQuasar } from 'quasar';
import { filesApi, videosApi } from 'src/api';
import { fmtDate, fmtDuration } from 'src/composables/useFormat';
import type { Video, VideoProgress, VideoResumePolicy } from 'src/types';

const props = defineProps<{ classId: string }>();
const $q = useQuasar();
const rows = ref<Video[]>([]);
const loading = ref(true);

const formDialog = ref(false);
const editing = ref<Video | null>(null);
const sourceType = ref<'YOUTUBE' | 'FILE'>('YOUTUBE');
const file = ref<File | null>(null);
const uploading = ref(false);
const uploadPct = ref(0);
const saving = ref(false);
const form = reactive({
  title: '',
  description: '',
  youtubeUrl: '',
  forceComplete: false,
  resumePolicy: 'RESUME' as VideoResumePolicy,
});

const progressDialog = ref(false);
const progressData = ref<{ video: Video; rows: { student: any; progress: VideoProgress | null }[] } | null>(null);

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const match = /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i.exec(url.trim());
  return match && match[1] ? match[1] : null;
}

const currentYoutubeId = computed(() => extractYouTubeId(form.youtubeUrl));

const canSave = computed(() => {
  if (!form.title.trim()) return false;
  if (editing.value) return true;
  if (sourceType.value === 'YOUTUBE') return !!currentYoutubeId.value;
  return !!file.value;
});

async function load() {
  loading.value = true;
  try {
    rows.value = await videosApi.list(props.classId);
  } finally {
    loading.value = false;
  }
}

function openForm(v?: Video) {
  editing.value = v ?? null;
  file.value = null;
  if (v) {
    sourceType.value = v.youtubeUrl ? 'YOUTUBE' : 'FILE';
    Object.assign(form, {
      title: v.title,
      description: v.description,
      youtubeUrl: v.youtubeUrl ?? '',
      forceComplete: v.forceComplete,
      resumePolicy: v.resumePolicy,
    });
  } else {
    sourceType.value = 'YOUTUBE';
    Object.assign(form, {
      title: '',
      description: '',
      youtubeUrl: '',
      forceComplete: false,
      resumePolicy: 'RESUME',
    });
  }
  formDialog.value = true;
}

async function save() {
  saving.value = true;
  try {
    if (editing.value) {
      await videosApi.update(editing.value.id, {
        title: form.title,
        description: form.description,
        forceComplete: form.forceComplete,
        resumePolicy: form.resumePolicy,
      });
    } else {
      if (sourceType.value === 'YOUTUBE') {
        await videosApi.create(props.classId, {
          title: form.title,
          description: form.description,
          youtubeUrl: form.youtubeUrl.trim(),
          forceComplete: form.forceComplete,
          resumePolicy: form.resumePolicy,
        });
      } else {
        uploading.value = true;
        const f = await filesApi.upload(file.value!, (p) => (uploadPct.value = p));
        uploading.value = false;
        const durationSec = await probeDuration(file.value!);
        await videosApi.create(props.classId, {
          title: form.title,
          description: form.description,
          fileId: f.id,
          forceComplete: form.forceComplete,
          resumePolicy: form.resumePolicy,
          ...(durationSec ? { durationSec } : {}),
        });
      }
    }
    $q.notify({ type: 'positive', message: 'บันทึกคลิปวิดีโอเรียบร้อยแล้ว' });
    formDialog.value = false;
    await load();
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
    uploading.value = false;
  }
}

function probeDuration(f: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(el.src);
      resolve(Number.isFinite(el.duration) ? Math.round(el.duration * 100) / 100 : null);
    };
    el.onerror = () => resolve(null);
    el.src = URL.createObjectURL(f);
  });
}

function remove(v: Video) {
  $q.dialog({
    title: 'ยืนยันการลบคลิป',
    message: `ต้องการลบ "${v.title}" และประวัติการรับชมทั้งหมดหรือไม่?`,
    cancel: { label: 'ยกเลิก', flat: true },
    ok: { label: 'ลบคลิป', color: 'negative', unelevated: true },
    persistent: true,
  }).onOk(async () => {
    await videosApi.remove(v.id);
    await load();
    $q.notify({ type: 'positive', message: 'ลบคลิปแล้ว' });
  });
}

async function openProgress(v: Video) {
  progressData.value = await videosApi.allProgress(v.id);
  progressDialog.value = true;
}

onMounted(load);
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

.source-toggle-wrap {
  background: #f1f5f9;
  border-radius: 12px;
  padding: 4px;
  border: 1px solid #e2e8f0;
}

.youtube-preview-card {
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.preview-thumb {
  width: 90px;
  height: 52px;
  object-fit: cover;
  border-radius: 8px;
}

.settings-box {
  background: #f8fafc;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
}

.font-mono {
  font-family: 'JetBrains Mono', monospace !important;
}
</style>
