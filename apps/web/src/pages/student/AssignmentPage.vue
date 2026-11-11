<template>
  <q-page class="page-container">
    <div style="max-width: 1100px; width: 100%; margin: 0 auto">
      <q-inner-loading :showing="!a" />
      <template v-if="a">
        <!-- Breadcrumbs -->
        <q-breadcrumbs class="q-mb-md text-caption text-grey-7">
          <template #separator>
            <q-icon size="14px" name="chevron_right" color="grey-5" />
          </template>
          <q-breadcrumbs-el label="ชั้นเรียน" icon="school" :to="{ name: 's-classes' }" />
          <q-breadcrumbs-el label="งานในชั้นเรียน" icon="assignment" :to="{ name: 's-class', params: { id: a.classId }, query: { tab: 'assignments' } }" />
          <q-breadcrumbs-el :label="a.title" class="text-weight-bold text-dark" />
        </q-breadcrumbs>

        <!-- Assignment Header Card -->
        <q-card class="form-card shadow-1 q-mb-md overflow-hidden">
          <div class="q-pa-lg">
            <div class="row items-center justify-between q-mb-xs" style="gap: 12px">
              <div class="text-h5 text-weight-bold text-dark">{{ a.title }}</div>
              <StatusChip :status="sub?.status ?? 'NOT_SUBMITTED'" />
            </div>
            <div class="text-caption text-grey-7 row items-center q-gutter-x-sm q-mt-xs wrap">
              <span><q-icon name="event" size="14px" class="q-mr-xs" /> กำหนดส่ง {{ fmtDate(a.dueAt) }}</span>
              <span>·</span>
              <span>คะแนนเต็ม {{ a.maxScore }} คะแนน</span>
              <span>·</span>
              <span v-if="a.allowLate" class="text-amber-9">รับงานส่งช้า (หัก {{ a.latePenaltyPct }}%)</span>
              <span v-else class="text-grey-6">ไม่รับงานส่งช้า</span>
            </div>

            <div v-if="a.description" class="q-mt-md text-body1 text-grey-9" style="white-space: pre-wrap">
              {{ a.description }}
            </div>

            <div v-if="a.attachments?.length" class="q-mt-lg pt-sm border-top">
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs row items-center">
                <q-icon name="attach_file" size="16px" color="primary" class="q-mr-xs" /> ไฟล์แนบจากอาจารย์
              </div>
              <FileList :files="a.attachments" />
            </div>
          </div>
        </q-card>

        <!-- Teacher Graded / Feedback Alert -->
        <q-card
          v-if="sub && (sub.status === 'GRADED' || sub.status === 'RETURNED')"
          class="form-card shadow-1 q-mb-md"
          :class="sub.status === 'GRADED' ? 'bg-green-1 border-green' : 'bg-purple-1 border-purple'"
        >
          <q-card-section class="q-pa-md">
            <div class="row items-center justify-between">
              <div class="text-subtitle1 text-weight-bold" :class="sub.status === 'GRADED' ? 'text-positive' : 'text-accent'">
                <template v-if="sub.status === 'GRADED'">
                  <q-icon name="military_tech" size="22px" class="q-mr-xs" />
                  คะแนนที่ได้รับ: {{ fmtScore(sub.finalScore, a.maxScore) }} คะแนน
                  <span v-if="sub.isLate && a.latePenaltyPct" class="text-caption text-grey-7"> (คะแนนดิบ {{ sub.score }} หักส่งช้า {{ a.latePenaltyPct }}%)</span>
                </template>
                <template v-else>
                  <q-icon name="replay" size="22px" class="q-mr-xs" /> อาจารย์ส่งงานคืนให้แก้ไข
                </template>
              </div>
            </div>
            <div v-if="sub.feedback" class="q-mt-sm text-body2 text-grey-8 row items-center">
              <q-icon name="chat_bubble_outline" size="16px" class="q-mr-xs text-grey-6" />
              ข้อเสนอแนะ: "{{ sub.feedback }}"
            </div>
          </q-card-section>
        </q-card>

        <!-- Submission Form Card -->
        <q-card class="form-card shadow-1 q-mb-xl">
          <q-card-section class="q-pa-lg">
            <div class="text-subtitle1 text-weight-bold text-dark q-mb-xs">
              {{ sub && sub.status !== 'NOT_SUBMITTED' ? 'ข้อมูลการส่งงานของคุณ' : 'ส่งงานและคำตอบ' }}
            </div>
            <div v-if="sub?.submittedAt" class="text-caption text-grey-6 q-mb-md">
              <q-icon name="schedule" size="14px" class="q-mr-xs" /> ส่งล่าสุดเมื่อ {{ fmtDate(sub.submittedAt) }}
            </div>

            <q-banner v-if="!canEdit" class="bg-grey-2 text-grey-8 rounded-borders q-mb-md" dense>
              <template #avatar><q-icon name="lock" color="grey-7" /></template>
              {{ sub?.status === 'GRADED' ? 'งานนี้ได้รับการตรวจให้คะแนนแล้ว จึงไม่สามารถแก้ไขได้' : 'เลยกำหนดส่ง และงานนี้ไม่รับการส่งช้า' }}
            </q-banner>

            <q-banner v-else-if="isPastDue(a.dueAt)" class="bg-amber-1 text-amber-9 rounded-borders q-mb-md" dense style="border: 1px solid #fde68a">
              <template #avatar><q-icon name="schedule" color="warning" /></template>
              เลยกำหนดส่งแล้ว การส่งจะถูกบันทึกเป็น <b>"ส่งช้า"</b> และถูกหักคะแนน {{ a.latePenaltyPct }}%
            </q-banner>

            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ข้อความ / คำตอบ</div>
            <q-input
              v-model="text"
              type="textarea"
              outlined
              dense
              rows="4"
              autogrow
              placeholder="พิมพ์ข้อความ คำตอบ หรือลิงก์ที่ต้องการส่งให้อาจารย์"
              :readonly="!canEdit"
              class="q-mb-md"
            />

            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">ไฟล์งานแนบ</div>
            <FileUploader v-if="canEdit" v-model="files" label="เลือกไฟล์งานเพื่ออัปโหลด" />
            <FileList v-else :files="files" empty-text="ไม่มีไฟล์แนบ" />
          </q-card-section>

          <q-separator v-if="canEdit" />

          <q-card-actions v-if="canEdit" align="right" class="q-pa-md bg-grey-1">
            <q-btn
              unelevated
              class="bg-gradient-teal text-white text-weight-bold q-px-xl shadow-1 full-width-xs"
              icon="send"
              :label="sub?.status && sub.status !== 'NOT_SUBMITTED' ? 'ส่งงานใหม่อีกครั้ง' : 'ส่งงาน'"
              :loading="saving"
              @click="submit"
            />
          </q-card-actions>
        </q-card>
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { assignmentsApi } from 'src/api';
import { fmtDate, fmtScore, isPastDue } from 'src/composables/useFormat';
import type { Assignment, StoredFile, Submission } from 'src/types';
import FileUploader from 'components/FileUploader.vue';
import FileList from 'components/FileList.vue';
import StatusChip from 'components/StatusChip.vue';

const props = defineProps<{ aid: string }>();
const $q = useQuasar();
const a = ref<Assignment | null>(null);
const sub = ref<Submission | null>(null);
const text = ref('');
const files = ref<StoredFile[]>([]);
const saving = ref(false);

const canEdit = computed(() => {
  if (!a.value) return false;
  if (sub.value?.status === 'GRADED') return false;
  if (isPastDue(a.value.dueAt) && !a.value.allowLate) return false;
  return true;
});

async function load() {
  a.value = await assignmentsApi.get(props.aid);
  sub.value = a.value.mySubmission ?? null;
  text.value = sub.value?.text ?? '';
  files.value = sub.value?.files ?? [];
}

async function submit() {
  saving.value = true;
  try {
    sub.value = await assignmentsApi.submit(props.aid, {
      text: text.value,
      fileIds: files.value.map((f) => f.id),
    });
    $q.notify({ type: 'positive', message: 'ส่งงานสำเร็จแล้ว' });
    await load();
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped lang="scss">
.form-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.border-top {
  border-top: 1px solid #f1f5f9;
}

.border-green {
  border: 1px solid #bbf7d0 !important;
}

.border-purple {
  border: 1px solid #e9d5ff !important;
}
</style>
