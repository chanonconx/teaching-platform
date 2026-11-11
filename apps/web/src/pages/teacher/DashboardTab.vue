<template>
  <div class="q-mt-md">
    <q-inner-loading :showing="loading" />
    <template v-if="data">
      <div class="row items-center q-mb-md">
        <div class="text-subtitle1">ภาพรวมชั้นเรียน</div>
        <q-space />
        <q-btn outline color="primary" icon="download" label="ส่งออก Excel" :loading="exporting" @click="exportXlsx" />
      </div>

      <div class="row q-col-gutter-md q-mb-md">
        <div class="col-6 col-sm-3"><q-card flat bordered><q-card-section class="q-pa-sm">
          <div class="text-caption text-grey">นิสิต</div><div class="text-h5">{{ data.students.length }}</div>
        </q-card-section></q-card></div>
        <div class="col-6 col-sm-3"><q-card flat bordered><q-card-section class="q-pa-sm">
          <div class="text-caption text-grey">อัตราการส่งงาน</div><div class="text-h5 text-primary">{{ data.stats.submitRate }}%</div>
        </q-card-section></q-card></div>
        <div class="col-6 col-sm-3"><q-card flat bordered><q-card-section class="q-pa-sm">
          <div class="text-caption text-grey">ค่าเฉลี่ยคะแนน (งานที่ตรวจแล้ว)</div><div class="text-h5 text-green">{{ data.stats.avg ?? '-' }}</div>
        </q-card-section></q-card></div>
        <div class="col-6 col-sm-3"><q-card flat bordered><q-card-section class="q-pa-sm">
          <div class="text-caption text-grey">ค่าเฉลี่ย % คะแนนรวม</div><div class="text-h5 text-teal">{{ data.stats.avgPct ?? '-' }}%</div>
        </q-card-section></q-card></div>
      </div>

      <div class="row q-col-gutter-md q-mb-md">
        <div class="col-12 col-md-6">
          <q-card flat bordered>
            <q-card-section class="q-pb-none text-subtitle2">การกระจายคะแนนรวม (% ของคะแนนเต็ม)</q-card-section>
            <q-card-section><VChart :option="distOption" autoresize style="height: 240px" /></q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-md-6">
          <q-card flat bordered>
            <q-card-section class="q-pb-none text-subtitle2">สถานะการส่งงานแต่ละชิ้น</q-card-section>
            <q-card-section><VChart :option="statusOption" autoresize style="height: 240px" /></q-card-section>
          </q-card>
        </div>
      </div>

      <q-card flat bordered>
        <q-card-section class="q-pb-none">
          <div class="text-subtitle2">ตาราง นิสิต × งาน</div>
          <div class="text-caption text-grey">
            <q-badge color="grey-5" /> ยังไม่ส่ง &nbsp; <q-badge color="blue" /> ส่งแล้ว &nbsp; <q-badge color="orange" /> ส่งช้า &nbsp;
            <q-badge color="green" /> ตรวจแล้ว &nbsp; <q-badge color="purple" /> ส่งคืน — คลิกชื่อเพื่อดูรายบุคคล
          </div>
        </q-card-section>
        <q-card-section class="q-pa-none">
          <q-markup-table dense flat class="matrix-table">
            <thead>
              <tr>
                <th class="text-left sticky-col">นิสิต</th>
                <th v-for="a in data.assignments" :key="a.id" class="text-center">
                  <div class="ellipsis" style="max-width: 120px" :title="a.title">{{ a.title }}</div>
                  <div class="text-caption text-grey">/{{ a.maxScore }}</div>
                </th>
                <th v-for="e in data.exams" :key="e.id" class="text-center bg-indigo-1">
                  <div class="ellipsis" style="max-width: 120px" :title="e.title"><q-icon name="quiz" size="xs" /> {{ e.title }}</div>
                  <div class="text-caption text-grey">/{{ e.totalPoints }}</div>
                </th>
                <th v-for="v in data.videos" :key="v.id" class="text-center bg-teal-1">
                  <div class="ellipsis" style="max-width: 120px" :title="v.title"><q-icon name="play_circle" size="xs" /> {{ v.title }}</div>
                  <div class="text-caption text-grey">% ดู</div>
                </th>
                <th class="text-center">รวม</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in data.students" :key="s.id">
                <td class="sticky-col">
                  <router-link :to="{ name: 't-student-dashboard', params: { id: classId, studentId: s.id } }" class="text-primary" style="text-decoration: none">
                    {{ s.firstName }} {{ s.lastName }}
                  </router-link>
                  <div class="text-caption text-grey">{{ s.studentId }}</div>
                </td>
                <td v-for="a in data.assignments" :key="a.id" class="text-center">
                  <q-chip dense square :color="cellColor(data.matrix[s.id]?.[a.id]?.status)" text-color="white" size="sm" class="q-ma-none">
                    {{ cellText(data.matrix[s.id]?.[a.id]) }}
                  </q-chip>
                </td>
                <td v-for="e in data.exams" :key="e.id" class="text-center bg-indigo-1">
                  {{ e.byStudent[s.id]?.totalScore ?? '-' }}
                </td>
                <td v-for="v in data.videos" :key="v.id" class="text-center bg-teal-1">
                  <span :class="v.byStudent[s.id]?.completed ? 'text-green text-weight-bold' : ''">{{ v.byStudent[s.id]?.watchedPct ?? 0 }}%</span>
                </td>
                <td class="text-center text-weight-medium">{{ rowTotal(s.id) }}</td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-card-section>
      </q-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import { dashboardApi } from 'src/api';
import { submissionStatusMeta } from 'src/composables/useFormat';
import type { SubmissionStatus } from 'src/types';

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent, LegendComponent]);

const props = defineProps<{ classId: string }>();
const data = ref<any>(null);
const loading = ref(true);
const exporting = ref(false);

const colorHex: Record<SubmissionStatus, string> = {
  NOT_SUBMITTED: '#bdbdbd', SUBMITTED: '#1976d2', LATE: '#ff9800', GRADED: '#4caf50', RETURNED: '#9c27b0',
};
function cellColor(status?: SubmissionStatus) {
  return submissionStatusMeta[status ?? 'NOT_SUBMITTED'].color;
}
function cellText(cell?: { status: SubmissionStatus; finalScore: number | null }) {
  if (!cell) return '-';
  if (cell.status === 'GRADED') return cell.finalScore ?? 0;
  return submissionStatusMeta[cell.status].label;
}
function rowTotal(studentId: string) {
  const cells = Object.values(data.value.matrix[studentId] ?? {}) as { finalScore: number | null }[];
  const sum = cells.reduce((s, c) => s + (c.finalScore ?? 0), 0);
  const max = data.value.assignments.reduce((s: number, a: any) => s + a.maxScore, 0);
  return `${Math.round(sum * 100) / 100}/${max}`;
}

const distOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  grid: { left: 40, right: 16, top: 24, bottom: 32 },
  xAxis: { type: 'category', data: data.value.stats.distribution.map((d: any) => d.bucket) },
  yAxis: { type: 'value', minInterval: 1 },
  series: [{ type: 'bar', data: data.value.stats.distribution.map((d: any) => d.count), itemStyle: { color: '#1976d2' }, name: 'จำนวนนิสิต' }],
}));

const statusOption = computed(() => {
  const statuses: SubmissionStatus[] = ['NOT_SUBMITTED', 'SUBMITTED', 'LATE', 'GRADED', 'RETURNED'];
  return {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, data: statuses.map((s) => submissionStatusMeta[s].label) },
    grid: { left: 40, right: 16, top: 16, bottom: 48 },
    xAxis: { type: 'category', data: data.value.assignments.map((a: any) => a.title) },
    yAxis: { type: 'value', minInterval: 1 },
    series: statuses.map((st) => ({
      type: 'bar', stack: 'total', name: submissionStatusMeta[st].label, itemStyle: { color: colorHex[st] },
      data: data.value.assignments.map((a: any) =>
        data.value.students.filter((s: any) => (data.value.matrix[s.id]?.[a.id]?.status ?? 'NOT_SUBMITTED') === st).length),
    })),
  };
});

async function exportXlsx() {
  exporting.value = true;
  try {
    const res = await dashboardApi.exportBlob(props.classId);
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scores.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    exporting.value = false;
  }
}

onMounted(async () => {
  try {
    data.value = await dashboardApi.overview(props.classId);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.matrix-table { overflow-x: auto; }
.sticky-col { position: sticky; left: 0; background: #fff; z-index: 1; }
</style>
