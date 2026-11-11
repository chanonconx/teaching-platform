import { defineBoot } from '#q-app/wrappers';
import { useSocketStore } from 'stores/socket';
import { useAuthStore } from 'stores/auth';
import { watch } from 'vue';

export default defineBoot(({ store }) => {
  const auth = useAuthStore(store);
  const socket = useSocketStore(store);
  watch(
    () => auth.accessToken,
    (token) => {
      if (token) socket.connect(token);
      else socket.disconnect();
    },
    { immediate: true },
  );
});
