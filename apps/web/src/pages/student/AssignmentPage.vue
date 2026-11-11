<template>
  <q-page class="page-container">
    <q-inner-loading :showing="!a" />
    <template v-if="a">
      <q-breadcrumbs class="q-mb-sm">
        <q-breadcrumbs-el label="ชั้นเรียน" :to="{ name: 's-classes' }" />
        <q-breadcrumbs-el label="งาน" :to="{ name: 's-class', params: { id: a.classId }, query: { tab: 'assignments' } }" />
        <q-breadcrumbs-el :label="a.title" />
      </q-breadcrumbs>

      <q-card flat bordered class="q-mb-md">
        <q-card-section>
          <div class="row items-center">
            <div class="text-h5">{{ a.title }}</div>
            <q-space />
            <StatusChip :status="sub?.status ?? 'NOT_SUBMITTED'" />
          </div>
          <div class="text-caption text-grey">
            กำหนดส่ง {{ fmtDate(a.dueAt) }} · คะแนนเต็ม {{ a.maxScore }} ·
            {{ a.allowLate ? `รับงานส่งช้า (หัก ${a.latePenaltyPct}%)` : 'ไม่รับงานส่งช้า' }}
          </div>
        </q-card-section>
        <q-card-section v-if="a.description" style="white-space: pre-wrap">{{ a.description }}</q-card-section>
        <q-card-section v-if="a.attachments?.length">
          <div class="text-caption text-grey q-mb-xs">ไฟล์แนบจากอาจารย์</div>
          <FileList :files="a.attachments" />
        </q-card-section>
      </q-card>

      <!-- ผลตรวจ -->
      <q-card v-if="sub && (sub.status === 'GRADED' || sub.status === 'RETURNED')" flat bordered class="q-mb-md" :class="sub.status === 'GRADED' ? 'bg-green-1' : 'bg-purple-1'">
        <q-card-section>
          <div class="text-subtitle1">
            <template v-if="sub.status === 'GRADED'">คะแนนที่ได้: <b>{{ fmtScore(sub.finalScore, a.maxScore) }}</b>
              <span v-if="sub.isLate && a.latePenaltyPct" class="text-caption"> (คะแนนดิบ {{ sub.score }} หักส่งช้า {{ a.latePenaltyPct }}%)</span>
            </template>
            <template v-else>อาจารย์ส่งงานคืนให้แก้ไข</template>
          </div>
          <div v-if="sub.feedback" class="q-mt-xs"><q-icon name="comment" /> {{ sub.feedback }}</div>
        </q-card-section>
      </q-card>

      <!-- ฟอร์มส่งงาน -->
      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1 q-mb-sm">{{ sub && sub.status !== 'NOT_SUBMITTED' ? 'การส่งของฉัน' : 'ส่งงาน' }}</div>
          <div v-if="sub?.submittedAt" class="text-caption text-grey q-mb-sm">ส่งล่าสุด {{ fmtDate(sub.submittedAt) }}</div>
          <q-banner v-if="!canEdit" class="bg-grey-2 q-mb-sm" dense>
            <template #avatar><q-icon name="lock" /></template>
            {{ sub?.status === 'GRADED' ? 'งานนี้ถูกตรวจแล้ว ไม่สามารถแก้ไขได้' : 'เลยกำหนดส่งและงานนี้ไม่รับงานส่งช้า' }}
          </q-banner>
          <q-banner v-else-if="isPastDue(a.dueAt)" class="bg-orange-1 q-mb-sm" dense>
            <template #avatar><q-icon name="schedule" color="orange" /></template>
            เลยกำหนดส่งแล้ว การส่งจะถูกนับเป็น "ส่งช้า" และหักคะแนน {{ a.latePenaltyPct }}%
          </q-banner>
          <q-input v-model="text" type="textarea" outlined autogrow label="ข้อความ / คำตอบ" :readonly="!canEdit" class="q-mb-sm" />
          <FileUploader v-if="canEdit" v-model="files" label="แนบไฟล์งาน" />
          <FileList v-else :files="files" empty-text="ไม่มีไฟล์แนบ" />
        </q-card-section>
        <q-card-actions v-if="canEdit" align="right">
          <q-btn color="primary" unelevated icon="send" :label="sub && sub.status !== 'NOT_SUBMITTED' ? 'ส่งใหม่ / แก้ไขการส่ง' : 'ส่งงาน'" :loading="saving" @click="submit" />
        </q-card-actions>
      </q-card>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { assignmentsApi } from 'src/api';
import { fmtDate, fmtScore, isPastDue } from 'src/composables/useFormat';
import type { Assignment, StoredFile, Submission } from 'src/types';
import StatusChip from 'components/StatusChip.vue';
import FileList from 'components/FileList.vue';
import FileUploader from 'components/FileUploader.vue';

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
    sub.value = await assignmentsApi.submit(props.aid, { text: text.value, fileIds: files.value.map((f) => f.id) });
    $q.notify({ type: 'positive', message: sub.value.isLate ? 'ส่งงานแล้ว (ส่งช้า)' : 'ส่งงานแล้ว' });
  } catch {
    /* interceptor */
  } finally {
    saving.value = false;
  }
}
onMounted(load);
</script>
