<template>
  <div class="q-mt-md">
    <div class="row items-center q-mb-sm">
      <div class="text-subtitle1">งานทั้งหมด ({{ rows.length }})</div>
      <q-space />
      <q-btn color="primary" icon="add" label="สร้างงาน" unelevated :to="{ name: 't-assignment-new', params: { id: classId } }" />
    </div>
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && rows.length === 0" class="text-center text-grey q-pa-lg">ยังไม่มีงาน</div>
    <q-list bordered separator class="rounded-borders bg-white">
      <q-item v-for="a in rows" :key="a.id" clickable :to="{ name: 't-submissions', params: { aid: a.id } }">
        <q-item-section avatar>
          <q-icon :name="a.type === 'CODE' ? 'code' : 'assignment'" :color="a.type === 'CODE' ? 'deep-purple' : 'primary'" />
        </q-item-section>
        <q-item-section>
          <q-item-label>
            {{ a.title }}
            <q-badge v-if="!a.published" color="grey" class="q-ml-xs">ร่าง</q-badge>
          </q-item-label>
          <q-item-label caption>
            กำหนดส่ง {{ fmtDate(a.dueAt) }} · เต็ม {{ a.maxScore }} ·
            {{ a.allowLate ? `รับส่งช้า (หัก ${a.latePenaltyPct}%)` : 'ไม่รับส่งช้า' }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <div class="row items-center no-wrap">
            <q-chip dense color="grey-3">ส่งแล้ว {{ a._count?.submissions ?? 0 }}</q-chip>
            <q-btn flat dense round icon="edit" :to="{ name: 't-assignment-edit', params: { aid: a.id } }" @click.stop />
            <q-btn flat dense round icon="delete" color="negative" @click.stop.prevent="remove(a)" />
          </div>
        </q-item-section>
      </q-item>
    </q-list>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { assignmentsApi } from 'src/api';
import { fmtDate } from 'src/composables/useFormat';
import type { Assignment } from 'src/types';

const props = defineProps<{ classId: string }>();
const $q = useQuasar();
const rows = ref<Assignment[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    rows.value = await assignmentsApi.list(props.classId);
  } finally {
    loading.value = false;
  }
}
function remove(a: Assignment) {
  $q.dialog({ title: 'ลบงาน', message: `ลบ "${a.title}" และการส่งทั้งหมด?`, cancel: true, persistent: true }).onOk(async () => {
    await assignmentsApi.remove(a.id);
    await load();
  });
}
onMounted(load);
</script>
