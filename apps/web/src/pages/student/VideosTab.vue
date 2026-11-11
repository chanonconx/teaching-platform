<template>
  <div class="q-mt-md">
    <q-inner-loading :showing="loading" />
    <div v-if="!loading && rows.length === 0" class="text-center text-grey q-pa-lg">ยังไม่มีคลิป</div>
    <q-list bordered separator class="rounded-borders bg-white">
      <q-item v-for="v in rows" :key="v.id" clickable :to="{ name: 's-video', params: { vid: v.id } }">
        <q-item-section avatar><q-icon :name="v.myProgress?.completed ? 'check_circle' : 'play_circle'" :color="v.myProgress?.completed ? 'green' : 'teal'" size="md" /></q-item-section>
        <q-item-section>
          <q-item-label>{{ v.title }}</q-item-label>
          <q-item-label caption>
            {{ v.durationSec ? fmtDuration(v.durationSec) + ' นาที' : '' }}
            <span v-if="v.forceComplete"> · บังคับดูให้จบ</span>
            <span v-if="v.resumePolicy === 'RESTART_ON_EXIT'"> · ออกก่อนดูจบต้องเริ่มใหม่</span>
          </q-item-label>
          <q-linear-progress :value="(v.myProgress?.watchedPct ?? 0) / 100" :color="v.myProgress?.completed ? 'green' : 'teal'" class="q-mt-xs" />
        </q-item-section>
        <q-item-section side>
          <q-chip dense :color="v.myProgress?.completed ? 'green' : 'grey-3'" :text-color="v.myProgress?.completed ? 'white' : 'black'">
            {{ v.myProgress?.completed ? 'ดูจบแล้ว' : `${v.myProgress?.watchedPct ?? 0}%` }}
          </q-chip>
        </q-item-section>
      </q-item>
    </q-list>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { videosApi } from 'src/api';
import { fmtDuration } from 'src/composables/useFormat';
import type { Video } from 'src/types';

const props = defineProps<{ classId: string }>();
const rows = ref<Video[]>([]);
const loading = ref(true);
onMounted(async () => {
  try {
    rows.value = await videosApi.list(props.classId);
  } finally {
    loading.value = false;
  }
});
</script>
