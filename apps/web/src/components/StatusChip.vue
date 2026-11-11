<template>
  <q-chip dense square :color="meta.color" text-color="white" :icon="meta.icon" class="status-chip">
    {{ meta.label }}<span v-if="extra"> · {{ extra }}</span>
  </q-chip>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { submissionStatusMeta } from 'src/composables/useFormat';
import type { SubmissionStatus } from 'src/types';

const props = defineProps<{ status: SubmissionStatus; extra?: string | undefined }>();
const meta = computed(() => submissionStatusMeta[props.status] ?? submissionStatusMeta.NOT_SUBMITTED);
</script>
