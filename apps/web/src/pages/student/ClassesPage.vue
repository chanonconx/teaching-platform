<template>
  <q-page class="page-container">
    <div class="row items-center q-mb-md">
      <div class="text-h5">ชั้นเรียนของฉัน</div>
      <q-space />
      <q-btn color="primary" icon="qr_code_scanner" label="เข้าร่วมชั้นเรียน" unelevated @click="joinDialog = true" />
    </div>
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && classes.length === 0" class="text-center text-grey q-pa-xl">
      <q-icon name="school" size="64px" />
      <div class="q-mt-sm">ยังไม่ได้เข้าร่วมชั้นเรียน สแกน QR Code จากอาจารย์หรือกด "เข้าร่วมชั้นเรียน"</div>
    </div>
    <div class="row q-col-gutter-md">
      <div v-for="c in classes" :key="c.id" class="col-12 col-sm-6 col-md-4">
        <q-card class="full-height" :class="{ 'cursor-pointer': c.memberStatus === 'ACTIVE' }" @click="open(c)">
          <q-card-section>
            <div class="text-subtitle1 text-weight-medium ellipsis">{{ c.name }}</div>
            <div class="text-caption text-grey">{{ c.courseCode }} · ภาค {{ c.semester }}/{{ c.academicYear }}</div>
            <div class="text-caption text-grey">อาจารย์ {{ c.owner?.firstName }} {{ c.owner?.lastName }}</div>
          </q-card-section>
          <q-card-section v-if="c.memberStatus === 'PENDING'" class="q-pt-none">
            <q-chip dense color="orange-2" icon="hourglass_top" label="รออาจารย์อนุมัติ" />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <q-dialog v-model="joinDialog">
      <q-card style="width: 400px; max-width: 95vw">
        <q-card-section class="text-h6">เข้าร่วมชั้นเรียน</q-card-section>
        <q-card-section class="text-body2">
          สแกน QR Code ที่อาจารย์แสดงด้วยกล้องมือถือ หรือวางลิงก์เข้าร่วมที่ได้รับด้านล่าง
          <q-input v-model="link" outlined dense class="q-mt-sm" placeholder="http://.../join/xxxx" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="ปิด" v-close-popup />
          <q-btn color="primary" unelevated label="ไปต่อ" :disable="!joinId" @click="goJoin" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';

const router = useRouter();
const classes = ref<ClassItem[]>([]);
const loading = ref(true);
const joinDialog = ref(false);
const link = ref('');
const joinId = computed(() => /join\/([0-9a-f-]{36})/i.exec(link.value)?.[1] ?? null);

onMounted(async () => {
  try {
    classes.value = await classesApi.list();
  } finally {
    loading.value = false;
  }
});

function open(c: ClassItem) {
  if (c.memberStatus === 'ACTIVE') void router.push({ name: 's-class', params: { id: c.id } });
}
function goJoin() {
  if (joinId.value) void router.push({ name: 'join', params: { classId: joinId.value } });
}
</script>
