<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!cls" />
    <template v-if="cls">
      <div class="row items-center q-mb-sm">
        <div>
          <div class="text-h5">{{ cls.name }}</div>
          <div class="text-caption text-grey">{{ cls.courseCode }} · ภาค {{ cls.semester }}/{{ cls.academicYear }}</div>
        </div>
        <q-space />
        <q-btn outline color="primary" icon="qr_code_2" label="QR / รหัสเข้าชั้นเรียน" @click="qrDialog = true" />
        <q-btn flat round icon="settings" class="q-ml-sm" @click="editDialog = true"><q-tooltip>ตั้งค่าชั้นเรียน</q-tooltip></q-btn>
      </div>

      <q-tabs v-model="tab" dense align="left" class="text-grey" active-color="primary" indicator-color="primary" narrow-indicator>
        <q-tab name="students" label="นิสิต" icon="people" />
        <q-tab name="assignments" label="งาน" icon="assignment" />
        <q-tab name="exams" label="ข้อสอบ" icon="quiz" />
        <q-tab name="videos" label="คลิป" icon="play_circle" />
        <q-tab name="dashboard" label="Dashboard" icon="insights" />
      </q-tabs>
      <q-separator />

      <q-tab-panels v-model="tab" animated class="bg-transparent">
        <q-tab-panel name="students" class="q-px-none"><StudentsTab :class-id="id" :require-approval="cls.requireApproval" /></q-tab-panel>
        <q-tab-panel name="assignments" class="q-px-none"><AssignmentsTab :class-id="id" /></q-tab-panel>
        <q-tab-panel name="exams" class="q-px-none"><ExamsTab :class-id="id" /></q-tab-panel>
        <q-tab-panel name="videos" class="q-px-none"><VideosTab :class-id="id" /></q-tab-panel>
        <q-tab-panel name="dashboard" class="q-px-none"><DashboardTab :class-id="id" /></q-tab-panel>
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
