<template>
  <q-page class="page-container">
    <div style="max-width: 1100px; width: 100%; margin: 0 auto">
      <!-- Breadcrumbs -->
      <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
        <template #separator>
          <q-icon size="14px" name="chevron_right" color="grey-5" />
        </template>
        <q-breadcrumbs-el label="ชั้นเรียน" icon="school" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el v-if="classId" label="งานในชั้นเรียน" icon="assignment" :to="{ name: 't-class', params: { id: classId }, query: { tab: 'assignments' } }" />
        <q-breadcrumbs-el :label="isEdit ? 'แก้ไขงาน' : 'สร้างงานใหม่'" class="text-weight-bold text-dark" />
      </q-breadcrumbs>

      <q-form @submit="save">
        <q-card class="form-card shadow-1 q-mb-lg overflow-hidden">
          <!-- Card Header Banner -->
          <div class="bg-gradient-primary text-white q-pa-lg">
            <div class="row items-center">
              <div class="header-icon-wrap bg-white text-primary flex flex-center q-mr-md shadow-1">
                <q-icon :name="form.type === 'CODE' ? 'code' : 'assignment'" size="26px" />
              </div>
              <div>
                <div class="text-h6 text-weight-bold">{{ isEdit ? 'แก้ไขรายละเอียดงาน' : 'สร้างงานและแบบฝึกหัดใหม่' }}</div>
                <div class="text-caption text-indigo-1">กำหนดเนื้อหา คะแนน วันเวลาส่ง และรูปแบบการส่งงาน</div>
              </div>
            </div>
          </div>

          <q-card-section class="q-pa-lg q-gutter-y-lg">
            <!-- Assignment Type Selector -->
            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">รูปแบบงาน</div>
              <div class="type-toggle-wrap">
                <q-btn-toggle
                  v-model="form.type"
                  spread
                  unelevated
                  no-caps
                  toggle-color="primary"
                  color="transparent"
                  text-color="grey-8"
                  :disable="isEdit"
                  class="type-toggle"
                  :stack="$q.screen.lt.sm"
                  :options="[
                    { label: 'งานทั่วไป (แนบไฟล์ / ข้อความ)', value: 'FILE', icon: 'description' },
                    { label: 'เขียนโปรแกรม (Judge0)', value: 'CODE', icon: 'code' },
                  ]"
                />
              </div>
            </div>

            <!-- General Info -->
            <div class="q-gutter-y-md">
              <div>
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ชื่องาน *</div>
                <q-input
                  v-model="form.title"
                  placeholder="เช่น การบ้านบทที่ 1: แนะนำตัวและการคำนวณพื้นฐาน"
                  outlined
                  dense
                  :rules="[(v) => !!v || 'กรุณากรอกชื่องาน']"
                >
                  <template #prepend><q-icon name="edit" size="20px" color="grey-6" /></template>
                </q-input>
              </div>

              <div>
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">คำชี้แจง / รายละเอียดงาน</div>
                <q-input
                  v-model="form.description"
                  placeholder="อธิบายรายละเอียด คำแนะนำ หรือเงื่อนไขในการทำงาน (รองรับหลายบรรทัด)"
                  type="textarea"
                  outlined
                  dense
                  rows="4"
                  autogrow
                />
              </div>
            </div>

            <!-- Score and Due Date Row -->
            <div class="row q-col-gutter-md">
              <div class="col-12 col-sm-6">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">คะแนนเต็ม *</div>
                <q-input
                  v-model.number="form.maxScore"
                  type="number"
                  outlined
                  dense
                  placeholder="10"
                  :rules="[(v) => v >= 0 || 'คะแนนต้องไม่ติดลบ']"
                >
                  <template #prepend><q-icon name="military_tech" size="20px" color="grey-6" /></template>
                </q-input>
              </div>

              <div class="col-12 col-sm-6">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">กำหนดส่ง (Due Date)</div>
                <q-input
                  v-model="form.dueAt"
                  outlined
                  dense
                  type="datetime-local"
                  stack-label
                  clearable
                >
                  <template #prepend><q-icon name="event" size="20px" color="grey-6" /></template>
                </q-input>
              </div>
            </div>

            <!-- Late Policy & Publish Settings Box -->
            <div class="settings-box q-pa-md">
              <div class="text-subtitle2 text-weight-bold text-dark q-mb-sm row items-center">
                <q-icon name="tune" size="18px" color="primary" class="q-mr-xs" /> การตั้งค่าการส่งงาน
              </div>

              <div class="row q-col-gutter-md items-center">
                <div class="col-12 col-sm-6">
                  <q-toggle
                    v-model="form.allowLate"
                    color="primary"
                    label="อนุญาตให้นิสิตส่งงานช้ากว่ากำหนดได้"
                  />
                  <div class="text-caption text-grey-7 q-ml-lg">
                    หากเปิด นิสิตจะยังส่งงานหลังครบกำหนดได้ แต่ระบบจะคิดคะแนนหักตามเงื่อนไข
                  </div>
                </div>

                <div class="col-12 col-sm-6">
                  <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">หักคะแนนส่งช้า (%)</div>
                  <q-input
                    v-model.number="form.latePenaltyPct"
                    type="number"
                    outlined
                    dense
                    :disable="!form.allowLate"
                    placeholder="0"
                    suffix="%"
                    :rules="[(v) => (v >= 0 && v <= 100) || 'ระบุระหว่าง 0 ถึง 100']"
                  />
                </div>
              </div>

              <q-separator class="q-my-md" />

              <div class="row items-center justify-between">
                <div>
                  <div class="text-body2 text-weight-medium text-dark">เผยแพร่ให้นิสิตเห็นทันที</div>
                  <div class="text-caption text-grey-7">หากปิดไว้ งานนี้จะถูกบันทึกเป็น "ฉบับร่าง" นิสิตจะยังมองไม่เห็น</div>
                </div>
                <q-toggle v-model="form.published" color="primary" />
              </div>
            </div>

            <!-- Attachments -->
            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs row items-center">
                <q-icon name="attach_file" size="18px" color="primary" class="q-mr-xs" />
                ไฟล์แนบประกอบการสอน / โจทย์จากอาจารย์
              </div>
              <FileUploader v-model="attachments" label="เลือกไฟล์ประกอบการสอนเพื่อแนบ" />
            </div>
          </q-card-section>

          <!-- Code Problem Builder if CODE type -->
          <template v-if="form.type === 'CODE'">
            <q-separator />
            <q-card-section class="q-pa-lg bg-grey-1">
              <div class="row items-center q-mb-md">
                <q-icon name="terminal" size="24px" color="accent" class="q-mr-sm" />
                <div class="text-h6 text-weight-bold text-dark">การตั้งค่าโจทย์เขียนโปรแกรม (Judge0)</div>
              </div>
              <CodeProblemEditor v-model="codeProblem" />
            </q-card-section>
          </template>

          <q-separator />

          <!-- Card Actions (Responsive on mobile) -->
          <q-card-actions class="q-pa-md bg-grey-1 row items-center justify-between" style="gap: 12px">
            <div class="col-12 col-sm-auto">
              <q-btn flat no-caps color="grey-8" label="ย้อนกลับ" icon="arrow_back" @click="$router.back()" class="full-width-xs" />
            </div>
            <div class="col-12 col-sm-auto row items-center justify-end q-gutter-x-sm">
              <q-btn flat label="ยกเลิก" color="grey-7" @click="$router.back()" />
              <q-btn
                type="submit"
                unelevated
                class="bg-gradient-primary text-white text-weight-bold q-px-lg shadow-1"
                :label="isEdit ? 'บันทึกการแก้ไข' : 'สร้างงาน'"
                icon="check"
                :loading="saving"
              />
            </div>
          </q-card-actions>
        </q-card>
      </q-form>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { assignmentsApi } from 'src/api';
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
    const payload = {
      ...form,
      dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null,
      attachmentIds: attachments.value.map((f) => f.id),
      codeProblem: form.type === 'CODE' ? (codeProblem.value as any) : null,
    };
    if (isEdit.value) {
      await assignmentsApi.update(props.aid!, payload);
      $q.notify({ type: 'positive', message: 'บันทึกการแก้ไขงานสำเร็จ' });
    } else {
      await assignmentsApi.create(classId.value, payload);
      $q.notify({ type: 'positive', message: 'สร้างงานใหม่สำเร็จ' });
    }
    await router.replace({ name: 't-class', params: { id: classId.value }, query: { tab: 'assignments' } });
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped lang="scss">
.form-card {
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.header-icon-wrap {
  width: 48px;
  height: 48px;
  border-radius: 14px;
}

.type-toggle-wrap {
  background: #f1f5f9;
  border-radius: 12px;
  padding: 4px;
  border: 1px solid #e2e8f0;
}

.type-toggle {
  border-radius: 10px;
}

.settings-box {
  background: #f8fafc;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
}
</style>
