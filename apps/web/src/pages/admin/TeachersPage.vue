<template>
  <q-page class="q-pa-md q-pa-lg-lg" style="max-width: 1200px; margin: 0 auto">
    <div class="row items-center justify-between q-mb-lg q-col-gutter-md">
      <div class="col-12 col-sm-auto">
        <div class="text-h5 text-weight-bold text-dark">จัดการบัญชีอาจารย์ผู้สอน</div>
        <div class="text-body2 text-grey-7 q-mt-xs">
          สร้างรหัสผ่าน ตรวจสอบรายชื่อ และระงับการใช้งานบัญชีอาจารย์ในระบบ
        </div>
      </div>
      <div class="col-12 col-sm-auto">
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="person_add"
          label="สร้างบัญชีอาจารย์"
          class="text-weight-bold q-px-md"
          @click="openCreateDialog"
        />
      </div>
    </div>

    <!-- Summary cards -->
    <div class="row q-col-gutter-md q-mb-lg">
      <div class="col-12 col-sm-4">
        <q-card flat bordered class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <q-avatar color="indigo-1" text-color="indigo-8" icon="psychology" size="46px" class="q-mr-md" />
            <div>
              <div class="text-caption text-grey-7">อาจารย์ทั้งหมด</div>
              <div class="text-h5 text-weight-bold">{{ teachers.length }}</div>
            </div>
          </q-card-section>
        </q-card>
      </div>
      <div class="col-12 col-sm-4">
        <q-card flat bordered class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <q-avatar color="positive" text-color="white" icon="check_circle" size="46px" class="q-mr-md" />
            <div>
              <div class="text-caption text-grey-7">ใช้งานปกติ</div>
              <div class="text-h5 text-weight-bold text-positive">{{ activeCount }}</div>
            </div>
          </q-card-section>
        </q-card>
      </div>
      <div class="col-12 col-sm-4">
        <q-card flat bordered class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <q-avatar color="negative" text-color="white" icon="block" size="46px" class="q-mr-md" />
            <div>
              <div class="text-caption text-grey-7">ถูกระงับการใช้งาน</div>
              <div class="text-h5 text-weight-bold text-negative">{{ suspendedCount }}</div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Filter & Table -->
    <q-card flat bordered class="bg-white" style="border-radius: 14px">
      <q-card-section class="row items-center q-col-gutter-md">
        <div class="col-12 col-sm-6">
          <q-input
            v-model="search"
            dense
            outlined
            clearable
            placeholder="ค้นหาชื่อ นามสกุล หรืออีเมลอาจารย์..."
          >
            <template #prepend><q-icon name="search" color="grey-6" /></template>
          </q-input>
        </div>
        <div class="col-12 col-sm-6 row justify-end">
          <q-btn-toggle
            v-model="statusFilter"
            no-caps
            unelevated
            toggle-color="primary"
            color="grey-2"
            text-color="grey-8"
            :options="[
              { label: 'ทั้งหมด', value: 'ALL' },
              { label: 'ใช้งานปกติ', value: 'ACTIVE' },
              { label: 'ระงับแล้ว', value: 'SUSPENDED' },
            ]"
          />
        </div>
      </q-card-section>

      <q-separator />

      <q-table
        flat
        :rows="filteredTeachers"
        :columns="columns"
        row-key="id"
        :loading="loading"
        :pagination="{ rowsPerPage: 15 }"
        no-data-label="ไม่พบรายชื่ออาจารย์"
      >
        <template #body-cell-name="props">
          <q-td :props="props">
            <div class="row items-center no-wrap">
              <q-avatar
                size="34px"
                :color="props.row.isActive ? 'indigo-1' : 'grey-3'"
                :text-color="props.row.isActive ? 'indigo-9' : 'grey-7'"
                class="q-mr-sm text-weight-bold"
              >
                {{ (props.row.firstName?.[0] || '?').toUpperCase() }}
              </q-avatar>
              <div>
                <div class="text-weight-medium text-dark">
                  {{ props.row.firstName }} {{ props.row.lastName }}
                </div>
                <div class="text-caption text-grey-7">{{ props.row.email }}</div>
              </div>
            </div>
          </q-td>
        </template>

        <template #body-cell-classes="props">
          <q-td :props="props" class="text-center">
            <q-badge color="grey-2" text-color="grey-9" class="q-px-sm q-py-xs">
              {{ props.row._count?.ownedClasses ?? 0 }} รายวิชา
            </q-badge>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props" class="text-center">
            <q-badge
              :color="props.row.isActive ? 'positive' : 'negative'"
              class="q-px-sm q-py-xs"
              rounded
            >
              {{ props.row.isActive ? 'ใช้งานปกติ' : 'ระงับการใช้งาน' }}
            </q-badge>
          </q-td>
        </template>

        <template #body-cell-createdAt="props">
          <q-td :props="props">
            <span class="text-caption text-grey-7">{{ formatDate(props.row.createdAt) }}</span>
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-xs">
            <q-btn
              flat
              dense
              no-caps
              size="sm"
              color="primary"
              icon="key"
              label="ตั้งรหัสใหม่"
              @click="openResetDialog(props.row)"
            />
            <q-btn
              flat
              dense
              no-caps
              size="sm"
              :color="props.row.isActive ? 'negative' : 'positive'"
              :icon="props.row.isActive ? 'block' : 'check_circle'"
              :label="props.row.isActive ? 'ระงับการใช้งาน' : 'เปิดใช้งาน'"
              @click="confirmToggleStatus(props.row)"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Create Teacher Dialog -->
    <q-dialog v-model="createDialog" persistent>
      <q-card style="width: 440px; max-width: 94vw; border-radius: 14px">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 text-weight-bold">สร้างบัญชีอาจารย์ผู้สอน</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-form @submit="submitCreate">
          <q-card-section class="q-gutter-y-md">
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <q-input v-model="createForm.firstName" label="ชื่อ" outlined dense :rules="[req]" />
              </div>
              <div class="col-6">
                <q-input v-model="createForm.lastName" label="นามสกุล" outlined dense :rules="[req]" />
              </div>
            </div>

            <q-input
              v-model="createForm.email"
              label="อีเมล"
              type="email"
              placeholder="teacher@university.ac.th"
              outlined
              dense
              :rules="[req]"
            />

            <q-input
              v-model="createForm.password"
              label="รหัสผ่าน"
              :type="showCreatePwd ? 'text' : 'password'"
              outlined
              dense
              :rules="[req, (v) => v.length >= 6 || 'อย่างน้อย 6 ตัวอักษร']"
            >
              <template #append>
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  :icon="showCreatePwd ? 'visibility_off' : 'visibility'"
                  @click="showCreatePwd = !showCreatePwd"
                />
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="primary"
                  label="สุ่ม"
                  @click="generatePassword('create')"
                />
              </template>
            </q-input>
          </q-card-section>

          <q-card-actions align="right" class="q-pa-md q-pt-none">
            <q-btn flat no-caps label="ยกเลิก" color="grey-7" v-close-popup />
            <q-btn
              type="submit"
              unelevated
              no-caps
              color="primary"
              label="สร้างบัญชีอาจารย์"
              :loading="submitting"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Reset Password Dialog -->
    <q-dialog v-model="resetDialog" persistent>
      <q-card style="width: 420px; max-width: 94vw; border-radius: 14px">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 text-weight-bold">ตั้งรหัสผ่านให้อาจารย์</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-form @submit="submitResetPassword">
          <q-card-section class="q-gutter-y-md">
            <div class="text-body2 text-grey-8">
              บัญชี: <span class="text-weight-bold">{{ selectedTeacher?.firstName }} {{ selectedTeacher?.lastName }}</span>
              ({{ selectedTeacher?.email }})
            </div>
            <q-input
              v-model="resetPassword"
              label="รหัสผ่านใหม่"
              :type="showResetPwd ? 'text' : 'password'"
              outlined
              dense
              :rules="[req, (v) => v.length >= 6 || 'อย่างน้อย 6 ตัวอักษร']"
            >
              <template #append>
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  :icon="showResetPwd ? 'visibility_off' : 'visibility'"
                  @click="showResetPwd = !showResetPwd"
                />
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="primary"
                  label="สุ่ม"
                  @click="generatePassword('reset')"
                />
              </template>
            </q-input>
          </q-card-section>

          <q-card-actions align="right" class="q-pa-md q-pt-none">
            <q-btn flat no-caps label="ยกเลิก" color="grey-7" v-close-popup />
            <q-btn
              type="submit"
              unelevated
              no-caps
              color="primary"
              label="บันทึกรหัสผ่าน"
              :loading="submitting"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { Dialog, Notify, type QTableColumn } from 'quasar';
import { adminApi } from 'src/api';
import type { TeacherAccount } from 'src/types';

const teachers = ref<TeacherAccount[]>([]);
const loading = ref(false);
const submitting = ref(false);
const search = ref('');
const statusFilter = ref<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');

const createDialog = ref(false);
const showCreatePwd = ref(true);
const createForm = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
});

const resetDialog = ref(false);
const showResetPwd = ref(true);
const resetPassword = ref('');
const selectedTeacher = ref<TeacherAccount | null>(null);

const req = (v: string) => !!v?.trim() || 'จำเป็นต้องกรอก';

const columns: QTableColumn[] = [
  { name: 'name', label: 'อาจารย์ผู้สอน', field: 'firstName', align: 'left', sortable: true },
  { name: 'classes', label: 'รายวิชาที่สอน', field: (r) => r._count?.ownedClasses ?? 0, align: 'center', sortable: true },
  { name: 'status', label: 'สถานะ', field: 'isActive', align: 'center', sortable: true },
  { name: 'createdAt', label: 'วันที่สร้าง', field: 'createdAt', align: 'left', sortable: true },
  { name: 'actions', label: 'จัดการ', field: 'id', align: 'right' },
];

const activeCount = computed(() => teachers.value.filter((t) => t.isActive).length);
const suspendedCount = computed(() => teachers.value.filter((t) => !t.isActive).length);

const filteredTeachers = computed(() => {
  const q = (search.value || '').trim().toLowerCase();
  return teachers.value.filter((t) => {
    if (statusFilter.value === 'ACTIVE' && !t.isActive) return false;
    if (statusFilter.value === 'SUSPENDED' && t.isActive) return false;
    if (!q) return true;
    return `${t.firstName} ${t.lastName} ${t.email}`.toLowerCase().includes(q);
  });
});

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function generatePassword(target: 'create' | 'reset') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let pwd = '';
  for (let i = 0; i < 8; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  if (target === 'create') createForm.password = pwd;
  else resetPassword.value = pwd;
}

async function load() {
  loading.value = true;
  try {
    teachers.value = await adminApi.listTeachers();
  } finally {
    loading.value = false;
  }
}

function openCreateDialog() {
  createForm.firstName = '';
  createForm.lastName = '';
  createForm.email = '';
  generatePassword('create');
  showCreatePwd.value = true;
  createDialog.value = true;
}

async function submitCreate() {
  submitting.value = true;
  try {
    const created = await adminApi.createTeacher({ ...createForm });
    teachers.value.unshift(created);
    createDialog.value = false;
    Notify.create({
      type: 'positive',
      message: `สร้างบัญชีอาจารย์ ${created.firstName} ${created.lastName} สำเร็จ`,
    });
  } finally {
    submitting.value = false;
  }
}

function openResetDialog(teacher: TeacherAccount) {
  selectedTeacher.value = teacher;
  generatePassword('reset');
  showResetPwd.value = true;
  resetDialog.value = true;
}

async function submitResetPassword() {
  if (!selectedTeacher.value) return;
  submitting.value = true;
  try {
    await adminApi.resetTeacherPassword(selectedTeacher.value.id, resetPassword.value);
    resetDialog.value = false;
    Notify.create({
      type: 'positive',
      message: `ตั้งรหัสผ่านใหม่ให้ ${selectedTeacher.value.firstName} สำเร็จ`,
    });
  } finally {
    submitting.value = false;
  }
}

function confirmToggleStatus(teacher: TeacherAccount) {
  const nextActive = !teacher.isActive;
  Dialog.create({
    title: nextActive ? 'ยืนยันเปิดใช้งานบัญชี' : 'ยืนยันระงับการใช้งาน',
    message: nextActive
      ? `ต้องการเปิดใช้งานบัญชีของ ${teacher.firstName} ${teacher.lastName} (${teacher.email}) อีกครั้งหรือไม่?`
      : `ต้องการระงับการใช้งานบัญชีของ ${teacher.firstName} ${teacher.lastName} (${teacher.email}) หรือไม่? อาจารย์จะไม่สามารถเข้าสู่ระบบได้จนกว่าจะเปิดใช้งานใหม่`,
    cancel: { label: 'ยกเลิก', flat: true, color: 'grey-7' },
    ok: {
      label: nextActive ? 'เปิดใช้งาน' : 'ระงับการใช้งาน',
      color: nextActive ? 'positive' : 'negative',
      unelevated: true,
    },
    persistent: true,
  }).onOk(() => {
    void (async () => {
      const updated = await adminApi.setTeacherStatus(teacher.id, nextActive);
      const idx = teachers.value.findIndex((t) => t.id === teacher.id);
      if (idx !== -1) teachers.value[idx] = updated;
      Notify.create({
        type: nextActive ? 'positive' : 'warning',
        message: nextActive
          ? `เปิดใช้งานบัญชี ${updated.firstName} แล้ว`
          : `ระงับการใช้งานบัญชี ${updated.firstName} แล้ว`,
      });
    })();
  });
}

onMounted(() => {
  void load();
});
</script>

<style scoped>
.stat-card {
  border-radius: 14px;
}
</style>

