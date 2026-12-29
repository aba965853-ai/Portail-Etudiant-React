import type {
  BrowserNotificationPermission,
  RoomChangeNotificationPrefs,
  ScheduleSlot,
} from '../data/types';

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return window.Notification.permission || 'denied';
  }
}

function parseTimeToMinutes(value: string): number {
  const [hStr, mStr] = value.split(':');
  const h = Number.parseInt(hStr ?? '0', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isWithinQuietHours(
  quietHours: RoomChangeNotificationPrefs['quietHours'],
  now: Date = new Date(),
): boolean {
  if (!quietHours.enabled) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  const start = parseTimeToMinutes(quietHours.start);
  const end = parseTimeToMinutes(quietHours.end);

  if (start === end) return false;
  if (start < end) {
    return current >= start && current < end;
  }
  // Overnight window (e.g., 21:00 -> 07:00)
  return current >= start || current < end;
}

export function shouldNotifyForSlot(
  prefs: RoomChangeNotificationPrefs,
  slot: Pick<ScheduleSlot, 'courseCode' | 'group' | 'status'>,
  roomChanged: boolean,
): boolean {
  if (!prefs.enabled) return false;

  const typeMatches =
    (roomChanged && prefs.eventTypes.roomChange) ||
    (slot.status === 'Salle modifiée' && prefs.eventTypes.roomChange) ||
    (slot.status === 'Reporté' && prefs.eventTypes.postponed) ||
    (slot.status === 'Annulé' && prefs.eventTypes.cancelled) ||
    (slot.status === 'Maintenu' && prefs.eventTypes.maintained);

  if (!typeMatches) return false;

  if (prefs.scope === 'custom') {
    if (
      prefs.selectedCourses.length > 0 &&
      !prefs.selectedCourses.includes(slot.courseCode)
    ) {
      return false;
    }
    if (
      slot.group &&
      prefs.selectedGroups.length > 0 &&
      !prefs.selectedGroups.includes(slot.group)
    ) {
      return false;
    }
  }

  return true;
}

export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore autoplay restrictions
  }
}

export function triggerDeviceVibration(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([80, 40, 80]);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export function dispatchBrowserNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (window.Notification.permission !== 'granted') {
    return false;
  }
  try {
    new window.Notification(title, {
      body,
      tag: 'ugb-room-change',
    });
    return true;
  } catch {
    return false;
  }
}
