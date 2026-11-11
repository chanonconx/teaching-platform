<template>
  <div class="q-mt-md">
    <div class="row items-center q-mb-sm">
      <div class="text-subtitle1">ข้อสอบ ({{ rows.length }})</div>
      <q-space />
      <q-btn color="primary" icon="add" label="สร้างข้อสอบ" unelevated :to="{ name: 't-exam-new', params: { id: classId } }" />
    </div>
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && rows.length === 0" class="text-center text-grey q-pa-lg">ยังไม่มีข้อสอบ</div>
    <q-list bordered separator class="rounded-borders bg-white">
      <q-item v-for="e in rows" :key="e.id" clickable :to="{ name: 't-exam-monitor', params: { eid: e.id } }">
        <q-item-section avatar><q-icon name="quiz" :color="e.antiCheat ? 'red' : 'primary'" /></q-item-section>
        <q-item-section>
          <q-item-label>
            {{ e.title }}
            <q-badge v-if="!e.published" color="grey" class="q-ml-xs">ร่าง</q-badge>
            <q-badge v-if="e.antiCheat" color="red" class="q-ml-xs">anti-cheat</q-badge>
          </q-item-label>
          <q-item-label caption>
            {{ e._count?.questions ?? 0 }} ข้อ · {{ e.totalPoints }} คะแนน · {{ e.durationMin ? `${e.durationMin} นาที` : 'ไม่จับเวลา' }}
            · เปิด {{ fmtDate(e.openAt) }} – ปิด {{ fmtDate(e.closeAt) }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <div class="row items-center no-wrap">
            <q-chip dense color="grey-3">ทำแล้ว {{ e._count?.attempts ?? 0 }}</q-chip>
            <q-btn flat dense round icon="grading" :to="{ name: 't-exam-grade', params: { eid: e.id } }" @click.stop><q-tooltip>ตรวจอัตนัย</q-tooltip></q-btn>
            <q-btn flat dense round icon="edit" :to="{ name: 't-exam-edit', params: { eid: e.id } }" @click.stop />
            <q-btn flat dense round icon="delete" color="negative" @click.stop.prevent="remove(e)" />
          </div>
        </q-item-section>
      </q-item>
    </q-list>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { examsApi } from 'src/api';
import { fmtDate } from 'src/composables/useFormat';
import type { Exam } from 'src/types';

const props = defineProps<{ classId: string }>();
const $q = useQuasar();
const rows = ref<Exam[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    rows.value = await examsApi.list(props.classId);
  } finally {
    loading.value = false;
  }
}
function remove(e: Exam) {
  $q.dialog({ title: 'ลบข้อสอบ', message: `ลบ "${e.title}" และผลสอบทั้งหมด?`, cancel: true, persistent: true }).onOk(async () => {
    await examsApi.remove(e.id);
    await load();
  });
}
onMounted(load);
</script>
