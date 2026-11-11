<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!cls" />
    <template v-if="cls">
      <!-- Course Hero Banner -->
      <div class="course-hero q-pa-md q-pa-sm-lg q-mb-md text-white shadow-2">
        <div class="row items-center justify-between">
          <div>
            <div class="row items-center q-gutter-x-sm q-gutter-y-xs q-mb-xs wrap">
              <span class="hero-chip">{{ cls.courseCode }}</span>
              <span class="hero-chip">ภาคเรียนที่ {{ cls.semester }}/{{ cls.academicYear }}</span>
            </div>
            <div class="text-h5 text-sm-h4 text-weight-bold q-mt-sm">{{ cls.name }}</div>
            <div class="text-body2 text-teal-1 q-mt-xs">
              อาจารย์ผู้สอน: {{ cls.owner?.firstName }} {{ cls.owner?.lastName }} ({{ cls.owner?.email }})
            </div>
          </div>
        </div>
      </div>

      <!-- Modern Tabs Bar (Mobile friendly with smooth horizontal swipe) -->
      <div class="tabs-card q-pa-xs q-mb-md">
        <q-tabs
          v-model="tab"
          dense
          align="left"
          active-color="teal-8"
          indicator-color="transparent"
          active-class="tab-active-student"
          class="custom-tabs text-grey-8"
          outside-arrows
          mobile-arrows
          inline-label
          no-caps
        >
          <q-tab name="assignments" icon="assignment" label="การบ้านและงาน" />
          <q-tab name="exams" icon="quiz" label="แบบทดสอบ / สอบ" />
          <q-tab name="videos" icon="play_circle" label="วิดีโอการสอน" />
          <q-tab name="progress" icon="insights" label="คะแนนและความคืบหน้า" />
        </q-tabs>
      </div>

      <!-- Tab Panels -->
      <q-tab-panels v-model="tab" animated class="bg-transparent">
        <q-tab-panel name="assignments" class="q-px-none q-py-xs">
          <StudentAssignmentsTab :class-id="id" />
        </q-tab-panel>
        <q-tab-panel name="exams" class="q-px-none q-py-xs">
          <StudentExamsTab :class-id="id" />
        </q-tab-panel>
        <q-tab-panel name="videos" class="q-px-none q-py-xs">
          <StudentVideosTab :class-id="id" />
        </q-tab-panel>
        <q-tab-panel name="progress" class="q-px-none q-py-xs">
          <StudentProgressTab :class-id="id" />
        </q-tab-panel>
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

async function load() {
  cls.value = await classesApi.get(props.id);
}
onMounted(load);
</script>

<style scoped lang="scss">
.course-hero {
  border-radius: var(--radius-card, 12px);
  background: linear-gradient(135deg, #0f766e 0%, #0d9488 50%, #14b8a6 100%);
}

.hero-chip {
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
  padding: 3px 12px;
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 500;
}

.tabs-card {
  background: #ffffff;
  border-radius: var(--radius-card, 12px);
  border: 1px solid rgba(226, 232, 240, 0.9);
  max-width: 100%;
  overflow-x: auto;
}

.custom-tabs :deep(.q-tab) {
  border-radius: var(--radius-control, 12px) !important;
  margin: 0 4px;
  min-height: 40px;
  font-weight: 500;
  transition: all 0.2s ease;
  overflow: hidden;
  white-space: nowrap;
  flex-shrink: 0;
}

:deep(.tab-active-student) {
  background: #f0fdfa !important;
  color: #0f766e !important;
  font-weight: 600;
  border-radius: var(--radius-control, 12px) !important;
}
</style>
