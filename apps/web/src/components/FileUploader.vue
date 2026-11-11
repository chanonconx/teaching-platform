<template>
  <div>
    <q-file
      :model-value="null"
      outlined
      dense
      :label="label"
      :accept="accept"
      :multiple="multiple"
      :disable="uploading"
      @update:model-value="onPick"
    >
      <template #prepend><q-icon name="attach_file" /></template>
    </q-file>
    <q-linear-progress v-if="uploading" :value="progress / 100" class="q-mt-xs" color="primary" />
    <FileList class="q-mt-sm" :files="modelValue" removable @remove="remove" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { filesApi } from 'src/api';
import type { StoredFile } from 'src/types';
import FileList from './FileList.vue';

const props = withDefaults(
  defineProps<{ modelValue: StoredFile[]; label?: string; accept?: string; multiple?: boolean }>(),
  { label: 'แนบไฟล์', accept: '', multiple: true },
);
const emit = defineEmits<{ (e: 'update:modelValue', v: StoredFile[]): void }>();

const uploading = ref(false);
const progress = ref(0);

async function onPick(v: File | File[] | null) {
  if (!v) return;
  const files = Array.isArray(v) ? v : [v];
  uploading.value = true;
  try {
    const uploaded: StoredFile[] = [];
    for (const f of files) {
      progress.value = 0;
      uploaded.push(await filesApi.upload(f, (p) => (progress.value = p)));
    }
    emit('update:modelValue', props.multiple ? [...props.modelValue, ...uploaded] : uploaded);
  } catch {
    /* interceptor */
  } finally {
    uploading.value = false;
  }
}

function remove(f: StoredFile) {
  emit(
    'update:modelValue',
    props.modelValue.filter((x) => x.id !== f.id),
  );
}
</script>
