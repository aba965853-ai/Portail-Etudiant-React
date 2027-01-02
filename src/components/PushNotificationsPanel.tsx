import { useEffect, useState } from 'react';
import { COURSE_OPTIONS } from '../data/seed';
import type {
  Announcement,
  BrowserNotificationPermission,
  DispatchedNotification,
  RoomChangeNotificationPrefs,
} from '../data/types';
import { isWithinQuietHours } from '../utils/pushNotifications';
import { SlotStatusBadge } from './Badges';
import { Icon } from './Icon';

export type NotificationPrefsPatch = Partial<
  Omit<RoomChangeNotificationPrefs, 'channels' | 'eventTypes' | 'quietHours'>
> & {
  channels?: Partial<RoomChangeNotificationPrefs['channels']>;
  eventTypes?: Partial<RoomChangeNotificationPrefs['eventTypes']>;
  quietHours?: Partial<RoomChangeNotificationPrefs['quietHours']>;
};

interface PushNotificationsPanelProps {
  open: boolean;
  onClose: () => void;
  prefs: RoomChangeNotificationPrefs;
  history: DispatchedNotification[];
  announcements: Announcement[];
  urgentUnreadCount: number;
  permission: BrowserNotificationPermission;
  onUpdatePrefs: (patch: NotificationPrefsPatch) => void;
  onRequestPermission: () => Promise<BrowserNotificationPermission>;
  onSendTest: () => void;
  onClearHistory: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAnnouncementRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onNavigateToAlert?: (section: 'emploi' | 'annonces', query?: string) => void;
}

const LEAD_TIME_OPTIONS: Array<{
  value: RoomChangeNotificationPrefs['leadTimeMinutes'];
  label: string;
}> = [
  { value: 0, label: 'Immédiat' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '60 min' },
];

const GROUP_OPTIONS = ['Gr. 1', 'Gr. 2'];

function ToggleSwitch({
  checked,
  disabled,
  labelId,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  labelId: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
        checked
          ? 'bg-light-primary border-light-primary dark:bg-dark-primary dark:border-dark-primary'
          : 'bg-light-surface-container-highest border-light-outline dark:bg-dark-surface-container-highest dark:border-dark-outline'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full transition-transform ${
          checked
            ? 'translate-x-5 bg-light-on-primary dark:bg-dark-on-primary'
            : 'translate-x-1 bg-light-on-surface-variant dark:bg-dark-on-surface-variant'
        }`}
      />
    </button>
  );
}

export function PushNotificationsPanel({
  open,
  onClose,
  prefs,
  history,
  announcements,
  urgentUnreadCount,
  permission,
  onUpdatePrefs,
  onRequestPermission,
  onSendTest,
  onClearHistory,
  onMarkNotificationRead,
  onMarkAnnouncementRead,
  onMarkAllNotificationsRead,
  onNavigateToAlert,
}: PushNotificationsPanelProps) {
  const [activeTab, setActiveTab] = useState<'alerts' | 'config' | 'history'>('alerts');
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const linkedAnnIds = new Set(
    history
      .map((n) => n.announcementId)
      .filter((v): v is string => Boolean(v)),
  );
  const linkedSlotIds = new Set(
    history.map((n) => n.slotId).filter((v): v is string => Boolean(v)),
  );

  const urgentHistoryItems = history
    .filter((item) => item.urgent || item.status !== 'Maintenu' || item.kind === 'announcement')
    .map((item) => ({
      id: item.id,
      source: 'notification' as const,
      kind: item.kind ?? 'schedule',
      status: item.status,
      title: item.title,
      body: item.body,
      meta: item.channel,
      sentAt: item.sentAt,
      read: Boolean(item.read),
      query: item.kind === 'announcement' ? item.title.replace(/^Urgent\s*:\s*/i, '') : item.courseCode,
    }));

  const unlinkedUrgentAnnouncements = announcements
    .filter(
      (a) =>
        a.status === 'published' &&
        a.priority === 'urgent' &&
        !linkedAnnIds.has(a.id) &&
        !(a.sourceSlotId && linkedSlotIds.has(a.sourceSlotId)),
    )
    .map((a) => ({
      id: a.id,
      source: 'announcement' as const,
      kind: 'announcement' as const,
      status: 'Salle modifiée' as const,
      title: a.title,
      body: a.body,
      meta: `${a.author} • ${a.category}`,
      sentAt: a.date,
      read: !a.unread,
      query: a.title,
    }));

  const alertItems = [...unlinkedUrgentAnnouncements, ...urgentHistoryItems].sort(
    (a, b) => Number(a.read) - Number(b.read),
  );

  const quietNow = isWithinQuietHours(prefs.quietHours);

  const handleRequestPermission = async () => {
    setRequesting(true);
    try {
      await onRequestPermission();
    } finally {
      setRequesting(false);
    }
  };

  const toggleCourse = (code: string) => {
    const exists = prefs.selectedCourses.includes(code);
    const next = exists
      ? prefs.selectedCourses.filter((c) => c !== code)
      : [...prefs.selectedCourses, code];
    onUpdatePrefs({ selectedCourses: next });
  };

  const toggleGroup = (grp: string) => {
    const exists = prefs.selectedGroups.includes(grp);
    const next = exists
      ? prefs.selectedGroups.filter((g) => g !== grp)
      : [...prefs.selectedGroups, grp];
    onUpdatePrefs({ selectedGroups: next });
  };

  const permissionBadge =
    permission === 'granted'
      ? {
          text: 'Autorisées',
          icon: 'check_circle',
          cls: 'status-pattern-success bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0]',
        }
      : permission === 'denied'
        ? {
            text: 'Bloquées',
            icon: 'block',
            cls: 'status-pattern-error bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container',
          }
        : permission === 'default'
          ? {
              text: 'À autoriser',
              icon: 'schedule',
              cls: 'status-pattern-warning bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container',
            }
          : {
              text: 'Non pris en charge',
              icon: 'info',
              cls: 'bg-light-surface-container-high text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant',
            };

  return (
    <div
      className="fixed inset-0 z-50 print:hidden flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Configuration des notifications push des changements de salles"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 w-full max-w-md h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-l border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col animate-surface-enter">
        {/* Header */}
        <div className="px-gutter-xl py-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-start justify-between gap-gutter-md shrink-0">
          <div className="flex items-start gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-md bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
              <Icon
                name={prefs.enabled ? 'notifications_active' : 'notifications_off'}
                size={20}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Notifications &amp; Alertes
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Annonces urgentes et changements de salles • UFR SAT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panneau de notifications"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer shrink-0"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-gutter-xl pt-gutter-md shrink-0">
          <div
            role="tablist"
            aria-label="Vues du panneau de notifications"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'alerts'}
              onClick={() => setActiveTab('alerts')}
              className={`inline-flex items-center justify-center gap-1 px-gutter-xs py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap tabular-nums ${
                activeTab === 'alerts'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Icon name="notifications_active" size={15} />
              <span>Alertes</span>
              {urgentUnreadCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-light-error text-white dark:bg-dark-error dark:text-dark-on-error font-label text-[10px] leading-none tabular-nums">
                  {urgentUnreadCount > 9 ? '9+' : urgentUnreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'config'}
              onClick={() => setActiveTab('config')}
              className={`inline-flex items-center justify-center gap-1 px-gutter-xs py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap ${
                activeTab === 'config'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Icon name="tune" size={15} />
              <span>Réglages</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center justify-center gap-1 px-gutter-xs py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap tabular-nums ${
                activeTab === 'history'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Icon name="history" size={15} />
              <span>Journal ({history.length})</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
          {activeTab === 'alerts' ? (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {urgentUnreadCount > 0
                    ? `${urgentUnreadCount} alerte${urgentUnreadCount > 1 ? 's' : ''} urgente${urgentUnreadCount > 1 ? 's' : ''} non lue${urgentUnreadCount > 1 ? 's' : ''}`
                    : 'Toutes les alertes urgentes sont lues'}
                </p>
                {urgentUnreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="done_all" size={15} />
                    <span>Tout marquer lu</span>
                  </button>
                )}
              </div>

              {alertItems.length === 0 ? (
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <Icon
                    name="verified"
                    size={28}
                    className="text-success dark:text-[#6DD58C]"
                  />
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Aucune alerte urgente en attente
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Les changements de salles et annonces administratives urgentes apparaîtront ici.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {alertItems.map((item) => (
                    <article
                      key={`${item.source}-${item.id}`}
                      className={`rounded-lg border p-gutter-md flex flex-col gap-gutter-xs transition-opacity ${
                        item.read
                          ? 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container opacity-75'
                          : 'border-light-error/50 dark:border-dark-error/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-high shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                        <div className="flex items-center gap-gutter-xs">
                          {!item.read && (
                            <span
                              className="w-2 h-2 rounded-full bg-light-error dark:bg-dark-error shrink-0"
                              aria-label="Non lue"
                            />
                          )}
                          {item.kind === 'announcement' ? (
                            <span className="status-pattern-error inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-label-sm whitespace-nowrap">
                              <Icon name="priority_high" size={13} className="pattern-icon" />
                              <span>Urgent • Annonce</span>
                            </span>
                          ) : (
                            <SlotStatusBadge status={item.status} />
                          )}
                        </div>
                        <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {item.sentAt}
                        </span>
                      </div>

                      <h3 className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        {item.title}
                      </h3>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.body}
                      </p>

                      <div className="flex items-center justify-between gap-gutter-sm pt-1 flex-wrap">
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.meta}
                        </span>
                        <div className="flex items-center gap-gutter-xs">
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() =>
                                item.source === 'notification'
                                  ? onMarkNotificationRead(item.id)
                                  : onMarkAnnouncementRead(item.id)
                              }
                              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest cursor-pointer whitespace-nowrap"
                            >
                              <Icon name="check" size={13} />
                              <span>Marquer lu</span>
                            </button>
                          )}
                          {onNavigateToAlert && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!item.read) {
                                  if (item.source === 'notification') {
                                    onMarkNotificationRead(item.id);
                                  } else {
                                    onMarkAnnouncementRead(item.id);
                                  }
                                }
                                onNavigateToAlert(
                                  item.kind === 'announcement' ? 'annonces' : 'emploi',
                                  item.query,
                                );
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-label-sm cursor-pointer whitespace-nowrap"
                            >
                              <span>Voir</span>
                              <Icon name="arrow_forward" size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'config' ? (
            <>
              {/* Master Switch + Browser Permission */}
              <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <p
                      id="push-master-label"
                      className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface"
                    >
                      Alertes en temps réel
                    </p>
                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Diffuse automatiquement les changements de salle ou d&apos;horaire.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={prefs.enabled}
                    labelId="push-master-label"
                    onToggle={() => onUpdatePrefs({ enabled: !prefs.enabled })}
                  />
                </div>

                <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Navigateur :
                    </span>
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${permissionBadge.cls}`}
                    >
                      <Icon
                        name={permissionBadge.icon}
                        size={13}
                        className="pattern-icon"
                      />
                      <span>{permissionBadge.text}</span>
                    </span>
                  </div>
                  {permission === 'default' && (
                    <button
                      type="button"
                      disabled={requesting}
                      onClick={() => void handleRequestPermission()}
                      className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-sm hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <Icon name="notifications" size={14} />
                      <span>{requesting ? 'Demande...' : 'Autoriser'}</span>
                    </button>
                  )}
                </div>
                {permission === 'denied' && (
                  <p className="font-body text-label-sm text-light-error dark:text-dark-error">
                    Les notifications natives sont bloquées par le navigateur. Les alertes internes dans le portail restent actives.
                  </p>
                )}
              </section>

              {/* Delivery Channels */}
              <section
                className={`flex flex-col gap-gutter-sm ${!prefs.enabled ? 'opacity-55' : ''}`}
              >
                <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Canaux de diffusion
                </h3>
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {[
                    {
                      key: 'browserPush' as const,
                      label: 'Notifications push navigateur',
                      desc: 'Alerte système même hors de l’onglet actif.',
                      icon: 'desktop_windows',
                    },
                    {
                      key: 'inAppBanner' as const,
                      label: 'Bannières temps réel',
                      desc: 'Notification instantanée en bas de l’écran.',
                      icon: 'campaign',
                    },
                    {
                      key: 'sound' as const,
                      label: 'Signal sonore discret',
                      desc: 'Tonalité courte lors d’un changement de salle.',
                      icon: 'volume_up',
                    },
                    {
                      key: 'vibration' as const,
                      label: 'Vibration mobile',
                      desc: 'Pour les téléphones compatibles.',
                      icon: 'vibration',
                    },
                  ].map((ch) => (
                    <div
                      key={ch.key}
                      className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex items-start gap-gutter-sm min-w-0">
                        <Icon
                          name={ch.icon}
                          size={18}
                          className="text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <p
                            id={`push-ch-${ch.key}`}
                            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                          >
                            {ch.label}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {ch.desc}
                          </p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={prefs.channels[ch.key]}
                        disabled={!prefs.enabled}
                        labelId={`push-ch-${ch.key}`}
                        onToggle={() =>
                          onUpdatePrefs({
                            channels: { [ch.key]: !prefs.channels[ch.key] },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Event Triggers */}
              <section
                className={`flex flex-col gap-gutter-sm ${!prefs.enabled ? 'opacity-55' : ''}`}
              >
                <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Événements déclencheurs
                </h3>
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {[
                    {
                      key: 'roomChange' as const,
                      status: 'Salle modifiée' as const,
                      desc: 'Réaffectation d’amphi ou de salle TD/TP.',
                    },
                    {
                      key: 'postponed' as const,
                      status: 'Reporté' as const,
                      desc: 'Déplacement d’un cours à un autre créneau.',
                    },
                    {
                      key: 'cancelled' as const,
                      status: 'Annulé' as const,
                      desc: 'Suppression ou remplacement d’une séance.',
                    },
                    {
                      key: 'maintained' as const,
                      status: 'Maintenu' as const,
                      desc: 'Confirmation ou ajout d’un créneau maintenu.',
                    },
                  ].map((ev) => (
                    <div
                      key={ev.key}
                      className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-gutter-xs">
                          <span id={`push-ev-${ev.key}`} className="sr-only">
                            {ev.status}
                          </span>
                          <SlotStatusBadge status={ev.status} />
                        </div>
                        <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {ev.desc}
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={prefs.eventTypes[ev.key]}
                        disabled={!prefs.enabled}
                        labelId={`push-ev-${ev.key}`}
                        onToggle={() =>
                          onUpdatePrefs({
                            eventTypes: { [ev.key]: !prefs.eventTypes[ev.key] },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Lead Time */}
              <section
                className={`flex flex-col gap-gutter-sm ${!prefs.enabled ? 'opacity-55' : ''}`}
              >
                <div>
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Délai de rappel avant la séance
                  </h3>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Choisissez l’envoi immédiat lors du changement ou un rappel anticipé.
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Délai de rappel"
                  className="grid grid-cols-4 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  {LEAD_TIME_OPTIONS.map((opt) => {
                    const active = prefs.leadTimeMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        disabled={!prefs.enabled}
                        aria-checked={active}
                        onClick={() => onUpdatePrefs({ leadTimeMinutes: opt.value })}
                        className={`px-gutter-xs py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                          active
                            ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Scope: All vs Custom Courses/Groups */}
              <section
                className={`flex flex-col gap-gutter-sm ${!prefs.enabled ? 'opacity-55' : ''}`}
              >
                <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Cours &amp; groupes suivis
                </h3>
                <div className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    disabled={!prefs.enabled}
                    onClick={() => onUpdatePrefs({ scope: 'all' })}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap ${
                      prefs.scope === 'all'
                        ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    Tous les cours L2
                  </button>
                  <button
                    type="button"
                    disabled={!prefs.enabled}
                    onClick={() => onUpdatePrefs({ scope: 'custom' })}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap ${
                      prefs.scope === 'custom'
                        ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    Sélection ciblée
                  </button>
                </div>

                {prefs.scope === 'custom' && (
                  <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Matières / EC (aucune sélection = toutes)
                      </p>
                      <div className="flex flex-wrap gap-gutter-xs">
                        {COURSE_OPTIONS.map((c) => {
                          const selected = prefs.selectedCourses.includes(c.code);
                          return (
                            <button
                              key={c.code}
                              type="button"
                              disabled={!prefs.enabled}
                              onClick={() => toggleCourse(c.code)}
                              className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full border font-mono text-label-sm cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-light-primary-container border-light-primary text-light-on-primary-container dark:bg-dark-primary-container dark:border-dark-primary dark:text-dark-on-primary-container'
                                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
                              }`}
                            >
                              {selected && <Icon name="check" size={12} />}
                              <span>{c.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Groupes TD / TP
                      </p>
                      <div className="flex flex-wrap gap-gutter-xs">
                        {GROUP_OPTIONS.map((grp) => {
                          const selected = prefs.selectedGroups.includes(grp);
                          return (
                            <button
                              key={grp}
                              type="button"
                              disabled={!prefs.enabled}
                              onClick={() => toggleGroup(grp)}
                              className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full border font-label text-label-sm cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container dark:bg-dark-secondary-container dark:border-dark-secondary dark:text-dark-on-secondary-container'
                                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
                              }`}
                            >
                              {selected && <Icon name="check" size={12} />}
                              <span>{grp}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Quiet Hours */}
              <section
                className={`rounded-lg border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm ${!prefs.enabled ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <p
                      id="push-quiet-label"
                      className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface"
                    >
                      Heures calmes (ne pas déranger)
                    </p>
                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {quietNow
                        ? 'Actuellement en heures calmes : alertes enregistrées sans son.'
                        : 'Met en sourdine les alertes push pendant la nuit.'}
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={prefs.quietHours.enabled}
                    disabled={!prefs.enabled}
                    labelId="push-quiet-label"
                    onToggle={() =>
                      onUpdatePrefs({
                        quietHours: { enabled: !prefs.quietHours.enabled },
                      })
                    }
                  />
                </div>
                {prefs.quietHours.enabled && (
                  <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Début
                      </span>
                      <input
                        type="time"
                        disabled={!prefs.enabled}
                        value={prefs.quietHours.start}
                        onChange={(e) =>
                          onUpdatePrefs({
                            quietHours: { start: e.target.value },
                          })
                        }
                        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Fin
                      </span>
                      <input
                        type="time"
                        disabled={!prefs.enabled}
                        value={prefs.quietHours.end}
                        onChange={(e) =>
                          onUpdatePrefs({
                            quietHours: { end: e.target.value },
                          })
                        }
                        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      />
                    </label>
                  </div>
                )}
              </section>
            </>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Alertes diffusées récemment ({history.length})
                </p>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="font-label text-label-sm text-light-error dark:text-dark-error hover:underline cursor-pointer"
                  >
                    Effacer
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <Icon
                    name="notifications_none"
                    size={28}
                    className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  />
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Aucune alerte enregistrée
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Modifiez la salle d&apos;un créneau ou envoyez une alerte de test ci-dessous.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {history.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-xs"
                    >
                      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                        <SlotStatusBadge status={item.status} />
                        <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {item.sentAt}
                        </span>
                      </div>
                      <h3 className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        {item.title}
                      </h3>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.body}
                      </p>
                      <span className="font-label text-label-sm text-light-primary dark:text-dark-primary pt-0.5">
                        Canal : {item.channel}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-gutter-xl py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container shrink-0 flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onSendTest}
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-sm font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
          >
            <Icon name="send" size={16} />
            <span>Envoyer une alerte de test</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest cursor-pointer whitespace-nowrap"
          >
            Fermer
          </button>
        </div>
      </aside>
    </div>
  );
}
