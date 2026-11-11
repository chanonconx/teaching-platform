<template>
  <q-dialog :model-value="modelValue" persistent @update:model-value="$emit('update:modelValue', $event)">
    <q-card style="min-width: 440px; max-width: 500px; border-radius: 20px" class="overflow-hidden">
      <!-- Dialog Header -->
      <div class="bg-gradient-primary text-white q-pa-md row items-center">
        <q-icon :name="edit ? 'edit_note' : 'add_circle'" size="24px" class="q-mr-sm" />
        <div class="text-subtitle1 text-weight-bold">{{ edit ? 'แก้ไขข้อมูลชั้นเรียน' : 'สร้างชั้นเรียนใหม่' }}</div>
        <q-space />
        <q-btn icon="close" flat round dense class="text-white" v-close-popup />
      </div>

      <q-form @submit.prevent="save">
        <q-card-section class="q-gutter-y-md q-pt-lg">
          <q-input
            v-model="form.name"
            label="ชื่อวิชา *"
            outlined
            dense
            :rules="[(v) => !!v || 'กรุณากรอกชื่อวิชา']"
          />
          <q-input
            v-model="form.courseCode"
            label="รหัสวิชา *"
            outlined
            dense
            :rules="[(v) => !!v || 'กรุณากรอกรหัสวิชา']"
          />
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-input
                v-model="form.semester"
                label="ภาคเรียน *"
                outlined
                dense
                placeholder="1"
                :rules="[(v) => !!v || 'กรุณากรอกภาคเรียน']"
              />
            </div>
            <div class="col-6">
              <q-input
                v-model="form.academicYear"
                label="ปีการศึกษา *"
                outlined
                dense
                placeholder="2568"
                :rules="[(v) => !!v || 'กรุณากรอกปีการศึกษา']"
              />
            </div>
          </div>

          <q-toggle
            v-model="form.requireApproval"
            label="ต้องให้อาจารย์อนุมัติก่อนเข้าชั้นเรียน"
            color="primary"
          />
        </q-card-section>

        <q-card-actions align="between" class="q-pa-md">
          <div>
            <q-btn
              v-if="edit"
              flat
              color="negative"
              label="ลบชั้นเรียน"
              :loading="deleting"
              @click="confirmDelete"
            />
          </div>
          <div class="row q-gutter-x-sm">
            <q-btn flat label="ยกเลิก" v-close-popup />
            <q-btn color="primary" type="submit" label="บันทึก" unelevated :loading="saving" />
          </div>
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';

const props = defineProps<{
  modelValue: boolean;
  edit?: ClassItem | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void;
  (e: 'saved', item: ClassItem): void;
  (e: 'deleted'): void;
}>();

const $q = useQuasar();
const saving = ref(false);
const deleting = ref(false);

const form = ref({
  name: '',
  courseCode: '',
  semester: '1',
  academicYear: '2568',
  requireApproval: false,
});

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      if (props.edit) {
        form.value = {
          name: props.edit.name || '',
          courseCode: props.edit.courseCode || '',
          semester: props.edit.semester || '1',
          academicYear: props.edit.academicYear || '2568',
          requireApproval: !!props.edit.requireApproval,
        };
      } else {
        form.value = {
          name: '',
          courseCode: '',
          semester: '1',
          academicYear: '2568',
          requireApproval: false,
        };
      }
    }
  },
  { immediate: true },
);

async function save() {
  saving.value = true;
  try {
    let result: ClassItem;
    if (props.edit) {
      result = await classesApi.update(props.edit.id, form.value);
      $q.notify({ type: 'positive', message: 'แก้ไขชั้นเรียนเรียบร้อย' });
    } else {
      result = await classesApi.create(form.value);
      $q.notify({ type: 'positive', message: 'สร้างชั้นเรียนเรียบร้อย' });
    }
    emit('saved', result);
    emit('update:modelValue', false);
  } catch (e: any) {
    $q.notify({
      type: 'negative',
      message: e.response?.data?.message || 'เกิดข้อผิดพลาดในการบันทึก',
    });
  } finally {
    saving.value = false;
  }
}

function confirmDelete() {
  if (!props.edit) return;
  $q.dialog({
    title: 'ยืนยันการลบชั้นเรียน',
    message: `คุณต้องการลบชั้นเรียน "${props.edit.name}" ใช่หรือไม่? ข้อมูลงาน การส่งงาน และสมาชิกจะถูกลบทั้งหมด`,
    cancel: { label: 'ยกเลิก', flat: true },
    ok: { label: 'ลบ', color: 'negative', unelevated: true },
    persistent: true,
  }).onOk(async () => {
    if (!props.edit) return;
    deleting.value = true;
    try {
      await classesApi.remove(props.edit.id);
      $q.notify({ type: 'positive', message: 'ลบชั้นเรียนเรียบร้อย' });
      emit('deleted');
      emit('update:modelValue', false);
    } catch (e: any) {
      $q.notify({
        type: 'negative',
        message: e.response?.data?.message || 'เกิดข้อผิดพลาดในการลบ',
      });
    } finally {
      deleting.value = false;
    }
  });
}
</script>

