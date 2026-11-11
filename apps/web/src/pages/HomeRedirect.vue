<template>
  <q-page class="flex flex-center"><q-spinner size="40px" color="primary" /></q-page>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'stores/auth';

const auth = useAuthStore();
const router = useRouter();
onMounted(() => {
  void router.replace(auth.isLoggedIn ? auth.homeRoute : '/login');
});
</script>
