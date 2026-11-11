<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!cls" />
    <template v-if="cls">
      <!-- Course Hero Banner -->
      <div class="course-hero q-pa-md q-pa-sm-lg q-mb-md text-white shadow-2">
        <div class="row items-center justify-between q-col-gutter-sm">
          <div class="col-12 col-md-8">
            <div class="row items-center q-gutter-x-sm q-gutter-y-xs q-mb-xs wrap">
              <span class="hero-chip">{{ cls.courseCode }}</span>
              <span class="hero-chip">ภาคเรียนที่ {{ cls.semester }}/{{ cls.academicYear }}</span>
              <span v-if="cls.requireApproval" class="hero-chip bg-amber-9 text-white">ต้องอนุมัติสมาชิก</span>
              <span v-else class="hero-chip bg-emerald-9 text-white">เข้าห้องอัตโนมัติ</span>
            </div>
            <div class="text-h5 text-sm-h4 text-weight-bold q-mt-sm">{{ cls.name }}</div>
            <div class="text-body2 text-indigo-1 q-mt-xs">
              อาจารย์ผู้สอน: {{ cls.owner?.firstName }} {{ cls.owner?.lastName }} ({{ cls.owner?.email }})
            </div>
          </div>

          <div class="col-12 col-md-4 row items-center justify-start justify-md-end q-gutter-sm q-mt-xs q-mt-md-none">
            <!-- QR / Join Code Button -->
            <q-btn
              unelevated
              class="bg-white text-primary text-weight-bold shadow-1"
              icon="qr_code_2"
              label="QR & รหัสเข้าห้อง"
              @click="qrDialog = true"
            />
            <q-btn
              flat
              round
              class="text-white"
              icon="settings"
              style="background: rgba(255, 255, 255, 0.15)"
              @click="editDialog = true"
            >
              <q-tooltip>ตั้งค่าชั้นเรียน</q-tooltip>
            </q-btn>
          </div>
        </div>
      </div>

      <!-- Modern Tabs Bar (Mobile friendly with smooth horizontal swipe) -->
      <div class="tabs-card q-pa-xs q-mb-md">
        <q-tabs
          v-model="tab"
          dense
          align="left"
          active-color="primary"
          indicator-color="transparent"
          active-class="tab-active"
          class="custom-tabs text-grey-8"
          outside-arrows
          mobile-arrows
          inline-label
          no-caps
        >
          <q-tab name="students" icon="people" label="นิสิตในชั้นเรียน" />
          <q-tab name="assignments" icon="assignment" label="การบ้านและงาน" />
          <q-tab name="exams" icon="quiz" label="แบบทดสอบ / สอบ" />
          <q-tab name="videos" icon="play_circle" label="วิดีโอการสอน" />
          <q-tab name="dashboard" icon="insights" label="แดชบอร์ดคะแนน" />
        </q-tabs>
      </div>

      <!-- Tab Panels -->
      <q-tab-panels v-model="tab" animated class="bg-transparent">
        <q-tab-panel name="students" class="q-px-none q-py-xs">
          <StudentsTab :class-id="id" :require-approval="cls.requireApproval" />
        </q-tab-panel>
        <q-tab-panel name="assignments" class="q-px-none q-py-xs">
          <AssignmentsTab :class-id="id" />
        </q-tab-panel>
        <q-tab-panel name="exams" class="q-px-none q-py-xs">
          <ExamsTab :class-id="id" />
        </q-tab-panel>
        <q-tab-panel name="videos" class="q-px-none q-py-xs">
          <VideosTab :class-id="id" />
        </q-tab-panel>
        <q-tab-panel name="dashboard" class="q-px-none q-py-xs">
          <DashboardTab :class-id="id" />
        </q-tab-panel>
      </q-tab-panels>

      <QrDialog v-model="qrDialog" :class-id="id" />
      <ClassFormDialog v-model="editDialog" :edit="cls" @saved="load" @deleted="$router.replace({ name: 't-classes' })" />
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';
import StudentsTab from './StudentsTab.vue';
import AssignmentsTab from './AssignmentsTab.vue';
import ExamsTab from './ExamsTab.vue';
import VideosTab from './VideosTab.vue';
import DashboardTab from './DashboardTab.vue';
import QrDialog from 'components/QrDialog.vue';
import ClassFormDialog from 'components/ClassFormDialog.vue';

const props = defineProps<{ id: string }>();
const route = useRoute();
const router = useRouter();
const cls = ref<ClassItem | null>(null);
const tab = ref((route.query.tab as string) || 'students');
const qrDialog = ref(false);
const editDialog = ref(false);

watch(tab, (t) => router.replace({ query: { ...route.query, tab: t } }));

async function load() {
  cls.value = await classesApi.get(props.id);
}
onMounted(load);
</script>

<style scoped lang="scss">
.course-hero {
  border-radius: var(--radius-card, 12px);
  background: linear-gradient(135deg, #312e81 0%, #4338ca 50%, #6366f1 100%);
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

:deep(.tab-active) {
  background: #eef2ff !important;
  color: #4f46e5 !important;
  font-weight: 600;
  border-radius: var(--radius-control, 12px) !important;
}
</style>
