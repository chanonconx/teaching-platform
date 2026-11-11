<template>
  <q-page class="page-container">
    <q-breadcrumbs class="q-mb-md">
      <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 't-classes' }" />
      <q-breadcrumbs-el v-if="classId" label="ข้อสอบ" :to="{ name: 't-class', params: { id: classId }, query: { tab: 'exams' } }" />
      <q-breadcrumbs-el :label="isEdit ? 'แก้ไขข้อสอบ' : 'สร้างข้อสอบ'" />
    </q-breadcrumbs>

    <q-banner v-if="locked" class="bg-orange-1 q-mb-md" dense>
      <template #avatar><q-icon name="lock" color="orange" /></template>
      มีนิสิตเริ่มสอบแล้ว แก้ไขได้เฉพาะการตั้งค่า (ไม่สามารถแก้คำถามได้)
    </q-banner>

    <q-form @submit="save">
      <q-card flat bordered class="q-mb-md">
        <q-card-section class="text-subtitle1">ตั้งค่าข้อสอบ</q-card-section>
        <q-card-section class="q-gutter-md q-pt-none">
          <q-input v-model="form.title" label="ชื่อข้อสอบ *" outlined :rules="[(v) => !!v || 'จำเป็น']" />
          <q-input v-model="form.description" label="คำชี้แจง" type="textarea" outlined autogrow />
          <div class="row q-col-gutter-md">
            <q-input class="col-12 col-sm-4" v-model="form.openAt" label="เปิดสอบ" outlined type="datetime-local" stack-label clearable />
            <q-input class="col-12 col-sm-4" v-model="form.closeAt" label="ปิดสอบ" outlined type="datetime-local" stack-label clearable />
            <q-input class="col-12 col-sm-4" v-model.number="form.durationMin" label="เวลาทำ (นาที, ว่าง = ไม่จับเวลา)" type="number" outlined clearable />
          </div>
          <div class="row q-col-gutter-md">
            <div class="col-6 col-sm-3"><q-toggle v-model="form.shuffleQuestions" label="สลับลำดับข้อ" /></div>
            <div class="col-6 col-sm-3"><q-toggle v-model="form.shuffleOptions" label="สลับตัวเลือก" /></div>
            <div class="col-6 col-sm-3"><q-toggle v-model="form.showResult" label="นิสิตเห็นผลหลังส่ง" /></div>
            <div class="col-6 col-sm-3"><q-toggle v-model="form.published" label="เผยแพร่" /></div>
          </div>
          <q-card flat bordered :class="form.antiCheat ? 'bg-red-1' : 'bg-grey-1'">
            <q-card-section class="q-py-sm">
              <q-toggle v-model="form.antiCheat" color="red" label="เปิดระบบป้องกันการออกจากหน้าสอบ" />
              <div class="text-caption text-grey q-ml-md">
                ตรวจจับการสลับแท็บ/ออกจากหน้าต่าง และสัญญาณ heartbeat ขาด เมื่อพบจะล็อกการสอบทันทีและแจ้งอาจารย์แบบ realtime
              </div>
              <div v-if="form.antiCheat" class="row q-col-gutter-md q-mt-xs">
                <q-input class="col-6 col-sm-3" v-model.number="form.heartbeatSec" label="heartbeat ทุก (วิ)" type="number" outlined dense />
                <q-input class="col-6 col-sm-3" v-model.number="form.heartbeatGraceSec" label="ถือว่าขาดเมื่อเกิน (วิ)" type="number" outlined dense />
              </div>
            </q-card-section>
          </q-card>
        </q-card-section>
      </q-card>

      <q-card flat bordered class="q-mb-md">
        <q-card-section class="row items-center">
          <div class="text-subtitle1">คำถาม ({{ questions.length }} ข้อ · {{ totalPoints }} คะแนน)</div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <QuestionBuilder v-model="questions" :locked="locked" />
        </q-card-section>
      </q-card>

      <div class="row justify-end q-gutter-sm">
        <q-btn flat label="ยกเลิก" @click="$router.back()" />
        <q-btn type="submit" color="primary" unelevated :label="isEdit ? 'บันทึก' : 'สร้างข้อสอบ'" :loading="saving" />
      </div>
    </q-form>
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
const totalPoints = computed(() => questions.value.reduce((s, q) => s + (Number(q.points) || 0), 0));

const form = reactive({
  title: '', description: '', openAt: '' as string | null, closeAt: '' as string | null, durationMin: null as number | null,
  shuffleQuestions: false, shuffleOptions: false, antiCheat: true, heartbeatSec: 5, heartbeatGraceSec: 15, showResult: true, published: false,
});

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
    Object.assign(form, {
      title: e.title, description: e.description, openAt: toLocalInput(e.openAt), closeAt: toLocalInput(e.closeAt), durationMin: e.durationMin,
      shuffleQuestions: e.shuffleQuestions, shuffleOptions: e.shuffleOptions, antiCheat: e.antiCheat, heartbeatSec: e.heartbeatSec,
      heartbeatGraceSec: e.heartbeatGraceSec, showResult: e.showResult, published: e.published,
    });
    questions.value = (e.questions ?? []).map((q) => ({
      ...q,
      codeProblem: q.codeProblem ? { ...q.codeProblem, testCases: q.codeProblem.testCases ?? [] } : null,
    }));
    locked.value = (e._count?.attempts ?? 0) > 0;
  }
});

async function save() {
  if (!locked.value) {
    for (const [i, q] of questions.value.entries()) {
      if (!q.prompt.trim()) return $q.notify({ type: 'warning', message: `ข้อ ${i + 1} ยังไม่มีโจทย์` });
      if ((q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE') && !q.options.some((o) => o.isCorrect)) return $q.notify({ type: 'warning', message: `ข้อ ${i + 1} ยังไม่ได้เลือกเฉลย` });
      if (q.type === 'MULTIPLE_CHOICE' && q.options.some((o) => !o.text.trim())) return $q.notify({ type: 'warning', message: `ข้อ ${i + 1} มีตัวเลือกว่าง` });
      if (q.type === 'FILL_BLANK' && q.acceptedAnswers.length === 0) return $q.notify({ type: 'warning', message: `ข้อ ${i + 1} ยังไม่มีคำตอบที่ยอมรับ` });
      if (q.type === 'CODE' && !(q.codeProblem?.testCases?.length)) return $q.notify({ type: 'warning', message: `ข้อ ${i + 1} ยังไม่มี test case` });
    }
  }
  saving.value = true;
  try {
    const body = {
      ...form,
      openAt: form.openAt ? new Date(form.openAt).toISOString() : null,
      closeAt: form.closeAt ? new Date(form.closeAt).toISOString() : null,
      durationMin: form.durationMin || null,
    };
    const e = props.eid ? await examsApi.update(props.eid, body) : await examsApi.create(classId.value, body);
    if (!locked.value) {
      await examsApi.setQuestions(e.id, questions.value.map((q) => (q.type === 'CODE' ? q : { ...q, codeProblem: null })));
    }
    $q.notify({ type: 'positive', message: 'บันทึกข้อสอบแล้ว' });
    await router.replace({ name: 't-class', params: { id: classId.value }, query: { tab: 'exams' } });
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}
</script>
