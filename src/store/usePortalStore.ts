import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_STATE,
  DAY_ABBR,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_THEME_SCHEDULE,
} from '../data/seed';
import type {
  Announcement,
  BrowserNotificationPermission,
  DelegateRequestStatus,
  DispatchedNotification,
  PortalState,
  RoomChangeNotificationPrefs,
  ScheduleSlot,
  SlotStatus,
  ThemeMode,
  ThemeSchedule,
  ToastMessage,
} from '../data/types';
import {
  dispatchBrowserNotification,
  getBrowserNotificationPermission,
  isWithinQuietHours,
  playNotificationChime,
  requestBrowserNotificationPermission,
  shouldNotifyForSlot,
  triggerDeviceVibration,
} from '../utils/pushNotifications';
import { evaluateThemeSchedule } from '../utils/sunSchedule';

const STORAGE_KEY = 'ugb_portail_admin_state_v1';
const CACHE_META_KEY = 'ugb_portail_cache_meta_v1';
const OFFLINE_CACHE_NAME = 'ugb-portail-offline-v1';

interface CacheMeta {
  lastSyncedAt: string;
  pendingChanges: number;
}

function loadInitialState(): PortalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PortalState> & { darkMode?: boolean };
    let themeMode: ThemeMode = 'system';
    if (
      parsed.themeMode === 'system' ||
      parsed.themeMode === 'light' ||
      parsed.themeMode === 'dark' ||
      parsed.themeMode === 'schedule'
    ) {
      themeMode = parsed.themeMode;
    } else if (typeof parsed.darkMode === 'boolean' && parsed.darkMode) {
      themeMode = 'dark';
    }
    return {
      slots: Array.isArray(parsed.slots) ? parsed.slots : INITIAL_STATE.slots,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : INITIAL_STATE.announcements,
      delegates: Array.isArray(parsed.delegates)
        ? parsed.delegates
        : INITIAL_STATE.delegates,
      grades: Array.isArray(parsed.grades) ? parsed.grades : INITIAL_STATE.grades,
      themeMode,
      themeSchedule: {
        ...DEFAULT_THEME_SCHEDULE,
        ...(parsed.themeSchedule ?? {}),
      },
      highContrast: Boolean(parsed.highContrast),
      statusPatterns: Boolean(parsed.statusPatterns),
      notificationPrefs: {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...(parsed.notificationPrefs ?? {}),
        channels: {
          ...DEFAULT_NOTIFICATION_PREFS.channels,
          ...(parsed.notificationPrefs?.channels ?? {}),
        },
        eventTypes: {
          ...DEFAULT_NOTIFICATION_PREFS.eventTypes,
          ...(parsed.notificationPrefs?.eventTypes ?? {}),
        },
        quietHours: {
          ...DEFAULT_NOTIFICATION_PREFS.quietHours,
          ...(parsed.notificationPrefs?.quietHours ?? {}),
        },
      },
      notificationHistory: Array.isArray(parsed.notificationHistory)
        ? parsed.notificationHistory
        : INITIAL_STATE.notificationHistory,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function loadInitialCacheMeta(): CacheMeta {
  try {
    const raw = window.localStorage.getItem(CACHE_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CacheMeta>;
      if (typeof parsed.lastSyncedAt === 'string') {
        return {
          lastSyncedAt: parsed.lastSyncedAt,
          pendingChanges:
            typeof parsed.pendingChanges === 'number' ? parsed.pendingChanges : 0,
        };
      }
    }
  } catch {
    // Fallback to current timestamp
  }
  return {
    lastSyncedAt: new Date().toISOString(),
    pendingChanges: 0,
  };
}

async function writeOfflineCacheSnapshots(state: PortalState, syncedAt: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(OFFLINE_CACHE_NAME);
    const headers = { 'Content-Type': 'application/json; charset=utf-8' };
    await Promise.all([
      cache.put(
        '/offline-cache/emploi-du-temps.json',
        new Response(JSON.stringify({ syncedAt, slots: state.slots }), { headers }),
      ),
      cache.put(
        '/offline-cache/notes.json',
        new Response(JSON.stringify({ syncedAt, grades: state.grades }), { headers }),
      ),
    ]);
  } catch {
    // Cache API may be unavailable in restricted contexts; localStorage remains active
  }
}

export function usePortalStore() {
  const [state, setState] = useState<PortalState>(() => loadInitialState());
  const [cacheMeta, setCacheMeta] = useState<CacheMeta>(() => loadInitialCacheMeta());
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [scheduleNow, setScheduleNow] = useState<Date>(() => new Date());
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getBrowserNotificationPermission());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isOnline = browserOnline && !simulatedOffline;
  const evaluatedThemeSchedule = useMemo(
    () => evaluateThemeSchedule(state.themeSchedule, scheduleNow),
    [state.themeSchedule, scheduleNow],
  );
  const isDark =
    state.themeMode === 'dark' ||
    (state.themeMode === 'system' && systemPrefersDark) ||
    (state.themeMode === 'schedule' && evaluatedThemeSchedule.isDark);

  // Keep scheduled theme clock fresh every 30s and when returning to the tab
  useEffect(() => {
    if (state.themeMode !== 'schedule') return;
    setScheduleNow(new Date());
    const intervalId = window.setInterval(() => {
      setScheduleNow(new Date());
    }, 30000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setScheduleNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [state.themeMode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Persist portal state into localStorage and Cache API snapshot
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing contexts
    }
    void writeOfflineCacheSnapshots(state, cacheMeta.lastSyncedAt);
  }, [state, cacheMeta.lastSyncedAt]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CACHE_META_KEY, JSON.stringify(cacheMeta));
    } catch {
      // Ignore quota errors
    }
  }, [cacheMeta]);

  // Listen to OS color scheme changes in real time
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => {
      mq.removeEventListener('change', handleChange);
    };
  }, []);

  // Apply resolved dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Apply high-contrast and status-pattern accessibility classes on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', state.highContrast);
  }, [state.highContrast]);

  useEffect(() => {
    document.documentElement.classList.toggle('status-patterns', state.statusPatterns);
  }, [state.statusPatterns]);

  // Listen to real browser connectivity changes
  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      setCacheMeta((prev) => ({
        lastSyncedAt: new Date().toISOString(),
        pendingChanges: 0,
      }));
      pushToast({
        title: 'Connexion rétablie',
        description: 'Emploi du temps et notes synchronisés dans le cache local.',
        tone: 'success',
      });
    };

    const handleOffline = () => {
      setBrowserOnline(false);
      pushToast({
        title: 'Mode hors ligne activé',
        description:
          'Vos créneaux et vos notes restent consultables depuis le cache local.',
        tone: 'warning',
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pushToast]);

  const recordDataMutation = useCallback(() => {
    if (browserOnline && !simulatedOffline) {
      setCacheMeta({
        lastSyncedAt: new Date().toISOString(),
        pendingChanges: 0,
      });
    } else {
      setCacheMeta((prev) => ({
        ...prev,
        pendingChanges: prev.pendingChanges + 1,
      }));
    }
  }, [browserOnline, simulatedOffline]);

  const syncNow = useCallback(() => {
    if (isSyncing) return;
    if (!isOnline) {
      pushToast({
        title: 'Synchronisation impossible hors ligne',
        description:
          'Les données affichées proviennent du cache local. Reconnectez-vous pour synchroniser.',
        tone: 'warning',
      });
      return;
    }
    setIsSyncing(true);
    window.setTimeout(() => {
      const nowIso = new Date().toISOString();
      void writeOfflineCacheSnapshots(state, nowIso);
      setCacheMeta({
        lastSyncedAt: nowIso,
        pendingChanges: 0,
      });
      setIsSyncing(false);
      pushToast({
        title: 'Cache local synchronisé',
        description: `${state.slots.length} créneaux et ${state.grades.length} notes prêts hors ligne.`,
        tone: 'success',
      });
    }, 550);
  }, [isOnline, isSyncing, state, pushToast]);

  const toggleSimulatedOffline = useCallback(() => {
    setSimulatedOffline((prev) => {
      const next = !prev;
      if (next) {
        pushToast({
          title: 'Simulation hors ligne activée',
          description:
            'Consultation de l’emploi du temps et des notes via le cache local.',
          tone: 'warning',
        });
      } else if (browserOnline) {
        setCacheMeta({
          lastSyncedAt: new Date().toISOString(),
          pendingChanges: 0,
        });
        pushToast({
          title: 'Retour en ligne',
          description: 'Les modifications locales en attente ont été synchronisées.',
          tone: 'success',
        });
      }
      return next;
    });
  }, [browserOnline, pushToast]);

  const cacheSizeKb = useMemo(() => {
    try {
      const bytes = new Blob([JSON.stringify(state)]).size;
      return Math.max(0.1, Math.round((bytes / 1024) * 10) / 10);
    } catch {
      return 0;
    }
  }, [state]);

  const upsertSlotAndNotify = useCallback(
    (slotInput: Omit<ScheduleSlot, 'id' | 'updatedAt'>, existingId?: string) => {
      const timestampLabel = `À l'instant • ${new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const slotId = existingId || `slot-${Date.now()}`;
      const previousExisting = existingId
        ? state.slots.find((s) => s.id === existingId)
        : undefined;
      const roomActuallyChanged = Boolean(
        previousExisting && previousExisting.room.trim() !== slotInput.room.trim(),
      );
      const effectivePreviousRoom =
        (slotInput.status === 'Salle modifiée' || roomActuallyChanged) &&
        previousExisting &&
        previousExisting.room !== slotInput.room
          ? previousExisting.room
          : previousExisting?.previousRoom;

      const statusPhrase: Record<SlotStatus, string> = {
        Maintenu: 'Confirmé / Maintenu',
        'Salle modifiée': 'Changement de salle',
        Reporté: 'Séance reportée',
        Annulé: 'Séance annulée',
      };

      const notifTitle = `${statusPhrase[slotInput.status]} : ${slotInput.type} ${slotInput.courseCode}${
        slotInput.group ? ` (${slotInput.group})` : ''
      }`;
      const notifBody = `${DAY_ABBR[slotInput.day]} • ${slotInput.timeRange} — ${slotInput.room}${
        effectivePreviousRoom ? ` (au lieu de ${effectivePreviousRoom})` : ''
      }. ${slotInput.note ? slotInput.note : `Enseignant : ${slotInput.professor}.`}`;

      const prefs = state.notificationPrefs;
      const shouldDispatch = shouldNotifyForSlot(prefs, slotInput, roomActuallyChanged);
      const quietActive = isWithinQuietHours(prefs.quietHours);

      let dispatchedEntry: DispatchedNotification | null = null;
      let dispatchedViaBrowser = false;

      if (shouldDispatch) {
        const isUrgent = slotInput.status !== 'Maintenu' || roomActuallyChanged;
        if (quietActive) {
          dispatchedEntry = {
            id: `notif-${Date.now()}`,
            slotId,
            kind: 'schedule',
            courseCode: slotInput.courseCode,
            title: notifTitle,
            body: notifBody,
            status: slotInput.status,
            urgent: isUrgent,
            read: false,
            channel: 'Différée (heures calmes)',
            sentAt: timestampLabel,
          };
        } else {
          if (prefs.channels.browserPush && notificationPermission === 'granted') {
            dispatchedViaBrowser = dispatchBrowserNotification(notifTitle, notifBody);
          }
          if (prefs.channels.sound) {
            playNotificationChime();
          }
          if (prefs.channels.vibration) {
            triggerDeviceVibration();
          }
          dispatchedEntry = {
            id: `notif-${Date.now()}`,
            slotId,
            kind: 'schedule',
            courseCode: slotInput.courseCode,
            title: notifTitle,
            body: notifBody,
            status: slotInput.status,
            urgent: isUrgent,
            read: false,
            channel: dispatchedViaBrowser ? 'Navigateur + App' : 'App en direct',
            sentAt: timestampLabel,
          };
        }
      }

      let savedSlot: ScheduleSlot | null = null;

      setState((prev) => {
        const previous = existingId
          ? prev.slots.find((s) => s.id === existingId)
          : undefined;

        const previousRoom =
          (slotInput.status === 'Salle modifiée' ||
            (previous && previous.room !== slotInput.room)) &&
          previous &&
          previous.room !== slotInput.room
            ? previous.room
            : previous?.previousRoom;

        const nextSlot: ScheduleSlot = {
          ...slotInput,
          id: slotId,
          previousRoom:
            slotInput.status === 'Salle modifiée' ? previousRoom : undefined,
          updatedAt: timestampLabel,
        };
        savedSlot = nextSlot;

        const nextSlots = existingId
          ? prev.slots.map((s) => (s.id === existingId ? nextSlot : s))
          : [nextSlot, ...prev.slots];

        const newAnnouncement: Announcement = {
          id: `ann-${Date.now()}`,
          title: notifTitle,
          body: `${nextSlot.courseTitle} (${DAY_ABBR[nextSlot.day]} • ${nextSlot.timeRange}) — ${nextSlot.room}${
            nextSlot.previousRoom ? ` (au lieu de ${nextSlot.previousRoom})` : ''
          }. ${nextSlot.note ? nextSlot.note : `Enseignant : ${nextSlot.professor}.`}`,
          category: 'Horaire',
          author: 'Scolarité UFR SAT',
          date: timestampLabel,
          status: 'published',
          unread: true,
          priority: nextSlot.status === 'Maintenu' ? 'normal' : 'urgent',
          sourceSlotId: nextSlot.id,
        };

        return {
          ...prev,
          slots: nextSlots,
          announcements: [newAnnouncement, ...prev.announcements],
          notificationHistory: dispatchedEntry
            ? [dispatchedEntry, ...prev.notificationHistory].slice(0, 20)
            : prev.notificationHistory,
        };
      });

      recordDataMutation();

      if (shouldDispatch && !quietActive && prefs.channels.inAppBanner) {
        pushToast({
          title: notifTitle,
          description: `${slotInput.room}${
            effectivePreviousRoom ? ` (au lieu de ${effectivePreviousRoom})` : ''
          } — ${
            dispatchedViaBrowser
              ? 'Alerte push envoyée au navigateur.'
              : isOnline
                ? 'Alerte temps réel diffusée.'
                : 'Enregistrée dans le cache local.'
          }`,
          tone:
            slotInput.status === 'Annulé' ||
            slotInput.status === 'Salle modifiée' ||
            !isOnline
              ? 'warning'
              : 'success',
        });
      } else {
        pushToast({
          title: existingId ? 'Créneau mis à jour' : 'Nouveau créneau planifié',
          description: `${slotInput.courseCode} (${DAY_ABBR[slotInput.day]} • ${slotInput.timeRange}) — ${
            shouldDispatch && quietActive
              ? 'Alerte différée (heures calmes actives).'
              : !prefs.enabled
                ? 'Notifications push désactivées.'
                : isOnline
                  ? 'Planning actualisé.'
                  : 'Enregistré dans le cache local (en attente de synchro).'
          }`,
          tone: slotInput.status === 'Annulé' || !isOnline ? 'warning' : 'success',
        });
      }

      return savedSlot;
    },
    [
      state.slots,
      state.notificationPrefs,
      notificationPermission,
      pushToast,
      recordDataMutation,
      isOnline,
    ],
  );

  const deleteSlot = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        slots: prev.slots.filter((s) => s.id !== id),
      }));
      recordDataMutation();
      pushToast({
        title: 'Créneau retiré',
        description: isOnline
          ? 'Le créneau a été supprimé du planning hebdomadaire.'
          : 'Suppression enregistrée localement (en attente de synchro).',
        tone: 'info',
      });
    },
    [pushToast, recordDataMutation, isOnline],
  );

  const markAnnouncementRead = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.announcements.find((a) => a.id === id);
      return {
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, unread: false } : a,
        ),
        notificationHistory: prev.notificationHistory.map((n) =>
          n.announcementId === id || (target?.sourceSlotId && n.slotId === target.sourceSlotId)
            ? { ...n, read: true }
            : n,
        ),
      };
    });
  }, []);

  const markAllAnnouncementsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => ({ ...a, unread: false })),
      notificationHistory: prev.notificationHistory.map((n) => ({ ...n, read: true })),
    }));
    pushToast({
      title: 'Annonces et alertes marquées comme lues',
      tone: 'info',
    });
  }, [pushToast]);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.notificationHistory.find((n) => n.id === id);
      return {
        ...prev,
        notificationHistory: prev.notificationHistory.map((n) =>
          n.id === id ? { ...n, read: true } : n,
        ),
        announcements: prev.announcements.map((a) => {
          if (target?.announcementId && a.id === target.announcementId) {
            return { ...a, unread: false };
          }
          if (target?.slotId && a.sourceSlotId === target.slotId) {
            return { ...a, unread: false };
          }
          return a;
        }),
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notificationHistory: prev.notificationHistory.map((n) => ({ ...n, read: true })),
      announcements: prev.announcements.map((a) =>
        a.priority === 'urgent' ? { ...a, unread: false } : a,
      ),
    }));
    pushToast({
      title: 'Toutes les alertes urgentes sont lues',
      tone: 'info',
    });
  }, [pushToast]);

  const submitAnnouncement = useCallback(
    (
      payload: Pick<Announcement, 'title' | 'body' | 'category' | 'author'> & {
        publishNow?: boolean;
        priority?: 'normal' | 'urgent';
      },
    ) => {
      const now = `À l'instant • ${new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
      const isUrgent = payload.priority === 'urgent';
      const annId = `ann-${Date.now()}`;
      const newAnn: Announcement = {
        id: annId,
        title: payload.title,
        body: payload.body,
        category: payload.category,
        author: payload.author,
        date: now,
        status: payload.publishNow ? 'published' : 'pending',
        unread: Boolean(payload.publishNow),
        priority: isUrgent ? 'urgent' : 'normal',
      };

      let urgentEntry: DispatchedNotification | null = null;
      if (payload.publishNow && isUrgent) {
        const prefs = state.notificationPrefs;
        const quietActive = isWithinQuietHours(prefs.quietHours);
        let browserSent = false;
        if (prefs.enabled && !quietActive) {
          if (prefs.channels.browserPush && notificationPermission === 'granted') {
            browserSent = dispatchBrowserNotification(
              `Urgent (${payload.category}) : ${payload.title}`,
              payload.body,
            );
          }
          if (prefs.channels.sound) {
            playNotificationChime();
          }
          if (prefs.channels.vibration) {
            triggerDeviceVibration();
          }
        }
        urgentEntry = {
          id: `notif-ann-${Date.now()}`,
          announcementId: annId,
          kind: 'announcement',
          courseCode: payload.category.toUpperCase(),
          title: `Urgent : ${payload.title}`,
          body: `${payload.author} — ${payload.body}`,
          status: 'Salle modifiée',
          urgent: true,
          read: false,
          channel: quietActive
            ? 'Différée (heures calmes)'
            : browserSent
              ? 'Navigateur + App'
              : 'App en direct',
          sentAt: now,
        };
      }

      setState((prev) => ({
        ...prev,
        announcements: [newAnn, ...prev.announcements],
        notificationHistory: urgentEntry
          ? [urgentEntry, ...prev.notificationHistory].slice(0, 20)
          : prev.notificationHistory,
      }));
      recordDataMutation();
      pushToast({
        title: payload.publishNow
          ? isUrgent
            ? 'Alerte urgente publiée et notifiée'
            : 'Annonce publiée'
          : 'Annonce soumise à modération',
        description: payload.title,
        tone: isUrgent && payload.publishNow ? 'warning' : 'success',
      });
    },
    [
      state.notificationPrefs,
      notificationPermission,
      pushToast,
      recordDataMutation,
    ],
  );

  const moderateAnnouncement = useCallback(
    (id: string, decision: 'published' | 'rejected') => {
      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id
            ? { ...a, status: decision, unread: decision === 'published' }
            : a,
        ),
      }));
      recordDataMutation();
      pushToast({
        title:
          decision === 'published' ? 'Annonce publiée aux étudiants' : 'Annonce refusée',
        tone: decision === 'published' ? 'success' : 'warning',
      });
    },
    [pushToast, recordDataMutation],
  );

  const updateDelegateStatus = useCallback(
    (id: string, status: DelegateRequestStatus) => {
      setState((prev) => ({
        ...prev,
        delegates: prev.delegates.map((d) => (d.id === id ? { ...d, status } : d)),
      }));
      recordDataMutation();
      pushToast({
        title: `Statut mis à jour : ${status}`,
        tone: status === 'Validé' ? 'success' : status === 'Refusé' ? 'warning' : 'info',
      });
    },
    [pushToast, recordDataMutation],
  );

  const updateGrade = useCallback(
    (id: string, cc: number, exam: number, published: boolean) => {
      setState((prev) => ({
        ...prev,
        grades: prev.grades.map((g) =>
          g.id === id ? { ...g, cc, exam, published } : g,
        ),
      }));
      recordDataMutation();
      pushToast({
        title: published ? 'Note enregistrée et publiée' : 'Brouillon de note sauvegardé',
        description: !isOnline
          ? 'Sauvegardée dans le cache local (en attente de synchro).'
          : undefined,
        tone: !isOnline ? 'warning' : 'success',
      });
    },
    [pushToast, recordDataMutation, isOnline],
  );

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      setState((prev) => ({ ...prev, themeMode: mode }));
      const label =
        mode === 'system'
          ? 'Automatique (système)'
          : mode === 'dark'
            ? 'Thème sombre'
            : mode === 'schedule'
              ? 'Programmation horaire (coucher du soleil)'
              : 'Thème clair';
      pushToast({
        title: `Apparence : ${label}`,
        tone: 'info',
      });
    },
    [pushToast],
  );

  const updateThemeSchedule = useCallback((patch: Partial<ThemeSchedule>) => {
    setState((prev) => ({
      ...prev,
      themeSchedule: {
        ...prev.themeSchedule,
        ...patch,
      },
    }));
    setScheduleNow(new Date());
  }, []);

  const toggleHighContrast = useCallback(() => {
    setState((prev) => {
      const next = !prev.highContrast;
      pushToast({
        title: next
          ? 'Mode contraste élevé activé'
          : 'Mode contraste élevé désactivé',
        tone: 'info',
      });
      return { ...prev, highContrast: next };
    });
  }, [pushToast]);

  const toggleStatusPatterns = useCallback(() => {
    setState((prev) => {
      const next = !prev.statusPatterns;
      pushToast({
        title: next
          ? 'Motifs texturés de statut activés'
          : 'Motifs texturés de statut désactivés',
        tone: 'info',
      });
      return { ...prev, statusPatterns: next };
    });
  }, [pushToast]);

  const updateNotificationPrefs = useCallback(
    (
      patch: Partial<
        Omit<RoomChangeNotificationPrefs, 'channels' | 'eventTypes' | 'quietHours'>
      > & {
        channels?: Partial<RoomChangeNotificationPrefs['channels']>;
        eventTypes?: Partial<RoomChangeNotificationPrefs['eventTypes']>;
        quietHours?: Partial<RoomChangeNotificationPrefs['quietHours']>;
      },
    ) => {
      setState((prev) => ({
        ...prev,
        notificationPrefs: {
          ...prev.notificationPrefs,
          ...patch,
          channels: {
            ...prev.notificationPrefs.channels,
            ...(patch.channels ?? {}),
          },
          eventTypes: {
            ...prev.notificationPrefs.eventTypes,
            ...(patch.eventTypes ?? {}),
          },
          quietHours: {
            ...prev.notificationPrefs.quietHours,
            ...(patch.quietHours ?? {}),
          },
        },
      }));
    },
    [],
  );

  const requestNotificationPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      setState((prev) => ({
        ...prev,
        notificationPrefs: {
          ...prev.notificationPrefs,
          enabled: true,
          channels: { ...prev.notificationPrefs.channels, browserPush: true },
        },
      }));
      pushToast({
        title: 'Notifications navigateur autorisées',
        description: 'Vous recevrez les changements de salle en temps réel.',
        tone: 'success',
      });
    } else if (result === 'denied') {
      pushToast({
        title: 'Notifications navigateur bloquées',
        description:
          'Autorisez les notifications dans les réglages de votre navigateur. Les bannières internes restent actives.',
        tone: 'warning',
      });
    } else if (result === 'unsupported') {
      pushToast({
        title: 'API Notification non disponible',
        description:
          'Ce navigateur ou contexte ne supporte pas les notifications push natives.',
        tone: 'info',
      });
    }
    return result;
  }, [pushToast]);

  const sendTestRoomNotification = useCallback(() => {
    const prefs = state.notificationPrefs;
    const timestampLabel = `À l'instant • ${new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const title = 'Test : Changement de salle • TD INF-201 (Gr. 2)';
    const body =
      'Mar • 10:30 - 12:30 — Salle TD-14 (au lieu de TD-08). Maintenance électrique.';

    let browserSent = false;
    if (prefs.channels.browserPush && notificationPermission === 'granted') {
      browserSent = dispatchBrowserNotification(title, body);
    }
    if (prefs.channels.sound) {
      playNotificationChime();
    }
    if (prefs.channels.vibration) {
      triggerDeviceVibration();
    }

    const testEntry: DispatchedNotification = {
      id: `notif-test-${Date.now()}`,
      kind: 'test',
      courseCode: 'INF-201',
      title,
      body,
      status: 'Salle modifiée',
      urgent: true,
      read: false,
      channel: browserSent ? 'Navigateur + App' : 'Test',
      sentAt: timestampLabel,
    };

    setState((prev) => ({
      ...prev,
      notificationHistory: [testEntry, ...prev.notificationHistory].slice(0, 20),
    }));

    pushToast({
      title,
      description: browserSent
        ? 'Notification de test envoyée au navigateur et dans le portail.'
        : 'Alerte de test affichée dans le portail (notifications navigateur non autorisées).',
      tone: 'warning',
    });
  }, [state.notificationPrefs, notificationPermission, pushToast]);

  const clearNotificationHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notificationHistory: [],
    }));
    pushToast({
      title: 'Historique des alertes effacé',
      tone: 'info',
    });
  }, [pushToast]);

  const resetDemoData = useCallback(() => {
    setState((prev) => ({
      ...INITIAL_STATE,
      themeMode: prev.themeMode,
      themeSchedule: prev.themeSchedule,
      highContrast: prev.highContrast,
      statusPatterns: prev.statusPatterns,
      notificationPrefs: prev.notificationPrefs,
    }));
    setCacheMeta({
      lastSyncedAt: new Date().toISOString(),
      pendingChanges: 0,
    });
    pushToast({
      title: 'Données réinitialisées',
      description: 'Le jeu de données UGB initial a été restauré.',
      tone: 'info',
    });
  }, [pushToast]);

  const unreadCount = state.announcements.filter(
    (a) => a.status === 'published' && a.unread,
  ).length;

  const urgentUnreadCount = useMemo(() => {
    const linkedAnnIds = new Set(
      state.notificationHistory
        .map((n) => n.announcementId)
        .filter((v): v is string => Boolean(v)),
    );
    const linkedSlotIds = new Set(
      state.notificationHistory
        .map((n) => n.slotId)
        .filter((v): v is string => Boolean(v)),
    );
    const unreadNotifs = state.notificationHistory.filter(
      (n) => !n.read && (n.urgent || n.status !== 'Maintenu' || n.kind === 'announcement'),
    ).length;
    const unlinkedUrgentAnnouncements = state.announcements.filter(
      (a) =>
        a.status === 'published' &&
        a.priority === 'urgent' &&
        a.unread &&
        !linkedAnnIds.has(a.id) &&
        !(a.sourceSlotId && linkedSlotIds.has(a.sourceSlotId)),
    ).length;
    return unreadNotifs + unlinkedUrgentAnnouncements;
  }, [state.notificationHistory, state.announcements]);

  return {
    state,
    toasts,
    unreadCount,
    urgentUnreadCount,
    systemPrefersDark,
    isDark,
    evaluatedThemeSchedule,
    syncStatus: {
      isOnline,
      browserOnline,
      simulatedOffline,
      isSyncing,
      lastSyncedAt: cacheMeta.lastSyncedAt,
      pendingChanges: cacheMeta.pendingChanges,
      cacheSizeKb,
      cachedSlotsCount: state.slots.length,
      cachedGradesCount: state.grades.length,
    },
    syncNow,
    toggleSimulatedOffline,
    dismissToast,
    pushToast,
    upsertSlotAndNotify,
    deleteSlot,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    markNotificationRead,
    markAllNotificationsRead,
    submitAnnouncement,
    moderateAnnouncement,
    updateDelegateStatus,
    updateGrade,
    setThemeMode,
    updateThemeSchedule,
    toggleHighContrast,
    toggleStatusPatterns,
    notificationPermission,
    updateNotificationPrefs,
    requestNotificationPermission,
    sendTestRoomNotification,
    clearNotificationHistory,
    resetDemoData,
  };
}
