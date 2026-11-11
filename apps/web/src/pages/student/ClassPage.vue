<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!cls" />
    <template v-if="cls">
      <div class="q-mb-sm">
        <div class="text-h5">{{ cls.name }}</div>
        <div class="text-caption text-grey">
          {{ cls.courseCode }} · ภาค {{ cls.semester }}/{{ cls.academicYear }} · อาจารย์ {{ cls.owner?.firstName }} {{ cls.owner?.lastName }}
        </div>
      </div>
      <q-tabs v-model="tab" dense align="left" class="text-grey" active-color="primary" indicator-color="primary" narrow-indicator>
        <q-tab name="assignments" label="งาน" icon="assignment" />
        <q-tab name="exams" label="ข้อสอบ" icon="quiz" />
        <q-tab name="videos" label="คลิป" icon="play_circle" />
        <q-tab name="progress" label="คะแนนของฉัน" icon="insights" />
      </q-tabs>
      <q-separator />
      <q-tab-panels v-model="tab" animated class="bg-transparent">
        <q-tab-panel name="assignments" class="q-px-none"><StudentAssignmentsTab :class-id="id" /></q-tab-panel>
        <q-tab-panel name="exams" class="q-px-none"><StudentExamsTab :class-id="id" /></q-tab-panel>
        <q-tab-panel name="videos" class="q-px-none"><StudentVideosTab :class-id="id" /></q-tab-panel>
        <q-tab-panel name="progress" class="q-px-none"><StudentProgressTab :class-id="id" /></q-tab-panel>
      </q-tab-panels>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';
import StudentAssignmentsTab from './AssignmentsTab.vue';
import StudentExamsTab from './ExamsTab.vue';
import StudentVideosTab from './VideosTab.vue';
import StudentProgressTab from './ProgressTab.vue';

const props = defineProps<{ id: string }>();
const route = useRoute();
const router = useRouter();
const cls = ref<ClassItem | null>(null);
const tab = ref((route.query.tab as string) || 'assignments');
watch(tab, (t) => router.replace({ query: { ...route.query, tab: t } }));

onMounted(async () => {
  cls.value = await classesApi.get(props.id);
});
</script>
