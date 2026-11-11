<template>
  <div class="q-mt-md">
    <div class="row items-center justify-between q-mb-md" style="gap: 12px">
      <div class="col-12 col-md-auto">
        <div class="text-subtitle1 text-weight-bold text-dark">นิสิตในชั้นเรียน ({{ rows.length }})</div>
        <div class="text-caption text-grey-7">จัดการรายชื่อนิสิต การอนุมัติเข้าห้อง และนำเข้าข้อมูล</div>
      </div>
      <div class="col-12 col-md-auto row items-center q-gutter-sm">
        <q-input v-model="filter" dense outlined placeholder="ค้นหาชื่อ / รหัสนิสิต" class="bg-white col-12 col-sm-auto" style="min-width: 180px" clearable>
          <template #prepend><q-icon name="search" size="18px" color="grey-6" /></template>
        </q-input>
        <q-btn outline color="primary" icon="upload_file" label="นำเข้า" class="text-weight-bold col col-sm-auto" unelevated @click="importDialog = true" />
        <q-btn color="primary" icon="person_add" label="เพิ่มนิสิต" class="text-weight-bold shadow-1 col col-sm-auto" unelevated @click="addDialog = true" />
      </div>
    </div>

    <q-banner v-if="pending.length" class="bg-amber-1 text-amber-10 q-mb-md rounded-borders shadow-1" dense style="border: 1px solid #fde68a; border-radius: 12px">
      <template #avatar><q-icon name="hourglass_top" color="warning" size="20px" /></template>
      <div class="row items-center justify-between full-width">
        <span class="text-weight-medium">มีคำขอเข้าชั้นเรียนรออนุมัติ {{ pending.length }} คน</span>
      </div>
    </q-banner>

    <q-card class="modern-table-card shadow-1 overflow-hidden">
      <q-table
        flat
        :rows="rows"
        :columns="columns"
        row-key="id"
        :filter="filter"
        :loading="loading"
        :pagination="{ rowsPerPage: 25 }"
        class="custom-table"
      >
        <template #body-cell-name="p">
          <q-td :props="p">
            <div class="row items-center no-wrap">
              <q-avatar size="32px" class="bg-indigo-1 text-primary text-weight-bold q-mr-sm">
                {{ (p.row.user.firstName?.[0] ?? 'ส').toUpperCase() }}
              </q-avatar>
              <div>
                <div class="text-weight-bold text-dark">{{ p.value }}</div>
                <div class="text-caption text-grey-6">{{ p.row.user.email }}</div>
              </div>
            </div>
          </q-td>
        </template>

        <template #body-cell-status="p">
          <q-td :props="p">
            <q-badge
              rounded
              :color="p.value === 'ACTIVE' ? 'green-1' : 'amber-1'"
              :text-color="p.value === 'ACTIVE' ? 'green-9' : 'amber-9'"
              class="q-px-sm q-py-xs text-weight-bold badge-pill"
              :style="{ border: p.value === 'ACTIVE' ? '1px solid #bbf7d0' : '1px solid #fde68a' }"
            >
              <q-icon :name="p.value === 'ACTIVE' ? 'check_circle' : 'hourglass_top'" size="13px" class="q-mr-xs" />
              {{ p.value === 'ACTIVE' ? 'สมาชิก' : 'รออนุมัติ' }}
            </q-badge>
          </q-td>
        </template>

        <template #body-cell-actions="p">
          <q-td :props="p" class="text-right">
            <q-btn
              v-if="p.row.status === 'PENDING'"
              dense
              unelevated
              color="positive"
              size="sm"
              icon="check"
              label="อนุมัติ"
              class="q-mr-xs q-px-sm text-weight-bold"
              @click="approve(p.row)"
            />
            <q-btn flat round dense color="negative" icon="person_remove" @click="remove(p.row)">
              <q-tooltip>ลบออกจากชั้นเรียน</q-tooltip>
            </q-btn>
          </q-td>
        </template>

        <template #no-data>
          <div class="full-width text-center text-grey q-pa-xl">
            <q-icon name="people_outline" size="40px" color="grey-4" />
            <div class="text-subtitle1 text-grey-7 q-mt-sm">ยังไม่มีนิสิตในชั้นเรียน</div>
          </div>
        </template>
      </q-table>
    </q-card>

    <!-- Modal: เพิ่มทีละคน -->
    <q-dialog v-model="addDialog" persistent>
      <q-card style="width: 440px; max-width: 95vw" class="overflow-hidden">
        <div class="bg-gradient-primary text-white q-pa-md row items-center">
          <q-icon name="person_add" size="22px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold">เพิ่มนิสิตเข้าชั้นเรียน</div>
          <q-space />
          <q-btn icon="close" flat round dense class="text-white" v-close-popup />
        </div>

        <q-form @submit="add">
          <q-card-section class="q-pa-lg q-gutter-y-md">
            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">รหัสนิสิต</div>
              <q-input v-model="addForm.studentId" placeholder="เช่น 64010001" outlined dense>
                <template #prepend><q-icon name="badge" size="18px" color="grey-6" /></template>
              </q-input>
            </div>

            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">อีเมลนิสิต (ถ้ามี)</div>
              <q-input v-model="addForm.email" placeholder="student@example.com" outlined dense type="email">
                <template #prepend><q-icon name="email" size="18px" color="grey-6" /></template>
              </q-input>
            </div>

            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ชื่อ</div>
                <q-input v-model="addForm.firstName" placeholder="ชื่อจริง" outlined dense />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">นามสกุล</div>
                <q-input v-model="addForm.lastName" placeholder="นามสกุล" outlined dense />
              </div>
            </div>

            <div class="text-caption text-grey-7 bg-grey-1 q-pa-sm" style="border-radius: 8px">
              <q-icon name="info" size="14px" class="q-mr-xs text-primary" />
              ถ้านิสิตยังไม่มีบัญชี ระบบจะสร้างบัญชีให้โดยอัตโนมัติ (รหัสผ่านเริ่มต้นคือรหัสนิสิต)
            </div>
          </q-card-section>

          <q-separator />

          <q-card-actions align="right" class="q-pa-md bg-grey-1">
            <q-btn flat label="ยกเลิก" color="grey-7" v-close-popup />
            <q-btn
              type="submit"
              color="primary"
              label="เพิ่มนิสิต"
              class="text-weight-bold q-px-md shadow-1"
              unelevated
              :loading="saving"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Modal: นำเข้าไฟล์ -->
    <q-dialog v-model="importDialog" persistent>
      <q-card style="width: 500px; max-width: 95vw" class="overflow-hidden">
        <div class="bg-gradient-primary text-white q-pa-md row items-center">
          <q-icon name="upload_file" size="22px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold">นำเข้านิสิตจากไฟล์ (CSV / Excel)</div>
          <q-space />
          <q-btn icon="close" flat round dense class="text-white" v-close-popup />
        </div>

        <q-card-section class="q-pa-lg">
          <!-- Template Download Box -->
          <div class="template-download-box q-pa-md q-mb-md bg-indigo-1 rounded-borders border-indigo">
            <div class="row items-center justify-between wrap" style="gap: 8px">
              <div>
                <div class="text-subtitle2 text-weight-bold text-primary row items-center">
                  <q-icon name="file_download" size="18px" class="q-mr-xs" />
                  ดาวน์โหลดไฟล์แม่แบบ (Template)
                </div>
                <div class="text-caption text-grey-7 q-mt-xs">
                  ใช้ไฟล์ตัวอย่างนี้เพื่อกรอกข้อมูลให้ถูกต้องตามโครงสร้าง
                </div>
              </div>
              <div class="row items-center q-gutter-xs">
                <q-btn
                  outline
                  dense
                  no-caps
                  color="primary"
                  icon="description"
                  label="Excel (.xlsx)"
                  class="text-weight-bold q-px-sm"
                  :loading="downloadingXlsx"
                  @click="downloadTemplate('xlsx')"
                >
                  <q-tooltip>ดาวน์โหลด Template รูปแบบ Excel (.xlsx)</q-tooltip>
                </q-btn>
                <q-btn
                  outline
                  dense
                  no-caps
                  color="teal-8"
                  icon="text_snippet"
                  label="CSV (.csv)"
                  class="text-weight-bold q-px-sm"
                  :loading="downloadingCsv"
                  @click="downloadTemplate('csv')"
                >
                  <q-tooltip>ดาวน์โหลด Template รูปแบบ CSV (.csv)</q-tooltip>
                </q-btn>
              </div>
            </div>
          </div>

          <div class="text-caption text-grey-8 q-mb-sm">
            รองรับไฟล์ <code>.csv</code> และ <code>.xlsx</code> โดยหัวตารางต้องมีคอลัมน์ <code>studentId</code> หรือ <code>email</code> (และมี <code>firstName</code>, <code>lastName</code> ได้)
          </div>

          <q-file v-model="importFile" outlined dense label="คลิกเพื่อเลือกไฟล์ CSV หรือ Excel" accept=".csv,.xlsx,.xls">
            <template #prepend><q-icon name="attach_file" size="18px" color="grey-6" /></template>
          </q-file>

          <div v-if="importResult" class="q-mt-md">
            <q-banner class="bg-green-1 text-positive rounded-borders q-pa-sm" dense style="border: 1px solid #bbf7d0">
              เพิ่มแล้ว {{ importResult.added }} คน (สร้างบัญชีใหม่ {{ importResult.created }} คน)
            </q-banner>
            <q-list v-if="importResult.skipped.length" dense bordered class="q-mt-sm rounded-borders">
              <q-item-label header class="text-weight-bold text-negative">ข้ามรายการ {{ importResult.skipped.length }} แถว</q-item-label>
              <q-item v-for="s in importResult.skipped" :key="s.row">
                <q-item-section class="text-caption">แถว {{ s.row }}: {{ s.reason }}</q-item-section>
              </q-item>
            </q-list>
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md bg-grey-1">
          <q-btn flat label="ปิด" color="grey-7" v-close-popup />
          <q-btn
            color="primary"
            label="เริ่มนำเข้า"
            class="text-weight-bold q-px-md shadow-1"
            unelevated
            :disable="!importFile"
            :loading="saving"
            @click="doImport"
          />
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
const downloadingXlsx = ref(false);
const downloadingCsv = ref(false);
const addForm = reactive({ studentId: '', email: '', firstName: '', lastName: '' });

async function downloadTemplate(format: 'xlsx' | 'csv') {
  if (format === 'xlsx') downloadingXlsx.value = true;
  else downloadingCsv.value = true;

  try {
    const res = await classesApi.downloadTemplate(format);
    const blob = new Blob([res.data], {
      type:
        format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student_import_template.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    $q.notify({ type: 'positive', message: `ดาวน์โหลด Template (${format.toUpperCase()}) สำเร็จ` });
  } catch {
    // Client-side fallback if backend endpoint had any issue
    if (format === 'csv') {
      const csv =
        '\uFEFFstudentId,firstName,lastName,email\n' +
        '65010001,สมชาย,ใจดี,somchai.j@university.ac.th\n' +
        '65010002,กานต์,ขยัน,karn.k@university.ac.th\n' +
        '65010003,วิภา,รักเรียน,wipha.r@university.ac.th\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'student_import_template.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      $q.notify({ type: 'positive', message: 'ดาวน์โหลด Template (CSV) สำเร็จ' });
    } else {
      $q.notify({ type: 'negative', message: 'ไม่สามารถดาวน์โหลด Template ได้' });
    }
  } finally {
    downloadingXlsx.value = false;
    downloadingCsv.value = false;
  }
}

const pending = computed(() => rows.value.filter((r) => r.status === 'PENDING'));

const columns = [
  { name: 'studentId', label: 'รหัสนิสิต', field: (r: ClassMember) => r.user.studentId ?? '-', align: 'left' as const, sortable: true },
  { name: 'name', label: 'ชื่อ-นามสกุล', field: (r: ClassMember) => `${r.user.firstName} ${r.user.lastName}`, align: 'left' as const, sortable: true },
  { name: 'status', label: 'สถานะ', field: 'status', align: 'center' as const, sortable: true },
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

<style scoped lang="scss">
.modern-table-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.template-download-box {
  border-radius: var(--radius-control, 12px);
}

.border-indigo {
  border: 1px solid #c7d2fe !important;
}

.badge-pill {
  border-radius: var(--radius-badge, 10px);
  padding: 4px 10px;
  font-size: 12px;
}
</style>