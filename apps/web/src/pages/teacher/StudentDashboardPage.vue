<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!data" />
    <template v-if="data">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el label="Dashboard" :to="{ name: 't-class', params: { id }, query: { tab: 'dashboard' } }" />
        <q-breadcrumbs-el :label="`${data.student.firstName} ${data.student.lastName}`" />
      </q-breadcrumbs>
      <StudentProgressView :data="data" :class-id="id" teacher />
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { dashboardApi } from 'src/api';
import StudentProgressView from 'components/StudentProgressView.vue';

const props = defineProps<{ id: string; studentId: string }>();
const data = ref<any>(null);
onMounted(async () => {
  data.value = await dashboardApi.student(props.id, props.studentId);
});
</script>
