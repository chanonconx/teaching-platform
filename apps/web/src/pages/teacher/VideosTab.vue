<template>
  <div class="q-mt-md">
    <div class="row items-center q-mb-sm">
      <div class="text-subtitle1">คลิปการสอน ({{ rows.length }})</div>
      <q-space />
      <q-btn color="primary" icon="video_call" label="อัปโหลดคลิป" unelevated @click="openForm()" />
    </div>
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && rows.length === 0" class="text-center text-grey q-pa-lg">ยังไม่มีคลิป</div>
    <q-list bordered separator class="rounded-borders bg-white">
      <q-item v-for="v in rows" :key="v.id" clickable @click="openProgress(v)">
        <q-item-section avatar><q-icon name="play_circle" color="teal" size="md" /></q-item-section>
        <q-item-section>
          <q-item-label>{{ v.title }}</q-item-label>
          <q-item-label caption>
            {{ v.durationSec ? fmtDuration(v.durationSec) + ' นาที' : 'ยังไม่ทราบความยาว' }}
            · {{ v.forceComplete ? 'บังคับดูให้จบ' : 'กรอได้' }} · {{ v.resumePolicy === 'RESUME' ? 'ดูต่อจากที่ค้างไว้' : 'ออกแล้วต้องดูใหม่' }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <div class="row items-center no-wrap">
            <q-chip dense color="teal-1">ดูแล้ว {{ v.stats?.viewers ?? 0 }} · จบ {{ v.stats?.completed ?? 0 }} · เฉลี่ย {{ v.stats?.avgPct ?? 0 }}%</q-chip>
            <q-btn flat dense round icon="edit" @click.stop="openForm(v)" />
            <q-btn flat dense round icon="delete" color="negative" @click.stop="remove(v)" />
          </div>
        </q-item-section>
      </q-item>
    </q-list>

    <!-- form -->
    <q-dialog v-model="formDialog">
      <q-card style="width: 520px; max-width: 95vw">
        <q-form @submit="save">
          <q-card-section class="text-h6">{{ editing ? 'แก้ไขคลิป' : 'อัปโหลดคลิป' }}</q-card-section>
          <q-card-section class="q-gutter-sm">
            <q-input v-model="form.title" label="ชื่อคลิป *" outlined dense :rules="[(v) => !!v || 'จำเป็น']" />
            <q-input v-model="form.description" label="คำอธิบาย" outlined dense type="textarea" autogrow />
            <div v-if="!editing">
              <q-file v-model="file" outlined dense label="ไฟล์วิดีโอ (mp4/webm)" accept="video/*" :disable="uploading">
                <template #prepend><q-icon name="movie" /></template>
              </q-file>
              <q-linear-progress v-if="uploading" :value="uploadPct / 100" class="q-mt-xs" color="teal" />
              <div v-if="uploading" class="text-caption">อัปโหลด {{ uploadPct }}%</div>
            </div>
            <q-separator />
            <div class="text-subtitle2">การตั้งค่า</div>
            <q-toggle v-model="form.forceComplete" label="บังคับดูให้จบ (ปิดการกรอข้ามส่วนที่ยังไม่ได้ดู)" />
            <q-option-group v-model="form.resumePolicy" :options="[{ label: 'ดูต่อจากที่ค้างไว้', value: 'RESUME' }, { label: 'ออกแล้วต้องดูใหม่ (รีเซ็ตถ้ายังดูไม่จบ)', value: 'RESTART_ON_EXIT' }]" />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn flat label="ยกเลิก" v-close-popup />
            <q-btn type="submit" color="primary" unelevated label="บันทึก" :loading="saving" :disable="!editing && !file" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- progress table -->
    <q-dialog v-model="progressDialog">
      <q-card style="width: 720px; max-width: 95vw">
        <q-card-section class="text-h6">การดู: {{ progressData?.video.title }}</q-card-section>
        <q-card-section class="q-pt-none">
          <q-markup-table dense flat bordered>
            <thead><tr><th class="text-left">นิสิต</th><th class="text-right">ดูถึง</th><th class="text-right">%</th><th class="text-center">ดูจบ</th><th class="text-left">ล่าสุด</th></tr></thead>
            <tbody>
              <tr v-for="r in progressData?.rows ?? []" :key="r.student.id">
                <td>{{ r.student.firstName }} {{ r.student.lastName }} <span class="text-grey">{{ r.student.studentId }}</span></td>
                <td class="text-right">{{ r.progress ? fmtDuration(r.progress.maxPosition) : '-' }}<span class="text-grey"> / {{ fmtDuration(progressData?.video.durationSec) }}</span></td>
                <td class="text-right">
                  <q-linear-progress :value="(r.progress?.watchedPct ?? 0) / 100" :color="r.progress?.completed ? 'green' : 'teal'" style="width: 80px; display: inline-block; vertical-align: middle" class="q-mr-xs" />
                  {{ r.progress?.watchedPct ?? 0 }}%
                </td>
                <td class="text-center"><q-icon :name="r.progress?.completed ? 'check_circle' : 'radio_button_unchecked'" :color="r.progress?.completed ? 'green' : 'grey'" /></td>
                <td>{{ r.progress ? fmtDate(r.progress.updatedAt) : '-' }}</td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-card-section>
        <q-card-actions align="right"><q-btn flat label="ปิด" v-close-popup /></q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useQuasar } from 'quasar';
import { filesApi, videosApi } from 'src/api';
import { fmtDate, fmtDuration } from 'src/composables/useFormat';
import type { Video, VideoProgress, VideoResumePolicy } from 'src/types';

type VideoRow = Video & { stats?: { viewers: number; completed: number; avgPct: number } };

const props = defineProps<{ classId: string }>();
const $q = useQuasar();
const rows = ref<VideoRow[]>([]);
const loading = ref(true);
const formDialog = ref(false);
const editing = ref<Video | null>(null);
const file = ref<File | null>(null);
const uploading = ref(false);
const uploadPct = ref(0);
const saving = ref(false);
const form = reactive({ title: '', description: '', forceComplete: false, resumePolicy: 'RESUME' as VideoResumePolicy });
const progressDialog = ref(false);
const progressData = ref<{ video: Video; rows: { student: any; progress: VideoProgress | null }[] } | null>(null);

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
  Object.assign(form, v ? { title: v.title, description: v.description, forceComplete: v.forceComplete, resumePolicy: v.resumePolicy } : { title: '', description: '', forceComplete: false, resumePolicy: 'RESUME' });
  formDialog.value = true;
}
async function save() {
  saving.value = true;
  try {
    if (editing.value) {
      await videosApi.update(editing.value.id, { ...form });
    } else {
      uploading.value = true;
      const f = await filesApi.upload(file.value!, (p) => (uploadPct.value = p));
      uploading.value = false;
      const durationSec = await probeDuration(file.value!);
      await videosApi.create(props.classId, { ...form, fileId: f.id, ...(durationSec ? { durationSec } : {}) });
    }
    $q.notify({ type: 'positive', message: 'บันทึกแล้ว' });
    formDialog.value = false;
    await load();
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
    uploading.value = false;
  }
}
/** อ่านความยาวคลิปจากเบราว์เซอร์ก่อนอัปโหลดเสร็จ (best effort) */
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
  $q.dialog({ title: 'ลบคลิป', message: `ลบ "${v.title}" และประวัติการดู?`, cancel: true, persistent: true }).onOk(async () => {
    await videosApi.remove(v.id);
    await load();
  });
}
async function openProgress(v: Video) {
  progressData.value = await videosApi.allProgress(v.id);
  progressDialog.value = true;
}
onMounted(load);
</script>
