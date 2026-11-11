import { onBeforeUnmount, onMounted, ref } from 'vue';
import { examsApi } from 'src/api';
import { useSocketStore } from 'stores/socket';
import type { TeacherDecision, ViolationType } from 'src/types';

export interface ExamGuardOptions {
  attemptId: string;
  enabled: boolean;
  heartbeatSec: number;
  onLocked: (p: { attemptId: string; violationId?: string; type?: ViolationType }) => void;
  onDecision: (p: { attemptId: string; decision: TeacherDecision; note?: string | null; newAttemptId?: string }) => void;
  onFinished?: (p: { attemptId: string; status: string }) => void;
}

/**
 * ระบบป้องกันการออกจากหน้าสอบ (ฝั่ง client)
 * - visibilitychange(hidden) + window.blur → debounce 500ms → exam:violation (socket) + fallback REST
 * - visible / focus → exam:returned
 * - heartbeat ทุก heartbeatSec วิ (socket, fallback REST)
 * - beforeunload → เตือน
 */
export function useExamGuard(opts: ExamGuardOptions) {
  const socket = useSocketStore();
  const away = ref(false);
  let debounce: ReturnType<typeof setTimeout> | undefined;
  let hb: ReturnType<typeof setInterval> | undefined;
  const offs: (() => void)[] = [];

  function emitOrRest(event: string, payload: any, rest: () => Promise<unknown>) {
    if (socket.connected && socket.socket) {
      let acked = false;
      socket.socket.timeout(1500).emit(event, payload, (err: unknown) => {
        acked = !err;
        if (err) void rest().catch(() => undefined);
      });
      setTimeout(() => {
        if (!acked) void rest().catch(() => undefined);
      }, 1600);
    } else {
      void rest().catch(() => undefined);
    }
  }

  function reportViolation(type: ViolationType) {
    if (!opts.enabled || away.value) return;
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => {
      // ตรวจอีกครั้งตอน debounce จบว่ายังอยู่นอกหน้าจริง
      if (document.visibilityState === 'visible' && document.hasFocus()) return;
      away.value = true;
      emitOrRest('exam:violation', { attemptId: opts.attemptId, type }, () => examsApi.violation(opts.attemptId, type));
    }, 500);
  }

  function reportReturned() {
    if (!opts.enabled || !away.value) return;
    away.value = false;
    emitOrRest('exam:returned', { attemptId: opts.attemptId }, () => examsApi.returned(opts.attemptId));
  }

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') reportViolation('TAB_HIDDEN');
    else reportReturned();
  };
  const onBlur = () => reportViolation('WINDOW_BLUR');
  const onFocus = () => reportReturned();
  const onBeforeUnload = (e: BeforeUnloadEvent) => {
    e.preventDefault();
    e.returnValue = '';
  };

  function heartbeat() {
    emitOrRest('exam:heartbeat', { attemptId: opts.attemptId }, () => examsApi.heartbeat(opts.attemptId));
  }

  onMounted(() => {
    socket.emit('exam:join', { attemptId: opts.attemptId });
    offs.push(socket.on('exam:locked', (p) => p.attemptId === opts.attemptId && opts.onLocked(p)));
    offs.push(socket.on('exam:decision', (p) => p.attemptId === opts.attemptId && opts.onDecision(p)));
    offs.push(socket.on('exam:finished', (p) => p.attemptId === opts.attemptId && opts.onFinished?.(p)));
    offs.push(socket.on('connect', () => socket.emit('exam:join', { attemptId: opts.attemptId })));
    if (opts.enabled) {
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('blur', onBlur);
      window.addEventListener('focus', onFocus);
      window.addEventListener('beforeunload', onBeforeUnload);
    }
    heartbeat();
    hb = setInterval(heartbeat, Math.max(2, opts.heartbeatSec) * 1000);
  });

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('beforeunload', onBeforeUnload);
    if (hb) clearInterval(hb);
    if (debounce) clearTimeout(debounce);
    offs.forEach((f) => f());
  });

  return { away, stop: () => { if (hb) clearInterval(hb); window.removeEventListener('beforeunload', onBeforeUnload); } };
}
