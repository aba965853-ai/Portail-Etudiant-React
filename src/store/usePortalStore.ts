import { useCallback, useEffect, useState } from 'react';
import { INITIAL_STATE, DAY_ABBR } from '../data/seed';
import type {
  Announcement,
  DelegateRequestStatus,
  PortalState,
  ScheduleSlot,
  SlotStatus,
  ToastMessage,
} from '../data/types';

const STORAGE_KEY = 'ugb_portail_admin_state_v1';

function loadInitialState(): PortalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    return {
      slots: Array.isArray(parsed.slots) ? parsed.slots : INITIAL_STATE.slots,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : INITIAL_STATE.announcements,
      delegates: Array.isArray(parsed.delegates)
        ? parsed.delegates
        : INITIAL_STATE.delegates,
      grades: Array.isArray(parsed.grades) ? parsed.grades : INITIAL_STATE.grades,
      darkMode: Boolean(parsed.darkMode),
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function usePortalStore() {
  const [state, setState] = useState<PortalState>(() => loadInitialState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing contexts
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const upsertSlotAndNotify = useCallback(
    (slotInput: Omit<ScheduleSlot, 'id' | 'updatedAt'>, existingId?: string) => {
      const timestampLabel = `À l'instant • ${new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const slotId = existingId || `slot-${Date.now()}`;
      let savedSlot: ScheduleSlot | null = null;

      setState((prev) => {
        const previous = existingId
          ? prev.slots.find((s) => s.id === existingId)
          : undefined;

        const previousRoom =
          slotInput.status === 'Salle modifiée' && previous && previous.room !== slotInput.room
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

        const statusPhrase: Record<SlotStatus, string> = {
          Maintenu: 'Confirmé / Maintenu',
          'Salle modifiée': 'Changement de salle',
          Reporté: 'Séance reportée',
          Annulé: 'Séance annulée',
        };

        const newAnnouncement: Announcement = {
          id: `ann-${Date.now()}`,
          title: `${statusPhrase[nextSlot.status]} : ${nextSlot.type} ${nextSlot.courseCode}`,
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
        };
      });

      pushToast({
        title: existingId ? 'Créneau mis à jour et notifié' : 'Nouveau créneau planifié',
        description: `${slotInput.courseCode} (${DAY_ABBR[slotInput.day]} • ${slotInput.timeRange}) — Notification envoyée aux étudiants.`,
        tone: slotInput.status === 'Annulé' ? 'warning' : 'success',
      });

      return savedSlot;
    },
    [pushToast],
  );

  const deleteSlot = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        slots: prev.slots.filter((s) => s.id !== id),
      }));
      pushToast({
        title: 'Créneau retiré',
        description: 'Le créneau a été supprimé du planning hebdomadaire.',
        tone: 'info',
      });
    },
    [pushToast],
  );

  const markAnnouncementRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === id ? { ...a, unread: false } : a,
      ),
    }));
  }, []);

  const markAllAnnouncementsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => ({ ...a, unread: false })),
    }));
    pushToast({
      title: 'Annonces marquées comme lues',
      tone: 'info',
    });
  }, [pushToast]);

  const submitAnnouncement = useCallback(
    (payload: Pick<Announcement, 'title' | 'body' | 'category' | 'author'> & { publishNow?: boolean }) => {
      const now = `À l'instant • ${new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
      const newAnn: Announcement = {
        id: `ann-${Date.now()}`,
        title: payload.title,
        body: payload.body,
        category: payload.category,
        author: payload.author,
        date: now,
        status: payload.publishNow ? 'published' : 'pending',
        unread: Boolean(payload.publishNow),
        priority: 'normal',
      };
      setState((prev) => ({
        ...prev,
        announcements: [newAnn, ...prev.announcements],
      }));
      pushToast({
        title: payload.publishNow ? 'Annonce publiée' : 'Annonce soumise à modération',
        description: payload.title,
        tone: 'success',
      });
    },
    [pushToast],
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
      pushToast({
        title: decision === 'published' ? 'Annonce publiée aux étudiants' : 'Annonce refusée',
        tone: decision === 'published' ? 'success' : 'warning',
      });
    },
    [pushToast],
  );

  const updateDelegateStatus = useCallback(
    (id: string, status: DelegateRequestStatus) => {
      setState((prev) => ({
        ...prev,
        delegates: prev.delegates.map((d) => (d.id === id ? { ...d, status } : d)),
      }));
      pushToast({
        title: `Statut mis à jour : ${status}`,
        tone: status === 'Validé' ? 'success' : status === 'Refusé' ? 'warning' : 'info',
      });
    },
    [pushToast],
  );

  const updateGrade = useCallback(
    (id: string, cc: number, exam: number, published: boolean) => {
      setState((prev) => ({
        ...prev,
        grades: prev.grades.map((g) =>
          g.id === id ? { ...g, cc, exam, published } : g,
        ),
      }));
      pushToast({
        title: published ? 'Note enregistrée et publiée' : 'Brouillon de note sauvegardé',
        tone: 'success',
      });
    },
    [pushToast],
  );

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState((prev) => ({ ...INITIAL_STATE, darkMode: prev.darkMode }));
    pushToast({
      title: 'Données réinitialisées',
      description: 'Le jeu de données UGB initial a été restauré.',
      tone: 'info',
    });
  }, [pushToast]);

  const unreadCount = state.announcements.filter(
    (a) => a.status === 'published' && a.unread,
  ).length;

  return {
    state,
    toasts,
    unreadCount,
    dismissToast,
    pushToast,
    upsertSlotAndNotify,
    deleteSlot,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    submitAnnouncement,
    moderateAnnouncement,
    updateDelegateStatus,
    updateGrade,
    toggleDarkMode,
    resetDemoData,
  };
}
