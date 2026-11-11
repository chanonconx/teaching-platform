<template>
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)" @show="load">
    <q-card style="width: 460px; max-width: 95vw" class="text-center">
      <q-card-section>
        <div class="text-h6">เข้าร่วมชั้นเรียน</div>
        <div class="text-caption text-grey">ให้นิสิตสแกน QR แล้วกรอกรหัสด้านล่างเพื่อยืนยัน</div>
      </q-card-section>
      <q-card-section v-if="qr">
        <img :src="qr.dataUrl" alt="QR Code" style="width: 280px; max-width: 80vw" />
        <div class="text-overline text-grey q-mt-sm">รหัสชั้นเรียน</div>
        <div class="text-h3 text-weight-bold" style="letter-spacing: 0.3em">{{ qr.joinCode }}</div>
        <div class="text-caption text-grey q-mt-sm break-all">{{ qr.joinUrl }}</div>
      </q-card-section>
      <q-card-section v-else><q-spinner color="primary" size="32px" /></q-card-section>
      <q-card-actions align="between" class="q-px-md q-pb-md">
        <q-btn flat color="negative" icon="refresh" label="รีเซ็ตรหัส" @click="reset" />
        <div>
          <q-btn flat icon="content_copy" label="คัดลอกลิงก์" @click="copy" />
          <q-btn flat label="ปิด" v-close-popup />
        </div>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { copyToClipboard, useQuasar } from 'quasar';
import { classesApi } from 'src/api';

const props = defineProps<{ modelValue: boolean; classId: string }>();
defineEmits<{ (e: 'update:modelValue', v: boolean): void }>();
const $q = useQuasar();
const qr = ref<{ joinUrl: string; dataUrl: string; joinCode: string } | null>(null);

async function load() {
  qr.value = null;
  qr.value = await classesApi.qr(props.classId);
}
function reset() {
  $q.dialog({ title: 'รีเซ็ตรหัสชั้นเรียน', message: 'รหัสเดิมจะใช้ไม่ได้อีก ต้องการรีเซ็ตหรือไม่?', cancel: true }).onOk(async () => {
    await classesApi.resetCode(props.classId);
    await load();
    $q.notify({ type: 'positive', message: 'รีเซ็ตรหัสแล้ว' });
  });
}
async function copy() {
  if (!qr.value) return;
  await copyToClipboard(qr.value.joinUrl);
  $q.notify({ type: 'positive', message: 'คัดลอกลิงก์แล้ว' });
}
</script>
