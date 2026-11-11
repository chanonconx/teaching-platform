<template>
  <div class="q-mt-md">
    <q-inner-loading :showing="!data" />
    <StudentProgressView v-if="data" :data="data" :class-id="classId" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { classesApi } from 'src/api';
import StudentProgressView from 'components/StudentProgressView.vue';

const props = defineProps<{ classId: string }>();
const data = ref<any>(null);
onMounted(async () => {
  data.value = await classesApi.me(props.classId);
});
</script>
