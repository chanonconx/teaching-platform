<template>
  <div>
    <div class="row items-center q-mb-md">
      <div>
        <div class="text-h6">{{ data.student.firstName }} {{ data.student.lastName }}</div>
        <div class="text-caption text-grey">{{ data.student.studentId }} · {{ data.student.email }}</div>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mb-md">
      <div class="col-6 col-sm-3">
        <q-card class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <div class="stat-bubble bg-indigo-1 text-primary q-mr-sm flex flex-center">
              <q-icon name="military_tech" size="22px" />
            </div>
            <div>
              <div class="text-caption text-grey-7">คะแนนรวมงาน</div>
              <div class="text-h6 text-weight-bold text-primary">{{ data.summary.totalScore }}<span class="text-caption text-grey">/{{ data.summary.totalMax }}</span></div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-6 col-sm-3">
        <q-card class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <div class="stat-bubble bg-green-1 text-positive q-mr-sm flex flex-center">
              <q-icon name="task_alt" size="22px" />
            </div>
            <div>
              <div class="text-caption text-grey-7">ส่งแล้ว</div>
              <div class="text-h6 text-weight-bold text-positive">{{ data.summary.submitted }} <span class="text-caption text-grey">งาน</span></div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-6 col-sm-3">
        <q-card class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <div class="stat-bubble bg-red-1 text-negative q-mr-sm flex flex-center">
              <q-icon name="pending_actions" size="22px" />
            </div>
            <div>
              <div class="text-caption text-grey-7">ค้างส่ง</div>
              <div class="text-h6 text-weight-bold" :class="data.summary.missing ? 'text-negative' : 'text-grey-7'">{{ data.summary.missing }} <span class="text-caption text-grey">งาน</span></div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-6 col-sm-3">
        <q-card class="stat-card">
          <q-card-section class="row items-center no-wrap">
            <div class="stat-bubble bg-teal-1 text-teal-8 q-mr-sm flex flex-center">
              <q-icon name="play_circle" size="22px" />
            </div>
            <div>
              <div class="text-caption text-grey-7">ดูคลิปเฉลี่ย</div>
              <div class="text-h6 text-weight-bold text-teal-8">{{ data.summary.avgWatched }}%</div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="text-subtitle2 q-pb-none">งาน</q-card-section>
      <q-list separator>
        <q-item v-for="r in data.assignments" :key="r.assignment.id" :clickable="!teacher" :to="teacher ? undefined : { name: 's-assignment', params: { aid: r.assignment.id } }">
          <q-item-section>
            <q-item-label>{{ r.assignment.title }}</q-item-label>
            <q-item-label caption>กำหนดส่ง {{ fmtDate(r.assignment.dueAt) }}<span v-if="r.submission.feedback"> · "{{ r.submission.feedback }}"</span></q-item-label>
          </q-item-section>
          <q-item-section side>
            <StatusChip :status="r.submission.status" :extra="r.submission.finalScore != null ? fmtScore(r.submission.finalScore, r.assignment.maxScore) : undefined" />
          </q-item-section>
          <q-item-section v-if="teacher" side>
            <q-btn flat dense round icon="open_in_new" :to="{ name: 't-submissions', params: { aid: r.assignment.id } }" />
          </q-item-section>
        </q-item>
        <q-item v-if="data.assignments.length === 0"><q-item-section class="text-grey">ยังไม่มีงาน</q-item-section></q-item>
      </q-list>
    </q-card>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="text-subtitle2 q-pb-none">ผลสอบ</q-card-section>
      <q-list separator>
        <q-item v-for="r in data.exams" :key="r.exam.id">
          <q-item-section>
            <q-item-label>{{ r.exam.title }}</q-item-label>
            <q-item-label caption>
              <span v-if="r.attempts.length">ทำ {{ r.attempts.length }} ครั้ง</span><span v-else>ยังไม่ได้สอบ</span>
              <span v-if="r.violationCount" class="text-negative"> · ออกจากหน้าสอบ {{ r.violationCount }} ครั้ง รวม {{ fmtDuration(r.violationSeconds) }} นาที</span>
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <template v-if="r.attempts[0]">
              <q-chip dense :color="attemptStatusMeta[r.attempts[0].status as AttemptStatus].color" text-color="white">
                {{ attemptStatusMeta[r.attempts[0].status as AttemptStatus].label }}
                <span v-if="r.attempts[0].totalScore != null"> · {{ fmtScore(r.attempts[0].totalScore, r.exam.totalPoints) }}</span>
              </q-chip>
            </template>
          </q-item-section>
          <q-item-section v-if="teacher && r.attempts[0]" side>
            <q-btn flat dense round icon="open_in_new" :to="{ name: 't-exam-monitor', params: { eid: r.exam.id } }" />
          </q-item-section>
        </q-item>
        <q-item v-if="data.exams.length === 0"><q-item-section class="text-grey">ยังไม่มีข้อสอบ</q-item-section></q-item>
      </q-list>
    </q-card>

    <q-card flat bordered>
      <q-card-section class="text-subtitle2 q-pb-none">คลิปการสอน</q-card-section>
      <q-list separator>
        <q-item v-for="r in data.videos" :key="r.video.id" :clickable="!teacher" :to="teacher ? undefined : { name: 's-video', params: { vid: r.video.id } }">
          <q-item-section>
            <q-item-label>{{ r.video.title }}</q-item-label>
            <q-item-label caption>
              ดูถึง {{ fmtDuration(r.progress?.maxPosition ?? 0) }} / {{ fmtDuration(r.video.durationSec) }}
              <span v-if="r.progress?.updatedAt"> · ล่าสุด {{ fmtDate(r.progress.updatedAt) }}</span>
            </q-item-label>
            <q-linear-progress :value="(r.progress?.watchedPct ?? 0) / 100" :color="r.progress?.completed ? 'green' : 'teal'" class="q-mt-xs" />
          </q-item-section>
          <q-item-section side>
            <q-chip dense :color="r.progress?.completed ? 'green' : 'grey-4'" :text-color="r.progress?.completed ? 'white' : 'black'">
              {{ r.progress?.completed ? 'ดูจบแล้ว' : `${r.progress?.watchedPct ?? 0}%` }}
            </q-chip>
          </q-item-section>
        </q-item>
        <q-item v-if="data.videos.length === 0"><q-item-section class="text-grey">ยังไม่มีคลิป</q-item-section></q-item>
      </q-list>
    </q-card>
  </div>
</template>

<script setup lang="ts">
import { attemptStatusMeta, fmtDate, fmtDuration, fmtScore } from 'src/composables/useFormat';
import type { AttemptStatus } from 'src/types';
import StatusChip from './StatusChip.vue';

defineProps<{ data: any; classId: string; teacher?: boolean }>();
</script>

<style scoped lang="scss">
.stat-card {
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.stat-bubble {
  width: 40px;
  height: 40px;
  border-radius: 10px;
}
</style>
