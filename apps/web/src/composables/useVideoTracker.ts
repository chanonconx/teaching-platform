import { ref } from 'vue';
import type Player from 'video.js/dist/types/player';
import { videosApi } from 'src/api';
import type { Video, VideoProgress } from 'src/types';

export const SAVE_INTERVAL_SEC = 10;
export const SEEK_TOLERANCE_SEC = 2;

export interface PlayerAdapter {
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (positionSec: number) => void;
  destroy?: () => void;
}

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
  let adapter: PlayerAdapter | null = null;
  let ytTimer: any = null;
  let lastSavedAt = 0;
  let saving = false;
  let exited = false;

  function getCurrentTime(): number {
    if (adapter) return adapter.getCurrentTime();
    if (player) return player.currentTime() ?? 0;
    return 0;
  }

  function getDuration(): number {
    if (adapter) return adapter.getDuration() || video.durationSec || 0;
    if (player) return player.duration() || video.durationSec || 0;
    return video.durationSec || 0;
  }

  function seekTo(pos: number) {
    if (adapter) adapter.seekTo(pos);
    else if (player) player.currentTime(pos);
  }

  async function save(force = false) {
    if ((!player && !adapter) || saving) return;
    const now = Date.now();
    if (!force && now - lastSavedAt < SAVE_INTERVAL_SEC * 1000) return;
    const position = getCurrentTime();
    const duration = getDuration();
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

  function checkProgressAndGuard(t: number) {
    if (video.forceComplete && !progress.value?.completed && t > maxPosition.value + SEEK_TOLERANCE_SEC) {
      seekTo(maxPosition.value);
      blockedSeek.value++;
      return;
    }
    if (t > maxPosition.value) maxPosition.value = t;
    void save();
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
      checkProgressAndGuard(t);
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

  function attachAdapter(customAdapter: PlayerAdapter) {
    adapter = customAdapter;
    if (video.resumePolicy === 'RESUME' && initial && !initial.completed && initial.lastPosition > 1) {
      customAdapter.seekTo(initial.lastPosition);
    }
  }

  function attachYouTube(ytPlayer: any) {
    adapter = {
      getCurrentTime: () => (typeof ytPlayer.getCurrentTime === 'function' ? ytPlayer.getCurrentTime() : 0),
      getDuration: () => (typeof ytPlayer.getDuration === 'function' ? ytPlayer.getDuration() : 0),
      seekTo: (pos: number) => {
        if (typeof ytPlayer.seekTo === 'function') ytPlayer.seekTo(pos, true);
      },
      destroy: () => {
        if (ytTimer) clearInterval(ytTimer);
        try {
          if (typeof ytPlayer.destroy === 'function') ytPlayer.destroy();
        } catch {
          /* ignore */
        }
      },
    };

    if (video.resumePolicy === 'RESUME' && initial && !initial.completed && initial.lastPosition > 1) {
      ytPlayer.seekTo(initial.lastPosition, true);
    }

    // Polling timeupdate while playing
    const poll = () => {
      if (ytTimer) clearInterval(ytTimer);
      ytTimer = setInterval(() => {
        try {
          const t = ytPlayer.getCurrentTime() ?? 0;
          checkProgressAndGuard(t);
        } catch {
          /* ignore */
        }
      }, 500);
    };

    const stopPoll = () => {
      if (ytTimer) {
        clearInterval(ytTimer);
        ytTimer = null;
      }
    };

    return {
      onStateChange: (state: number) => {
        // YT.PlayerState: PLAYING = 1, PAUSED = 2, ENDED = 0
        if (state === 1) {
          poll();
        } else if (state === 2) {
          stopPoll();
          void save(true);
        } else if (state === 0) {
          stopPoll();
          void save(true);
        }
      },
      stop: stopPoll,
    };
  }

  async function exit() {
    if (exited) return;
    exited = true;
    if (ytTimer) {
      clearInterval(ytTimer);
      ytTimer = null;
    }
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
    if (ytTimer) {
      clearInterval(ytTimer);
      ytTimer = null;
    }
    if (adapter?.destroy) adapter.destroy();
    await exit();
  }

  return { progress, maxPosition, blockedSeek, attach, attachAdapter, attachYouTube, save, exit, dispose };
}
