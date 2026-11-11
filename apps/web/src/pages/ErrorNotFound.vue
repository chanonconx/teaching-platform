<template>
  <div class="not-found-page fullscreen flex flex-center text-center q-pa-md">
    <div style="max-width: 480px">
      <div class="error-badge bg-gradient-primary text-white flex flex-center q-mx-auto q-mb-md shadow-3">
        <q-icon name="explore_off" size="48px" />
      </div>
      <div class="text-h2 text-weight-bolder text-dark">404</div>
      <div class="text-h6 text-weight-bold text-dark q-mt-sm">ไม่พบหน้าที่คุณต้องการ</div>
      <div class="text-body2 text-grey-7 q-mt-xs">
        หน้าที่คุณกำลังเข้าชมอาจถูกย้าย ลบไปแล้ว หรือคุณอาจกรอก URL ไม่ถูกต้อง
      </div>
      <q-btn
        class="q-mt-xl bg-gradient-primary text-white text-weight-bold q-px-xl q-py-sm shadow-2"
        unelevated
        to="/"
        label="กลับสู่หน้าหลัก"
        no-caps
        style="border-radius: 12px; font-size: 15px"
      />
    </div>
  </div>
</template>

<script setup lang="ts"></script>

<style scoped lang="scss">
.not-found-page {
  background: radial-gradient(circle at 15% 20%, rgba(79, 70, 229, 0.08) 0%, transparent 40%),
              radial-gradient(circle at 85% 80%, rgba(14, 165, 233, 0.08) 0%, transparent 40%),
              #f8fafc;
}

.error-badge {
  width: 80px;
  height: 80px;
  border-radius: 24px;
}
</style>
