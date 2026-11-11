<template>
  <q-page class="page-container">
    <!-- Top Header -->
    <div class="row items-center justify-between q-mb-lg" style="gap: 12px">
      <div class="col-12 col-sm-auto">
        <div class="text-h5 text-weight-bold text-dark row items-center">
          <q-icon name="school" color="teal-7" class="q-mr-sm" size="30px" />
          ชั้นเรียนของฉัน
        </div>
        <div class="text-body2 text-grey-7 q-mt-xs">
          เข้าสู่ชั้นเรียนเพื่อส่งการบ้าน ทำแบบทดสอบ และดูคลิปวิดีโอการสอน
        </div>
      </div>
      <div class="col-12 col-sm-auto">
        <q-btn
          unelevated
          class="bg-gradient-teal text-white text-weight-bold shadow-2 q-px-md q-py-sm full-width-xs"
          icon="qr_code_scanner"
          label="เข้าร่วมชั้นเรียน"
          @click="joinDialog = true"
        />
      </div>
    </div>

    <q-inner-loading :showing="loading" />

    <!-- Empty State -->
    <div v-if="!loading && classes.length === 0" class="empty-state text-center q-pa-xl">
      <div class="empty-icon-wrap bg-teal-1 text-teal-8 q-mx-auto flex flex-center shadow-1">
        <q-icon name="qr_code_2" size="48px" />
      </div>
      <div class="text-h6 text-weight-bold text-dark q-mt-md">ยังไม่ได้เข้าร่วมชั้นเรียนใด ๆ</div>
      <div class="text-body2 text-grey-7 q-mt-xs" style="max-width: 420px; margin: 0 auto">
        สแกน QR Code จากอาจารย์ผู้สอน หรือกรอกรหัสเข้าร่วม 6 หลัก เพื่อเริ่มต้นการเรียนรู้
      </div>
      <q-btn
        unelevated
        color="teal-7"
        icon="add"
        label="เข้าร่วมชั้นเรียนตอนนี้"
        class="q-mt-lg"
        @click="joinDialog = true"
      />
    </div>

    <!-- Classes Grid -->
    <div v-else class="row q-col-gutter-lg">
      <div v-for="(c, index) in classes" :key="c.id" class="col-12 col-sm-6 col-md-4 col-xl-3">
        <q-card
          class="class-card card-hover full-height flex column justify-between"
          :class="{ 'cursor-pointer': c.memberStatus === 'ACTIVE', 'pending-card': c.memberStatus === 'PENDING' }"
          @click="open(c)"
        >
          <div>
            <!-- Header Banner -->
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
              <div class="row items-center q-mb-sm text-grey-8">
                <q-avatar size="26px" color="teal-1" text-color="teal-9" class="q-mr-sm text-weight-bold">
                  {{ (c.owner?.firstName?.[0] ?? 'อ').toUpperCase() }}
                </q-avatar>
                <span class="text-caption">
                  อาจารย์ผู้สอน: <span class="text-weight-medium text-dark">{{ c.owner?.firstName }} {{ c.owner?.lastName }}</span>
                </span>
              </div>

              <!-- Status Alert if Pending -->
              <div v-if="c.memberStatus === 'PENDING'" class="q-mt-sm">
                <q-banner dense rounded class="bg-amber-1 text-amber-9 q-pa-sm text-caption" style="border: 1px solid rgba(245, 158, 11, 0.3)">
                  <template #avatar><q-icon name="hourglass_top" color="warning" size="18px" /></template>
                  คำขอเข้าร่วมอยู่ระหว่างรออาจารย์อนุมัติ
                </q-banner>
              </div>
            </q-card-section>
          </div>

          <!-- Card Footer -->
          <div>
            <q-separator color="grey-2" />
            <q-card-section class="q-py-sm row items-center justify-between bg-grey-1" style="border-radius: 0 0 16px 16px">
              <span class="text-caption text-grey-6">สถานะการลงทะเบียน:</span>
              <div v-if="c.memberStatus === 'ACTIVE'" class="row items-center text-teal-8 text-weight-medium text-caption">
                เข้าสู่ห้องเรียน <q-icon name="arrow_forward" size="16px" class="q-ml-xs" />
              </div>
              <div v-else class="text-caption text-warning text-weight-medium">
                รออนุมัติ
              </div>
            </q-card-section>
          </div>
        </q-card>
      </div>
    </div>

    <!-- Join Dialog -->
    <q-dialog v-model="joinDialog">
      <q-card style="width: 440px; max-width: 95vw; border-radius: 20px" class="q-pa-sm">
        <q-card-section class="text-center q-pt-md">
          <div class="dialog-icon-wrap bg-teal-1 text-teal-8 q-mx-auto flex flex-center q-mb-sm shadow-1">
            <q-icon name="qr_code_2" size="36px" />
          </div>
          <div class="text-h6 text-weight-bold text-dark">เข้าร่วมชั้นเรียน</div>
          <div class="text-caption text-grey-7">
            วางลิงก์เข้าร่วมชั้นเรียน หรือกรอกรหัสห้อง 6 ตัวอักษรที่ได้รับจากอาจารย์
          </div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">ลิงก์เข้าร่วม หรือ รหัสห้อง (Join Link)</div>
          <q-input
            v-model="link"
            outlined
            dense
            placeholder="เช่น http://localhost:8081/join/xxx-xxx หรือรหัสห้อง"
            autofocus
          >
            <template #prepend><q-icon name="link" size="20px" color="grey-6" /></template>
          </q-input>
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn flat label="ยกเลิก" color="grey-7" v-close-popup />
          <q-btn
            unelevated
            class="bg-gradient-teal text-white text-weight-bold"
            label="ดำเนินการต่อ"
            :disable="!joinId"
            @click="goJoin"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { classesApi } from 'src/api';
import type { ClassItem } from 'src/types';

const router = useRouter();
const classes = ref<ClassItem[]>([]);
const loading = ref(true);
const joinDialog = ref(false);
const link = ref('');

const joinId = computed(() => {
  const v = link.value.trim();
  const match = /join\/([0-9a-f-]{36})/i.exec(v);
  if (match) return match[1];
  if (/^[0-9a-f-]{36}$/i.test(v)) return v;
  return null;
});

const gradients = [
  'banner-teal',
  'banner-sky',
  'banner-indigo',
  'banner-violet',
  'banner-rose',
];

function getGradient(index: number) {
  return gradients[index % gradients.length];
}

onMounted(async () => {
  try {
    classes.value = await classesApi.list();
  } finally {
    loading.value = false;
  }
});

function open(c: ClassItem) {
  if (c.memberStatus === 'ACTIVE') void router.push({ name: 's-class', params: { id: c.id } });
}

function goJoin() {
  if (joinId.value) void router.push({ name: 'join', params: { classId: joinId.value } });
}
</script>

<style scoped lang="scss">
.class-card {
  border-radius: 16px;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.pending-card {
  opacity: 0.85;
}

.card-banner {
  min-height: 110px;
  border-radius: 16px 16px 0 0;
}

.banner-teal {
  background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
}
.banner-sky {
  background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%);
}
.banner-indigo {
  background: linear-gradient(135deg, #4338ca 0%, #6366f1 100%);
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

.empty-state {
  background: #ffffff;
  border-radius: 20px;
  border: 1px dashed #cbd5e1;
}

.empty-icon-wrap,
.dialog-icon-wrap {
  width: 72px;
  height: 72px;
  border-radius: 20px;
}
</style>
