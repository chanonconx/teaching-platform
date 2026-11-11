<template>
  <q-page class="page-container">
    <!-- Top Banner / Header -->
    <div class="row items-center justify-between q-mb-lg" style="gap: 12px">
      <div class="col-12 col-sm-auto">
        <div class="text-h5 text-weight-bold text-dark row items-center">
          <q-icon name="school" color="primary" class="q-mr-sm" size="30px" />
          ชั้นเรียนที่สอน
        </div>
        <div class="text-body2 text-grey-7 q-mt-xs">
          จัดการเนื้อหา สื่อการสอน มอบหมายงาน และตรวจข้อสอบในชั้นเรียนของคุณ
        </div>
      </div>
      <div class="col-12 col-sm-auto">
        <q-btn
          unelevated
          class="bg-gradient-primary text-white text-weight-bold shadow-2 q-px-md q-py-sm full-width-xs"
          icon="add"
          label="สร้างชั้นเรียนใหม่"
          @click="openCreate"
        />
      </div>
    </div>

    <q-inner-loading :showing="loading" />

    <!-- Empty State -->
    <div v-if="!loading && classes.length === 0" class="empty-state text-center q-pa-xl">
      <div class="empty-icon-wrap bg-indigo-1 text-primary q-mx-auto flex flex-center shadow-1">
        <q-icon name="auto_stories" size="48px" />
      </div>
      <div class="text-h6 text-weight-bold text-dark q-mt-md">ยังไม่มีชั้นเรียนที่เปิดสอน</div>
      <div class="text-body2 text-grey-7 q-mt-xs" style="max-width: 400px; margin: 0 auto">
        เริ่มต้นสร้างชั้นเรียนแรก เพื่อเปิดรับนิสิต อัปโหลดสื่อวิดีโอ และจัดทำแบบทดสอบ
      </div>
      <q-btn
        unelevated
        color="primary"
        icon="add"
        label="สร้างชั้นเรียนตอนนี้"
        class="q-mt-lg"
        @click="openCreate"
      />
    </div>

    <!-- Classes Grid -->
    <div v-else class="row q-col-gutter-lg">
      <div v-for="(c, index) in classes" :key="c.id" class="col-12 col-sm-6 col-md-4 col-xl-3">
        <q-card
          class="class-card card-hover cursor-pointer full-height flex column justify-between"
          @click="$router.push({ name: 't-class', params: { id: c.id } })"
        >
          <div>
            <!-- Gradient Card Header Banner -->
            <div :class="['card-banner', getGradient(index)]" class="q-pa-md text-white relative-position">
              <div class="row items-center justify-between">
                <span class="course-code-badge">{{ c.courseCode }}</span>
                <span class="term-badge">ภาค {{ c.semester }}/{{ c.academicYear }}</span>
              </div>
              <div class="text-h6 text-weight-bold q-mt-sm ellipsis-2-lines text-white">
                {{ c.name }}
              </div>
            </div>

            <!-- Card Body -->
            <q-card-section class="q-pt-md">
              <div class="row items-center text-grey-7 text-caption q-mb-sm">
                <q-icon name="group" size="18px" class="q-mr-xs text-primary" />
                <span class="text-weight-medium text-dark">{{ c._count?.members ?? 0 }}</span>&nbsp;นิสิตในห้อง
                <q-space />
                <span v-if="c.requireApproval" class="text-warning text-caption row items-center">
                  <q-icon name="verified_user" size="14px" class="q-mr-xs" />
                  รออนุมัติเข้าห้อง
                </span>
                <span v-else class="text-positive text-caption row items-center">
                  <q-icon name="check_circle" size="14px" class="q-mr-xs" />
                  เข้าห้องอัตโนมัติ
                </span>
              </div>
            </q-card-section>
          </div>

          <!-- Card Footer with Join Code -->
          <div>
            <q-separator color="grey-2" />
            <q-card-section class="q-py-sm row items-center justify-between bg-grey-1" style="border-radius: 0 0 16px 16px">
              <div class="row items-center">
                <span class="text-caption text-grey-6 q-mr-xs">รหัสเข้าห้อง:</span>
                <q-chip
                  dense
                  class="join-code-chip text-mono text-weight-bold"
                  color="indigo-1"
                  text-color="primary"
                  clickable
                  @click.stop="copyCode(c.joinCode)"
                >
                  {{ c.joinCode }}
                  <q-icon name="content_copy" size="13px" class="q-ml-xs" />
                  <q-tooltip>คลิกเพื่อคัดลอกรหัสเข้าห้อง</q-tooltip>
                </q-chip>
              </div>

              <div class="row items-center text-primary text-weight-medium text-caption">
                เข้าห้อง <q-icon name="arrow_forward" size="16px" class="q-ml-xs" />
              </div>
            </q-card-section>
          </div>
        </q-card>
      </div>
    </div>

    <ClassFormDialog v-model="dialog" @saved="load" />
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';
import ClassFormDialog from 'components/ClassFormDialog.vue';

const $q = useQuasar();
const classes = ref<ClassItem[]>([]);
const loading = ref(true);
const dialog = ref(false);

const gradients = [
  'banner-indigo',
  'banner-sky',
  'banner-teal',
  'banner-violet',
  'banner-rose',
];

function getGradient(index: number) {
  return gradients[index % gradients.length];
}

async function load() {
  loading.value = true;
  try {
    classes.value = await classesApi.list();
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  dialog.value = true;
}

function copyCode(code?: string) {
  if (!code) return;
  void navigator.clipboard.writeText(code);
  $q.notify({
    type: 'positive',
    message: `คัดลอกรหัสห้อง ${code} แล้ว`,
    timeout: 1500,
  });
}

onMounted(load);
</script>

<style scoped lang="scss">
.class-card {
  border-radius: 16px;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.card-banner {
  min-height: 110px;
  border-radius: 16px 16px 0 0;
}

.banner-indigo {
  background: linear-gradient(135deg, #4338ca 0%, #6366f1 100%);
}
.banner-sky {
  background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%);
}
.banner-teal {
  background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
}
.banner-violet {
  background: linear-gradient(135deg, #6d28d9 0%, #a855f7 100%);
}
.banner-rose {
  background: linear-gradient(135deg, #be123c 0%, #fb7185 100%);
}

.course-code-badge {
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
  padding: 3px 10px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.term-badge {
  background: rgba(0, 0, 0, 0.2);
  padding: 3px 10px;
  border-radius: 9999px;
  font-size: 11px;
}

.join-code-chip {
  letter-spacing: 0.1em;
  border: 1px dashed rgba(79, 70, 229, 0.3);
}

.empty-state {
  background: #ffffff;
  border-radius: 20px;
  border: 1px dashed #cbd5e1;
}

.empty-icon-wrap {
  width: 80px;
  height: 80px;
  border-radius: 24px;
}
</style>
