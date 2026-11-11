<template>
  <div class="q-mt-md">
    <q-inner-loading :showing="loading" />
    <template v-if="data">
      <div class="row items-center justify-between q-mb-md" style="gap: 12px">
        <div class="col-12 col-md-auto">
          <div class="text-h6 text-weight-bold text-dark">ภาพรวมผลการเรียนและคะแนน</div>
          <div class="text-caption text-grey-7">ติดตามอัตราการส่งงาน การกระจายของคะแนน และผลคะแนนรายบุคคล</div>
        </div>
        <div class="col-12 col-md-auto">
          <q-btn
            unelevated
            color="positive"
            icon="file_download"
            label="ส่งออก Excel (.xlsx)"
            :loading="exporting"
            class="text-weight-bold shadow-1 full-width-xs"
            @click="exportXlsx"
          />
        </div>
      </div>

      <!-- KPI Stat Cards -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-6 col-sm-3">
          <q-card class="stat-card">
            <q-card-section class="row items-center no-wrap">
              <div class="stat-icon-bubble bg-indigo-1 text-primary q-mr-md flex flex-center">
                <q-icon name="group" size="24px" />
              </div>
              <div>
                <div class="text-caption text-grey-7">นิสิตทั้งหมด</div>
                <div class="text-h5 text-weight-bold text-dark">{{ data.students.length }} <span class="text-caption text-grey">คน</span></div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-3">
          <q-card class="stat-card">
            <q-card-section class="row items-center no-wrap">
              <div class="stat-icon-bubble bg-sky-1 text-info q-mr-md flex flex-center">
                <q-icon name="cloud_upload" size="24px" />
              </div>
              <div>
                <div class="text-caption text-grey-7">อัตราการส่งงาน</div>
                <div class="text-h5 text-weight-bold text-primary">{{ data.stats.submitRate }}%</div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-3">
          <q-card class="stat-card">
            <q-card-section class="row items-center no-wrap">
              <div class="stat-icon-bubble bg-green-1 text-positive q-mr-md flex flex-center">
                <q-icon name="military_tech" size="24px" />
              </div>
              <div>
                <div class="text-caption text-grey-7">คะแนนเฉลี่ย (งานที่ตรวจ)</div>
                <div class="text-h5 text-weight-bold text-positive">{{ data.stats.avg ?? '-' }}</div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-3">
          <q-card class="stat-card">
            <q-card-section class="row items-center no-wrap">
              <div class="stat-icon-bubble bg-purple-1 text-accent q-mr-md flex flex-center">
                <q-icon name="percent" size="24px" />
              </div>
              <div>
                <div class="text-caption text-grey-7">ค่าเฉลี่ย % รวม</div>
                <div class="text-h5 text-weight-bold text-accent">{{ data.stats.avgPct ?? '-' }}%</div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- ECharts Row -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-12 col-md-6">
          <q-card class="chart-card">
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-bold text-dark">การกระจายคะแนนรวม (% คะแนนเต็ม)</div>
              <div class="text-caption text-grey">ความถี่ของคะแนนแบ่งตามช่วงเปอร์เซ็นต์</div>
            </q-card-section>
            <q-card-section><VChart :option="distOption" autoresize style="height: 250px" /></q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-md-6">
          <q-card class="chart-card">
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-bold text-dark">สถานะการส่งงานแต่ละชิ้น</div>
              <div class="text-caption text-grey">สัดส่วนส่งแล้ว / ส่งช้า / ยังไม่ส่ง</div>
            </q-card-section>
            <q-card-section><VChart :option="statusOption" autoresize style="height: 250px" /></q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Matrix Table -->
      <q-card class="matrix-card">
        <q-card-section class="q-pb-sm">
          <div class="text-subtitle1 text-weight-bold text-dark">ตารางคะแนนรวม (นิสิต × งาน / ข้อสอบ / คลิป)</div>
          <div class="text-caption text-grey-7 q-mt-xs row items-center q-gutter-x-sm">
            <span class="row items-center"><q-badge color="grey-5" rounded class="q-mr-xs" /> ยังไม่ส่ง</span>
            <span class="row items-center"><q-badge color="blue" rounded class="q-mr-xs" /> ส่งแล้ว</span>
            <span class="row items-center"><q-badge color="orange" rounded class="q-mr-xs" /> ส่งช้า</span>
            <span class="row items-center"><q-badge color="green" rounded class="q-mr-xs" /> ตรวจแล้ว</span>
            <span class="row items-center"><q-badge color="purple" rounded class="q-mr-xs" /> ส่งคืน</span>
            <span class="text-grey-6">— คลิกที่ชื่อนิสิตเพื่อดูผลสรุปรายบุคคล</span>
          </div>
        </q-card-section>
        <q-separator />
        <q-card-section class="q-pa-none">
          <q-markup-table dense flat class="matrix-table">
            <thead>
              <tr class="bg-grey-1">
                <th class="text-left sticky-col">นิสิต</th>
                <th v-for="a in data.assignments" :key="a.id" class="text-center">
                  <div class="ellipsis" style="max-width: 120px" :title="a.title">{{ a.title }}</div>
                  <div class="text-caption text-grey">/{{ a.maxScore }}</div>
                </th>
                <th v-for="e in data.exams" :key="e.id" class="text-center bg-indigo-1 text-primary">
                  <div class="ellipsis" style="max-width: 120px" :title="e.title"><q-icon name="quiz" size="xs" /> {{ e.title }}</div>
                  <div class="text-caption text-grey">/{{ e.totalPoints }}</div>
                </th>
                <th v-for="v in data.videos" :key="v.id" class="text-center bg-teal-1 text-teal-9">
                  <div class="ellipsis" style="max-width: 120px" :title="v.title"><q-icon name="play_circle" size="xs" /> {{ v.title }}</div>
                  <div class="text-caption text-grey">% ดู</div>
                </th>
                <th class="text-center text-weight-bold">รวมคะแนน</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in data.students" :key="s.id" class="matrix-row">
                <td class="sticky-col">
                  <router-link :to="{ name: 't-student-dashboard', params: { id: classId, studentId: s.id } }" class="text-primary text-weight-medium" style="text-decoration: none">
                    {{ s.firstName }} {{ s.lastName }}
                  </router-link>
                  <div class="text-caption text-grey">{{ s.studentId }}</div>
                </td>
                <td v-for="a in data.assignments" :key="a.id" class="text-center">
                  <q-chip dense rounded :color="cellColor(data.matrix[s.id]?.[a.id]?.status)" text-color="white" size="sm" class="q-ma-none text-weight-medium">
                    {{ cellText(data.matrix[s.id]?.[a.id]) }}
                  </q-chip>
                </td>
                <td v-for="e in data.exams" :key="e.id" class="text-center bg-indigo-1">
                  {{ e.byStudent[s.id]?.totalScore ?? '-' }}
                </td>
                <td v-for="v in data.videos" :key="v.id" class="text-center bg-teal-1">
                  <span :class="v.byStudent[s.id]?.completed ? 'text-positive text-weight-bold' : ''">{{ v.byStudent[s.id]?.watchedPct ?? 0 }}%</span>
                </td>
                <td class="text-center text-weight-bold text-dark">{{ rowTotal(s.id) }}</td>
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
  NOT_SUBMITTED: '#94a3b8',
  SUBMITTED: '#3b82f6',
  LATE: '#f59e0b',
  GRADED: '#10b981',
  RETURNED: '#8b5cf6',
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
  series: [{
    type: 'bar',
    data: data.value.stats.distribution.map((d: any) => d.count),
    itemStyle: {
      color: '#4f46e5',
      borderRadius: [6, 6, 0, 0],
    },
    name: 'จำนวนนิสิต',
  }],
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
      type: 'bar',
      stack: 'total',
      name: submissionStatusMeta[st].label,
      itemStyle: { color: colorHex[st] },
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

<style scoped lang="scss">
.stat-card {
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.stat-icon-bubble {
  width: 48px;
  height: 48px;
  border-radius: 12px;
}

.chart-card,
.matrix-card {
  border-radius: var(--radius-card, 12px);
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.matrix-table {
  overflow-x: auto;
}

.sticky-col {
  position: sticky;
  left: 0;
  background: #fff;
  z-index: 1;
}

.matrix-row:hover td {
  background-color: #f8fafc;
}
</style>
