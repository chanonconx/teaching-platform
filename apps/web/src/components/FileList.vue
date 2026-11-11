<template>
  <div v-if="files.length" class="q-gutter-y-sm">
    <div
      v-for="f in files"
      :key="f.id"
      class="file-item-card row items-center justify-between q-pa-sm"
      @click="open(f)"
    >
      <div class="row items-center no-wrap col ellipsis q-mr-sm">
        <div :class="['file-icon-bubble flex flex-center q-mr-md', iconMeta(f.mimeType).bg]">
          <q-icon :name="iconMeta(f.mimeType).icon" size="22px" :class="iconMeta(f.mimeType).color" />
        </div>
        <div class="ellipsis">
          <div class="text-body2 text-weight-bold text-dark ellipsis cursor-pointer hover-link">
            {{ f.originalName }}
          </div>
          <div class="text-caption text-grey-6">{{ fmtBytes(f.size) }}</div>
        </div>
      </div>

      <div class="row items-center q-gutter-xs">
        <q-btn
          flat
          round
          dense
          color="primary"
          icon="download"
          @click.stop="open(f)"
        >
          <q-tooltip>ดาวน์โหลด / เปิดดูไฟล์</q-tooltip>
        </q-btn>
        <q-btn
          v-if="removable"
          flat
          round
          dense
          color="negative"
          icon="delete"
          @click.stop="$emit('remove', f)"
        >
          <q-tooltip>ลบไฟล์</q-tooltip>
        </q-btn>
      </div>
    </div>
  </div>
  <div v-else-if="emptyText" class="text-caption text-grey-6 q-pa-sm bg-grey-1 rounded-borders text-center">
    {{ emptyText }}
  </div>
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

function iconMeta(mime: string) {
  if (mime.startsWith('image/')) return { icon: 'image', color: 'text-indigo-7', bg: 'bg-indigo-1' };
  if (mime.startsWith('video/')) return { icon: 'movie', color: 'text-red-7', bg: 'bg-red-1' };
  if (mime.includes('pdf')) return { icon: 'picture_as_pdf', color: 'text-negative', bg: 'bg-red-1' };
  if (mime.includes('zip') || mime.includes('rar')) return { icon: 'folder_zip', color: 'text-amber-8', bg: 'bg-amber-1' };
  if (mime.includes('sheet') || mime.includes('excel')) return { icon: 'table_chart', color: 'text-positive', bg: 'bg-green-1' };
  if (mime.includes('presentation') || mime.includes('powerpoint')) return { icon: 'slideshow', color: 'text-deep-orange-7', bg: 'bg-orange-1' };
  if (mime.includes('word')) return { icon: 'description', color: 'text-blue-7', bg: 'bg-blue-1' };
  return { icon: 'insert_drive_file', color: 'text-grey-7', bg: 'bg-grey-2' };
}

async function open(f: StoredFile) {
  const { url } = await filesApi.url(f.id);
  window.open(url, '_blank');
}
</script>

<style scoped lang="scss">
.file-item-card {
  background: #ffffff;
  border-radius: var(--radius-control);
  border: 1px solid rgba(226, 232, 240, 0.9);
  transition: all 0.15s ease-in-out;
  cursor: pointer;

  &:hover {
    border-color: #cbd5e1;
    background: #f8fafc;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  }
}

.file-icon-bubble {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-badge);
  flex-shrink: 0;
}

.hover-link:hover {
  color: #4f46e5;
  text-decoration: underline;
}
</style>