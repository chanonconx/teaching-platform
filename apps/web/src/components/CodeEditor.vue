<template>
  <div class="code-editor-container">
    <div class="editor-header row items-center justify-between q-px-sm">
      <div class="row items-center q-gutter-x-xs">
        <span class="mac-dot bg-red-5" />
        <span class="mac-dot bg-amber-5" />
        <span class="mac-dot bg-positive" />
        <span class="text-caption text-grey-7 q-ml-sm text-weight-medium font-mono">
          main.{{ extMap[language] }}
        </span>
      </div>
      <div class="text-caption text-grey-6 font-mono text-uppercase">
        {{ language }}
      </div>
    </div>
    <div ref="el" class="monaco-wrap" :style="{ height }" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import type { CodeLanguage } from 'src/types';

// Monaco ต้องการ worker อย่างน้อย 1 ตัว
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

const extMap: Record<CodeLanguage, string> = {
  PYTHON: 'py',
  C: 'c',
  CPP: 'cpp',
  JAVA: 'java',
  JAVASCRIPT: 'js',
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
    fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
    fontSize: 14,
    lineHeight: 22,
    tabSize: 4,
    scrollBeyondLastLine: false,
    theme: 'vs',
    renderLineHighlight: 'all',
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

onBeforeUnmount(() => {
  editor?.dispose();
});
</script>

<style scoped lang="scss">
.code-editor-container {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.editor-header {
  height: 34px;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
}

.mac-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.monaco-wrap {
  border: none;
  border-radius: 0;
}
</style>
