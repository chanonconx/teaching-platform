<template>
  <q-page class="page-container">
    <q-breadcrumbs class="q-mb-md">
      <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 't-classes' }" />
      <q-breadcrumbs-el v-if="classId" label="งาน" :to="{ name: 't-class', params: { id: classId }, query: { tab: 'assignments' } }" />
      <q-breadcrumbs-el :label="isEdit ? 'แก้ไขงาน' : 'สร้างงาน'" />
    </q-breadcrumbs>

    <q-form @submit="save">
      <q-card flat bordered>
        <q-card-section class="q-gutter-md">
          <q-btn-toggle v-model="form.type" unelevated toggle-color="primary" :disable="isEdit"
            :options="[{ label: 'งานทั่วไป (ไฟล์/ข้อความ)', value: 'FILE', icon: 'assignment' }, { label: 'โจทย์เขียนโปรแกรม', value: 'CODE', icon: 'code' }]" />
          <q-input v-model="form.title" label="ชื่องาน *" outlined :rules="[(v) => !!v || 'จำเป็น']" />
          <q-input v-model="form.description" label="รายละเอียด (รองรับหลายบรรทัด)" type="textarea" outlined autogrow />
          <div class="row q-col-gutter-md">
            <q-input class="col-12 col-sm-4" v-model.number="form.maxScore" label="คะแนนเต็ม" type="number" outlined :rules="[(v) => v >= 0 || '>= 0']" />
            <q-input class="col-12 col-sm-8" v-model="form.dueAt" label="กำหนดส่ง" outlined type="datetime-local" stack-label clearable />
          </div>
          <div class="row q-col-gutter-md items-center">
            <div class="col-12 col-sm-4"><q-toggle v-model="form.allowLate" label="รับงานส่งช้า" /></div>
            <q-input class="col-12 col-sm-4" v-model.number="form.latePenaltyPct" label="หักคะแนนส่งช้า (%)" type="number" outlined :disable="!form.allowLate" :rules="[(v) => (v >= 0 && v <= 100) || '0-100']" />
            <div class="col-12 col-sm-4"><q-toggle v-model="form.published" label="เผยแพร่ให้นิสิตเห็น" /></div>
          </div>
          <div>
            <div class="text-subtitle2 q-mb-xs">ไฟล์แนบ</div>
            <FileUploader v-model="attachments" />
          </div>
        </q-card-section>

        <template v-if="form.type === 'CODE'">
          <q-separator />
          <q-card-section>
            <div class="text-subtitle1 q-mb-sm"><q-icon name="code" /> โจทย์เขียนโปรแกรม</div>
            <CodeProblemEditor v-model="codeProblem" />
          </q-card-section>
        </template>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="ยกเลิก" @click="$router.back()" />
          <q-btn type="submit" color="primary" unelevated :label="isEdit ? 'บันทึก' : 'สร้างงาน'" :loading="saving" />
        </q-card-actions>
      </q-card>
    </q-form>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { assignmentsApi, codeApi } from 'src/api';
import type { CodeProblem, StoredFile, TestCase } from 'src/types';
import FileUploader from 'components/FileUploader.vue';
import CodeProblemEditor, { emptyCodeProblem } from 'components/CodeProblemEditor.vue';

const props = defineProps<{ id?: string; aid?: string }>();
const router = useRouter();
const $q = useQuasar();
const isEdit = computed(() => !!props.aid);
const classId = ref(props.id ?? '');
const saving = ref(false);
const attachments = ref<StoredFile[]>([]);
const codeProblem = ref<Partial<CodeProblem> & { testCases: TestCase[] }>(emptyCodeProblem());

const form = reactive({
  type: 'FILE' as 'FILE' | 'CODE',
  title: '',
  description: '',
  maxScore: 10,
  dueAt: '' as string | null,
  allowLate: true,
  latePenaltyPct: 0,
  published: true,
});

function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

onMounted(async () => {
  if (props.aid) {
    const a = await assignmentsApi.get(props.aid);
    classId.value = a.classId;
    Object.assign(form, {
      type: a.type,
      title: a.title,
      description: a.description,
      maxScore: a.maxScore,
      dueAt: toLocalInput(a.dueAt),
      allowLate: a.allowLate,
      latePenaltyPct: a.latePenaltyPct,
      published: a.published,
    });
    attachments.value = a.attachments ?? [];
    if (a.codeProblem) codeProblem.value = { ...a.codeProblem, testCases: a.codeProblem.testCases ?? [] };
  }
});

async function save() {
  saving.value = true;
  try {
    const body = {
      ...form,
      dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null,
      attachmentIds: attachments.value.map((f) => f.id),
    };
    const a = props.aid ? await assignmentsApi.update(props.aid, body) : await assignmentsApi.create(classId.value, body);
    if (form.type === 'CODE') {
      await codeApi.upsertProblem(a.id, codeProblem.value);
    }
    $q.notify({ type: 'positive', message: 'บันทึกแล้ว' });
    await router.replace({ name: 't-class', params: { id: classId.value }, query: { tab: 'assignments' } });
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}
</script>
