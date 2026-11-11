<template>
  <q-list v-if="files.length" dense bordered separator class="rounded-borders">
    <q-item v-for="f in files" :key="f.id" clickable @click="open(f)">
      <q-item-section avatar><q-icon :name="iconFor(f.mimeType)" color="grey-7" /></q-item-section>
      <q-item-section>
        <q-item-label class="ellipsis">{{ f.originalName }}</q-item-label>
        <q-item-label caption>{{ fmtBytes(f.size) }}</q-item-label>
      </q-item-section>
      <q-item-section side>
        <div class="row no-wrap">
          <q-btn flat dense round icon="download" @click.stop="open(f)" />
          <q-btn v-if="removable" flat dense round icon="close" color="negative" @click.stop="$emit('remove', f)" />
        </div>
      </q-item-section>
    </q-item>
  </q-list>
  <div v-else-if="emptyText" class="text-caption text-grey">{{ emptyText }}</div>
</template>

<script setup lang="ts">
import { filesApi } from 'src/api';
import { fmtBytes } from 'src/composables/useFormat';
import type { StoredFile } from 'src/types';

withDefaults(defineProps<{ files: StoredFile[]; removable?: boolean; emptyText?: string }>(), {
  removable: false,
  emptyText: '',
});
defineEmits<{ (e: 'remove', f: StoredFile): void }>();

function iconFor(mime: string) {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'movie';
  if (mime.includes('pdf')) return 'picture_as_pdf';
  if (mime.includes('zip') || mime.includes('rar')) return 'folder_zip';
  if (mime.includes('sheet') || mime.includes('excel')) return 'table_chart';
  if (mime.includes('presentation') || mime.includes('powerpoint')) return 'slideshow';
  if (mime.includes('word')) return 'description';
  return 'insert_drive_file';
}

async function open(f: StoredFile) {
  const { url } = await filesApi.url(f.id);
  window.open(url, '_blank');
}
</script>
