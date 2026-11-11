<template>
  <q-page class="page-container">
    <div class="row items-center q-mb-md">
      <div class="text-h5">ชั้นเรียนของฉัน</div>
      <q-space />
      <q-btn color="primary" icon="add" label="สร้างชั้นเรียน" unelevated @click="openCreate" />
    </div>

    <q-inner-loading :showing="loading" />
    <div v-if="!loading && classes.length === 0" class="text-center text-grey q-pa-xl">
      <q-icon name="school" size="64px" />
      <div class="q-mt-sm">ยังไม่มีชั้นเรียน กดปุ่ม "สร้างชั้นเรียน" เพื่อเริ่มต้น</div>
    </div>

    <div class="row q-col-gutter-md">
      <div v-for="c in classes" :key="c.id" class="col-12 col-sm-6 col-md-4">
        <q-card class="cursor-pointer full-height" @click="$router.push({ name: 't-class', params: { id: c.id } })">
          <q-card-section>
            <div class="text-subtitle1 text-weight-medium ellipsis">{{ c.name }}</div>
            <div class="text-caption text-grey">{{ c.courseCode }} · ภาค {{ c.semester }}/{{ c.academicYear }}</div>
          </q-card-section>
          <q-separator />
          <q-card-section class="row items-center text-caption">
            <q-icon name="people" class="q-mr-xs" /> {{ c._count?.members ?? 0 }} คน
            <q-space />
            <q-chip dense square color="grey-2" class="text-mono">{{ c.joinCode }}</q-chip>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <ClassFormDialog v-model="dialog" @saved="load" />
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';
import ClassFormDialog from 'components/ClassFormDialog.vue';

const classes = ref<ClassItem[]>([]);
const loading = ref(true);
const dialog = ref(false);

async function load() {
  loading.value = true;
  try {
    classes.value = await classesApi.list();
  } finally {
    loading.value = false;
  }
}
function openCreate() {
  dialog.value = true;
}
onMounted(load);
</script>
