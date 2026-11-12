<template>
  <q-page class="page-container">
    <div style="max-width: 1100px; width: 100%; margin: 0 auto">
      <!-- Breadcrumbs -->
      <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
        <template #separator>
          <q-icon size="14px" name="chevron_right" color="grey-5" />
        </template>
        <q-breadcrumbs-el label="ชั้นเรียน" icon="school" :to="{ name: 't-classes' }" />
        <q-breadcrumbs-el v-if="classId" label="ข้อสอบ" icon="quiz" :to="{ name: 't-class', params: { id: classId }, query: { tab: 'exams' } }" />
        <q-breadcrumbs-el :label="isEdit ? 'แก้ไขข้อสอบ' : 'สร้างชุดข้อสอบ'" class="text-weight-bold text-dark" />
      </q-breadcrumbs>

      <q-banner v-if="locked" class="bg-amber-1 text-amber-9 q-mb-md rounded-borders" style="border: 1px solid rgba(245, 158, 11, 0.3)">
        <template #avatar><q-icon name="lock" color="warning" /></template>
        มีนิสิตเริ่มสอบแล้ว จึงสามารถแก้ไขได้เฉพาะการตั้งค่าทั่วไป (ไม่สามารถแก้ไขคำถามหรือตัวเลือกได้)
      </q-banner>

      <q-form @submit="save">
        <!-- Settings Card -->
        <q-card class="form-card q-mb-lg overflow-hidden shadow-1">
          <div class="bg-gradient-primary text-white q-pa-lg">
            <div class="row items-center">
              <div class="header-icon-wrap bg-white text-primary flex flex-center q-mr-md shadow-1">
                <q-icon name="quiz" size="26px" />
              </div>
              <div>
                <div class="text-h6 text-weight-bold">{{ isEdit ? 'แก้ไขชุดข้อสอบ' : 'สร้างชุดข้อสอบใหม่' }}</div>
                <div class="text-caption text-indigo-1">กำหนดช่วงเวลาสอบ เวลาในการทำข้อสอบ และระบบป้องกันการทุจริต</div>
              </div>
            </div>
          </div>

          <q-card-section class="q-pa-lg q-gutter-y-md">
            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ชื่อชุดข้อสอบ *</div>
              <q-input
                v-model="form.title"
                placeholder="เช่น การสอบกลางภาค วิชาการเขียนโปรแกรมคอมพิวเตอร์"
                outlined
                dense
                :rules="[(v) => !!v || 'กรุณาระบุชื่อข้อสอบ']"
              >
                <template #prepend><q-icon name="title" size="20px" color="grey-6" /></template>
              </q-input>
            </div>

            <div>
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">คำชี้แจง / กติกาการสอบ</div>
              <q-input
                v-model="form.description"
                placeholder="ระบุข้อกำหนด กติกา หรือคำแนะนำในการทำข้อสอบ"
                type="textarea"
                outlined
                dense
                rows="3"
                autogrow
              />
            </div>

            <div class="row q-col-gutter-md">
              <div class="col-12 col-sm-4">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">เปิดสอบตั้งแต่</div>
                <q-input v-model="form.openAt" outlined dense type="datetime-local" stack-label clearable>
                  <template #prepend><q-icon name="event" size="20px" color="grey-6" /></template>
                </q-input>
              </div>

              <div class="col-12 col-sm-4">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ปิดสอบเมื่อ</div>
                <q-input v-model="form.closeAt" outlined dense type="datetime-local" stack-label clearable>
                  <template #prepend><q-icon name="event_busy" size="20px" color="grey-6" /></template>
                </q-input>
              </div>

              <div class="col-12 col-sm-4">
                <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">เวลาทำข้อสอบ (นาที)</div>
                <q-input
                  v-model.number="form.durationMin"
                  placeholder="เช่น 60 (ว่างไว้ = ไม่จับเวลา)"
                  type="number"
                  outlined
                  dense
                  clearable
                >
                  <template #prepend><q-icon name="timer" size="20px" color="grey-6" /></template>
                </q-input>
              </div>
            </div>

            <!-- Toggles Box -->
            <div class="settings-box q-pa-md">
              <div class="text-subtitle2 text-weight-bold text-dark q-mb-sm row items-center">
                <q-icon name="tune" size="18px" color="primary" class="q-mr-xs" /> ตัวเลือกการจัดสอบ
              </div>
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-6 col-md-3"><q-toggle v-model="form.shuffleQuestions" color="primary" label="สลับลำดับข้อ" /></div>
                <div class="col-12 col-sm-6 col-md-3"><q-toggle v-model="form.shuffleOptions" color="primary" label="สลับตัวเลือก" /></div>
                <div class="col-12 col-sm-6 col-md-3"><q-toggle v-model="form.showResult" color="primary" label="เห็นผลหลังส่ง" /></div>
                <div class="col-12 col-sm-6 col-md-3"><q-toggle v-model="form.published" color="primary" label="เผยแพร่ข้อสอบ" /></div>
              </div>
            </div>

            <!-- Anti-Cheat Box -->
            <div class="anticheat-card q-pa-md" :class="form.antiCheat ? 'border-danger' : ''">
              <div class="row items-center justify-between">
                <div>
                  <div class="text-subtitle2 text-weight-bold text-dark row items-center">
                    <q-icon name="security" size="20px" :color="form.antiCheat ? 'negative' : 'grey-7'" class="q-mr-xs" />
                    ระบบป้องกันการออกจากหน้าสอบ (Anti-Cheat)
                  </div>
                  <div class="text-caption text-grey-7 q-mt-xs">
                    ตรวจจับการสลับแท็บ/ย่อหน้าต่าง และสัญญาณ Heartbeat หากขาดหายจะล็อกหน้าสอบทันทีและแจ้งอาจารย์บน Live Monitor
                  </div>
                </div>
                <q-toggle v-model="form.antiCheat" color="negative" />
              </div>

              <div v-if="form.antiCheat" class="row q-col-gutter-md q-mt-sm q-pt-sm border-top">
                <div class="col-12 col-sm-6">
                  <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">ส่ง Heartbeat ทุก (วินาที)</div>
                  <q-input v-model.number="form.heartbeatSec" type="number" outlined dense />
                </div>
                <div class="col-12 col-sm-6">
                  <div class="text-caption text-weight-medium text-grey-8 q-mb-xs">ถือว่าสัญญาณขาดเมื่อเกิน (วินาที)</div>
                  <q-input v-model.number="form.heartbeatGraceSec" type="number" outlined dense />
                </div>
              </div>
            </div>
          </q-card-section>
        </q-card>

        <!-- Questions Card -->
        <q-card class="form-card q-mb-lg overflow-hidden shadow-1">
          <div class="q-pa-md bg-grey-1 row items-center justify-between border-bottom">
            <div class="row items-center">
              <q-icon name="format_list_numbered" size="22px" color="primary" class="q-mr-sm" />
              <div class="text-subtitle1 text-weight-bold text-dark">
                รายการข้อสอบ ({{ questions.length }} ข้อ · รวม {{ totalPoints }} คะแนน)
              </div>
            </div>
          </div>
          <q-card-section class="q-pa-lg">
            <QuestionBuilder v-model="questions" :locked="locked" />
          </q-card-section>
        </q-card>

        <!-- Form Actions (Responsive on mobile) -->
        <div class="row items-center justify-between q-mb-xl" style="gap: 12px">
          <div class="col-12 col-sm-auto">
            <q-btn flat no-caps color="grey-8" label="ย้อนกลับ" icon="arrow_back" @click="$router.back()" class="full-width-xs" />
          </div>
          <div class="col-12 col-sm-auto row items-center justify-end q-gutter-x-sm">
            <q-btn flat label="ยกเลิก" color="grey-7" @click="$router.back()" />
            <q-btn
              type="submit"
              unelevated
              class="bg-gradient-primary text-white text-weight-bold q-px-lg shadow-1"
              :label="isEdit ? 'บันทึกการแก้ไข' : 'สร้างชุดข้อสอบ'"
              icon="check"
              :loading="saving"
            />
          </div>
        </div>
      </q-form>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { examsApi } from 'src/api';
import type { ExamQuestion } from 'src/types';
import QuestionBuilder from 'components/QuestionBuilder.vue';

const props = defineProps<{ id?: string; eid?: string }>();
const router = useRouter();
const $q = useQuasar();
const isEdit = computed(() => !!props.eid);
const classId = ref(props.id ?? '');
const saving = ref(false);
const locked = ref(false);
const questions = ref<ExamQuestion[]>([]);

const form = reactive({
  title: '',
  description: '',
  openAt: '' as string | null,
  closeAt: '' as string | null,
  durationMin: null as number | null,
  shuffleQuestions: false,
  shuffleOptions: false,
  showResult: true,
  antiCheat: true,
  heartbeatSec: 5,
  heartbeatGraceSec: 15,
  published: true,
});

const totalPoints = computed(() => questions.value.reduce((s, q) => s + (q.points || 0), 0));

function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

onMounted(async () => {
  if (props.eid) {
    const e = await examsApi.get(props.eid);
    classId.value = e.classId;
    locked.value = (e._count?.attempts ?? 0) > 0;
    Object.assign(form, {
      title: e.title,
      description: e.description,
      openAt: toLocalInput(e.openAt),
      closeAt: toLocalInput(e.closeAt),
      durationMin: e.durationMin,
      shuffleQuestions: e.shuffleQuestions,
      shuffleOptions: e.shuffleOptions,
      showResult: e.showResult,
      antiCheat: e.antiCheat,
      heartbeatSec: e.heartbeatSec,
      heartbeatGraceSec: e.heartbeatGraceSec,
      published: e.published,
    });
    questions.value = e.questions ?? [];
  }
});

async function save() {
  if (!questions.value.length) {
    $q.notify({ type: 'warning', message: 'กรุณาเพิ่มข้อสอบอย่างน้อย 1 ข้อ' });
    return;
  }
  const emptyPromptIdx = questions.value.findIndex((q) => !q.prompt?.trim());
  if (emptyPromptIdx !== -1) {
    $q.notify({ type: 'warning', message: `กรุณากรอกโจทย์คำถามในข้อที่ ${emptyPromptIdx + 1}` });
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      openAt: form.openAt ? new Date(form.openAt).toISOString() : null,
      closeAt: form.closeAt ? new Date(form.closeAt).toISOString() : null,
    };
    if (isEdit.value) {
      await examsApi.update(props.eid!, payload);
      if (!locked.value) {
        await examsApi.setQuestions(props.eid!, questions.value);
      }
      $q.notify({ type: 'positive', message: 'บันทึกการแก้ไขชุดข้อสอบสำเร็จ' });
    } else {
      const created = await examsApi.create(classId.value, payload);
      await examsApi.setQuestions(created.id, questions.value);
      $q.notify({ type: 'positive', message: 'สร้างชุดข้อสอบสำเร็จ' });
    }
    await router.replace({ name: 't-class', params: { id: classId.value }, query: { tab: 'exams' } });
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

.settings-box {
  background: #f8fafc;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
}

.anticheat-card {
  background: #fdf2f2;
  border-radius: 14px;
  border: 1px solid #fecaca;
  transition: all 0.2s ease;
}

.border-danger {
  border-color: #ef4444 !important;
  box-shadow: 0 4px 12px -2px rgba(239, 68, 68, 0.12);
}

.border-top {
  border-top: 1px solid rgba(239, 68, 68, 0.2);
}

.border-bottom {
  border-bottom: 1px solid #e2e8f0;
}
</style>
