<template>
  <span :class="['modern-pill', `pill-${meta.colorClass}`]">
    <q-icon :name="meta.icon" size="14px" />
    <span>{{ meta.label }}</span>
    <span v-if="extra" class="q-ml-xs text-weight-regular">({{ extra }})</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { SubmissionStatus } from 'src/types';

const props = defineProps<{ status: SubmissionStatus; extra?: string | undefined }>();

const statusMap: Record<SubmissionStatus, { label: string; colorClass: string; icon: string }> = {
  NOT_SUBMITTED: { label: 'ยังไม่ส่ง', colorClass: 'grey', icon: 'radio_button_unchecked' },
  SUBMITTED: { label: 'ส่งแล้ว', colorClass: 'blue', icon: 'cloud_done' },
  LATE: { label: 'ส่งช้า', colorClass: 'orange', icon: 'schedule' },
  GRADED: { label: 'ตรวจแล้ว', colorClass: 'green', icon: 'check_circle' },
  RETURNED: { label: 'ส่งคืนให้แก้', colorClass: 'purple', icon: 'replay' },
};

const meta = computed(() => statusMap[props.status] ?? statusMap.NOT_SUBMITTED);
</script>

<style scoped lang="scss">
.modern-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: var(--radius-badge, 8px);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
}

.pill-grey {
  background-color: #f1f5f9;
  color: #475569;
  border: 1px solid #cbd5e1;
}

.pill-blue {
  background-color: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.pill-orange {
  background-color: #fff7ed;
  color: #c2410c;
  border: 1px solid #fed7aa;
}

.pill-green {
  background-color: #f0fdf4;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.pill-purple {
  background-color: #faf5ff;
  color: #7e22ce;
  border: 1px solid #e9d5ff;
}
</style>
