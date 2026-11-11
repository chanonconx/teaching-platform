<template>
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)" @show="load">
    <q-card style="width: 480px; max-width: 95vw; border-radius: 20px" class="text-center overflow-hidden">
      <!-- Header -->
      <div class="bg-gradient-primary text-white q-pa-lg">
        <div class="text-h6 text-weight-bold">QR Code เข้าร่วมชั้นเรียน</div>
        <div class="text-caption text-indigo-1 q-mt-xs">ให้นิสิตสแกน QR Code ด้วยกล้องมือถือ หรือใช้รหัสเข้าห้องด้านล่าง</div>
      </div>

      <q-card-section v-if="qr" class="q-pt-lg">
        <!-- QR Code Container -->
        <div class="qr-frame q-pa-md shadow-2 q-mx-auto flex flex-center">
          <img :src="qr.dataUrl" alt="QR Code" style="width: 220px; max-width: 70vw; display: block" />
        </div>

        <div class="text-caption text-grey-7 text-weight-medium q-mt-md">รหัสเข้าชั้นเรียน (Join Code)</div>
        <div class="join-code-banner q-my-sm q-py-xs q-px-md text-mono text-primary text-weight-bold">
          {{ qr.joinCode }}
        </div>

        <div class="text-caption text-grey-6 break-all q-px-md q-mt-xs">
          {{ qr.joinUrl }}
        </div>
      </q-card-section>

      <q-card-section v-else class="q-pa-xl">
        <q-spinner-dots color="primary" size="48px" />
        <div class="text-caption text-grey-6 q-mt-sm">กำลังสร้าง QR Code...</div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="between" class="q-px-md q-py-sm bg-grey-1">
        <q-btn flat color="negative" icon="refresh" label="รีเซ็ตรหัส" @click="reset" />
        <div class="row q-gutter-x-xs">
          <q-btn
            unelevated
            color="primary"
            icon="content_copy"
            label="คัดลอกลิงก์"
            @click="copy"
          />
          <q-btn flat label="ปิด" color="grey-8" v-close-popup />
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
  $q.dialog({
    title: 'รีเซ็ตรหัสชั้นเรียน',
    message: 'รหัสเดิมและ QR Code เดิมจะใช้งานไม่ได้อีกต่อไป ต้องการสร้างรหัสใหม่หรือไม่?',
    cancel: { label: 'ยกเลิก', flat: true },
    ok: { label: 'รีเซ็ต', color: 'negative', unelevated: true },
  }).onOk(async () => {
    await classesApi.resetCode(props.classId);
    await load();
    $q.notify({ type: 'positive', message: 'สร้างรหัสและ QR Code ใหม่แล้ว' });
  });
}
async function copy() {
  if (!qr.value) return;
  await copyToClipboard(qr.value.joinUrl);
  $q.notify({ type: 'positive', message: 'คัดลอกลิงก์เข้าร่วมแล้ว' });
}
</script>

<style scoped lang="scss">
.qr-frame {
  width: 250px;
  background: #ffffff;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
}

.join-code-banner {
  font-size: 32px;
  letter-spacing: 0.25em;
  background: #eef2ff;
  border-radius: 12px;
  display: inline-block;
  border: 2px dashed #818cf8;
}
</style>
