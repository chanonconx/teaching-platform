<template>
  <div class="q-mt-md">
    <div class="row items-center q-mb-sm q-gutter-sm">
      <q-input v-model="filter" dense outlined placeholder="ค้นหาชื่อ / รหัสนิสิต" style="min-width: 220px" clearable>
        <template #prepend><q-icon name="search" /></template>
      </q-input>
      <q-space />
      <q-btn outline color="primary" icon="upload_file" label="นำเข้า CSV/Excel" @click="importDialog = true" />
      <q-btn color="primary" icon="person_add" label="เพิ่มนิสิต" unelevated @click="addDialog = true" />
    </div>

    <q-banner v-if="pending.length" class="bg-orange-1 q-mb-sm" dense>
      <template #avatar><q-icon name="hourglass_top" color="orange" /></template>
      มีคำขอเข้าชั้นเรียนรออนุมัติ {{ pending.length }} คน
    </q-banner>

    <q-table flat bordered :rows="rows" :columns="columns" row-key="id" :filter="filter" :loading="loading" :pagination="{ rowsPerPage: 25 }">
      <template #body-cell-name="p">
        <q-td :props="p">
          <div class="row items-center no-wrap">
            <q-avatar size="30px" class="bg-indigo-1 text-primary text-weight-bold q-mr-sm">
              {{ (p.row.user.firstName?.[0] ?? 'ส').toUpperCase() }}
            </q-avatar>
            <span class="text-weight-medium text-dark">{{ p.value }}</span>
          </div>
        </q-td>
      </template>
      <template #body-cell-status="p">
        <q-td :props="p">
          <q-badge
            rounded
            :color="p.value === 'ACTIVE' ? 'green-1' : 'amber-1'"
            :text-color="p.value === 'ACTIVE' ? 'green-9' : 'amber-9'"
            class="q-px-sm q-py-xs text-weight-medium"
            :style="{ border: p.value === 'ACTIVE' ? '1px solid #bbf7d0' : '1px solid #fde68a' }"
          >
            <q-icon :name="p.value === 'ACTIVE' ? 'check_circle' : 'hourglass_top'" size="13px" class="q-mr-xs" />
            {{ p.value === 'ACTIVE' ? 'สมาชิก' : 'รออนุมัติ' }}
          </q-badge>
        </q-td>
      </template>
      <template #body-cell-actions="p">
        <q-td :props="p" class="text-right">
          <q-btn v-if="p.row.status === 'PENDING'" dense unelevated color="positive" size="sm" icon="check" label="อนุมัติ" class="q-mr-xs" @click="approve(p.row)" />
          <q-btn dense flat color="negative" icon="person_remove" @click="remove(p.row)"><q-tooltip>ลบออกจากชั้นเรียน</q-tooltip></q-btn>
        </q-td>
      </template>
      <template #no-data><div class="full-width text-center text-grey q-pa-md">ยังไม่มีนิสิตในชั้นเรียน</div></template>
    </q-table>

    <!-- เพิ่มทีละคน -->
    <q-dialog v-model="addDialog">
      <q-card style="width: 420px; max-width: 95vw">
        <q-form @submit="add">
          <q-card-section class="text-h6">เพิ่มนิสิต</q-card-section>
          <q-card-section class="q-gutter-sm">
            <q-input v-model="addForm.studentId" label="รหัสนิสิต" outlined dense />
            <q-input v-model="addForm.email" label="อีเมล (ถ้ามี)" outlined dense type="email" />
            <div class="row q-col-gutter-sm">
              <q-input class="col-6" v-model="addForm.firstName" label="ชื่อ" outlined dense />
              <q-input class="col-6" v-model="addForm.lastName" label="นามสกุล" outlined dense />
            </div>
            <div class="text-caption text-grey">ถ้านิสิตยังไม่มีบัญชี ระบบจะสร้างให้ โดยรหัสผ่านเริ่มต้นคือรหัสนิสิต</div>
          </q-card-section>
          <q-card-actions align="right">
            <q-btn flat label="ยกเลิก" v-close-popup />
            <q-btn type="submit" color="primary" label="เพิ่ม" unelevated :loading="saving" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- นำเข้า -->
    <q-dialog v-model="importDialog">
      <q-card style="width: 480px; max-width: 95vw">
        <q-card-section class="text-h6">นำเข้านิสิตจากไฟล์</q-card-section>
        <q-card-section>
          <div class="text-caption q-mb-sm">
            รองรับ .csv / .xlsx หัวตารางต้องมี <code>studentId</code> หรือ <code>email</code> และมี <code>firstName</code>, <code>lastName</code> ได้
          </div>
          <q-file v-model="importFile" outlined dense label="เลือกไฟล์" accept=".csv,.xlsx,.xls" />
          <div v-if="importResult" class="q-mt-md">
            <q-banner class="bg-green-1" dense>เพิ่มแล้ว {{ importResult.added }} คน (สร้างบัญชีใหม่ {{ importResult.created }} คน)</q-banner>
            <q-list v-if="importResult.skipped.length" dense bordered class="q-mt-sm">
              <q-item-label header>ข้ามแถว {{ importResult.skipped.length }} แถว</q-item-label>
              <q-item v-for="s in importResult.skipped" :key="s.row"><q-item-section>แถว {{ s.row }}: {{ s.reason }}</q-item-section></q-item>
            </q-list>
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="ปิด" v-close-popup />
          <q-btn color="primary" label="นำเข้า" unelevated :disable="!importFile" :loading="saving" @click="doImport" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useQuasar } from 'quasar';
import { classesApi } from 'src/api';
import type { ClassMember } from 'src/types';

const props = defineProps<{ classId: string; requireApproval: boolean }>();
const $q = useQuasar();

const rows = ref<ClassMember[]>([]);
const loading = ref(false);
const filter = ref('');
const addDialog = ref(false);
const importDialog = ref(false);
const saving = ref(false);
const importFile = ref<File | null>(null);
const importResult = ref<{ created: number; added: number; skipped: { row: number; reason: string }[] } | null>(null);
const addForm = reactive({ studentId: '', email: '', firstName: '', lastName: '' });

const pending = computed(() => rows.value.filter((r) => r.status === 'PENDING'));

const columns = [
  { name: 'studentId', label: 'รหัสนิสิต', field: (r: ClassMember) => r.user.studentId ?? '-', align: 'left' as const, sortable: true },
  { name: 'name', label: 'ชื่อ-นามสกุล', field: (r: ClassMember) => `${r.user.firstName} ${r.user.lastName}`, align: 'left' as const, sortable: true },
  { name: 'email', label: 'อีเมล', field: (r: ClassMember) => r.user.email, align: 'left' as const },
  { name: 'status', label: 'สถานะ', field: 'status', align: 'left' as const, sortable: true },
  { name: 'actions', label: '', field: 'id', align: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    rows.value = await classesApi.members(props.classId);
  } finally {
    loading.value = false;
  }
}

async function add() {
  if (!addForm.studentId && !addForm.email) {
    $q.notify({ type: 'warning', message: 'กรอกรหัสนิสิตหรืออีเมลอย่างน้อยหนึ่งอย่าง' });
    return;
  }
  saving.value = true;
  try {
    const r = await classesApi.addMember(props.classId, {
      studentId: addForm.studentId || undefined,
      email: addForm.email || undefined,
      firstName: addForm.firstName || undefined,
      lastName: addForm.lastName || undefined,
    });
    $q.notify({ type: 'positive', message: r.created ? 'สร้างบัญชีและเพิ่มนิสิตแล้ว' : 'เพิ่มนิสิตแล้ว' });
    addDialog.value = false;
    Object.assign(addForm, { studentId: '', email: '', firstName: '', lastName: '' });
    await load();
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}

async function doImport() {
  if (!importFile.value) return;
  saving.value = true;
  try {
    importResult.value = await classesApi.importMembers(props.classId, importFile.value);
    await load();
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}

async function approve(m: ClassMember) {
  await classesApi.approveMember(props.classId, m.user.id);
  $q.notify({ type: 'positive', message: `อนุมัติ ${m.user.firstName} แล้ว` });
  await load();
}

function remove(m: ClassMember) {
  $q.dialog({ title: 'ลบนิสิต', message: `ลบ ${m.user.firstName} ${m.user.lastName} ออกจากชั้นเรียน?`, cancel: true, persistent: true }).onOk(async () => {
    await classesApi.removeMember(props.classId, m.user.id);
    await load();
  });
}

onMounted(load);
</script>
