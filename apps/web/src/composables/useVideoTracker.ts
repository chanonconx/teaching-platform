import { ref } from 'vue';
import type Player from 'video.js/dist/types/player';
import { videosApi } from 'src/api';
import type { Video, VideoProgress } from 'src/types';

export const SAVE_INTERVAL_SEC = 10;
export const SEEK_TOLERANCE_SEC = 2;

/**
 * ติดตามการดูคลิป:
 * - บันทึกตำแหน่งทุก 10 วิ, ตอน pause/ended/beforeunload/unmount
 * - forceComplete: ห้ามกรอเกิน maxPosition (+2 วิ)
 * - resumePolicy RESUME: เริ่มที่ lastPosition / RESTART_ON_EXIT: เรียก exit ตอนออก (server รีเซ็ตถ้ายังไม่จบ)
 */
export function useVideoTracker(video: Video, initial: VideoProgress | null) {
  const progress = ref<VideoProgress | null>(initial);
  const maxPosition = ref(initial?.maxPosition ?? 0);
  const blockedSeek = ref(0);
  let player: Player | null = null;
  let lastSavedAt = 0;
  let saving = false;
  let exited = false;

  async function save(force = false) {
    if (!player || saving) return;
    const now = Date.now();
    if (!force && now - lastSavedAt < SAVE_INTERVAL_SEC * 1000) return;
    const position = player.currentTime() ?? 0;
    const duration = player.duration() || video.durationSec || 0;
    if (!duration) return;
    saving = true;
    lastSavedAt = now;
    try {
      progress.value = await videosApi.saveProgress(video.id, { position, duration });
      maxPosition.value = Math.max(maxPosition.value, progress.value.maxPosition);
    } catch {
      /* 400 เมื่อกรอข้าม: ปล่อยให้ seek guard จัดการ */
    } finally {
      saving = false;
    }
  }

  function attach(p: Player) {
    player = p;
    p.one('loadedmetadata', () => {
      if (video.resumePolicy === 'RESUME' && initial && !initial.completed && initial.lastPosition > 1) {
        p.currentTime(initial.lastPosition);
      }
    });
    p.on('timeupdate', () => {
      const t = p.currentTime() ?? 0;
      if (video.forceComplete && !progress.value?.completed && t > maxPosition.value + SEEK_TOLERANCE_SEC) {
        // กันการกรอไปข้างหน้า (รวมกรณี seeking ที่ timeupdate มาก่อน)
        p.currentTime(maxPosition.value);
        blockedSeek.value++;
        return;
      }
      if (t > maxPosition.value) maxPosition.value = t;
      void save();
    });
    p.on('seeking', () => {
      const t = p.currentTime() ?? 0;
      if (video.forceComplete && !progress.value?.completed && t > maxPosition.value + SEEK_TOLERANCE_SEC) {
        p.currentTime(maxPosition.value);
        blockedSeek.value++;
      }
    });
    p.on('pause', () => void save(true));
    p.on('ended', () => void save(true));
  }

  async function exit() {
    if (exited) return;
    exited = true;
    await save(true);
    if (video.resumePolicy === 'RESTART_ON_EXIT') {
      try {
        const r = await videosApi.exit(video.id);
        if (r) progress.value = r;
      } catch {
        /* ignore */
      }
    }
  }

  const onUnload = () => {
    // ใช้ sendBeacon ไม่ได้เพราะต้องแนบ token → ยิง save แบบ best-effort
    void exit();
  };
  window.addEventListener('beforeunload', onUnload);
  window.addEventListener('pagehide', onUnload);

  /** เรียกจาก onBeforeUnmount ของหน้า (composable นี้ถูกสร้างหลัง await จึงลงทะเบียน hook เองไม่ได้) */
  async function dispose() {
    window.removeEventListener('beforeunload', onUnload);
    window.removeEventListener('pagehide', onUnload);
    await exit();
  }

  return { progress, maxPosition, blockedSeek, attach, save, exit, dispose };
}
