<template>
  <div ref="el" class="monaco-wrap" :style="{ height }" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import type { CodeLanguage } from 'src/types';

// Monaco ต้องการ worker อย่างน้อย 1 ตัว (ใช้ตัวทั่วไปกับทุกภาษา: มี syntax highlight ไม่มี language service)
(self as any).MonacoEnvironment ??= { getWorker: () => new EditorWorker() };

const props = withDefaults(
  defineProps<{ modelValue: string; language: CodeLanguage; readonly?: boolean; height?: string }>(),
  { readonly: false, height: '420px' },
);
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>();

const monacoLang: Record<CodeLanguage, string> = {
  PYTHON: 'python',
  C: 'c',
  CPP: 'cpp',
  JAVA: 'java',
  JAVASCRIPT: 'javascript',
};

const el = ref<HTMLElement | null>(null);
let editor: monaco.editor.IStandaloneCodeEditor | null = null;

onMounted(() => {
  editor = monaco.editor.create(el.value!, {
    value: props.modelValue,
    language: monacoLang[props.language],
    readOnly: props.readonly,
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 14,
    tabSize: 4,
    scrollBeyondLastLine: false,
    theme: 'vs',
  });
  editor.onDidChangeModelContent(() => {
    const v = editor!.getValue();
    if (v !== props.modelValue) emit('update:modelValue', v);
  });
});

watch(
  () => props.modelValue,
  (v) => {
    if (editor && editor.getValue() !== v) editor.setValue(v);
  },
);
watch(
  () => props.language,
  (l) => {
    const m = editor?.getModel();
    if (m) monaco.editor.setModelLanguage(m, monacoLang[l]);
  },
);
watch(
  () => props.readonly,
  (r) => editor?.updateOptions({ readOnly: r }),
);

onBeforeUnmount(() => editor?.dispose());
</script>
