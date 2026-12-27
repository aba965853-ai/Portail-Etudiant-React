import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

export interface SyncStatusData {
  isOnline: boolean;
  browserOnline: boolean;
  simulatedOffline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string;
  pendingChanges: number;
  cacheSizeKb: number;
  cachedSlotsCount: number;
  cachedGradesCount: number;
}

interface SyncIndicatorProps {
  syncStatus: SyncStatusData;
  onSyncNow: () => void;
  onToggleSimulatedOffline: () => void;
}

export function formatSyncTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export function formatSyncDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function SyncIndicator({
  syncStatus,
  onSyncNow,
  onToggleSimulatedOffline,
}: SyncIndicatorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const { isOnline, isSyncing, pendingChanges, lastSyncedAt } = syncStatus;

  const buttonTone = isSyncing
    ? 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface dark:border-dark-outline-variant'
    : !isOnline
      ? 'status-pattern-warning bg-warning-container text-on-warning-container border-[#E9C98E] dark:bg-dark-secondary-container dark:text-dark-on-secondary-container dark:border-dark-secondary'
      : pendingChanges > 0
        ? 'status-pattern-warning bg-light-secondary-container text-light-on-secondary-container border-[#E9C98E] dark:bg-dark-secondary-container dark:text-dark-on-secondary-container dark:border-dark-secondary'
        : 'status-pattern-success bg-success-container text-on-success-container border-[#9AD3B0] dark:bg-[#0B4622] dark:text-[#D7F3E0] dark:border-[#1B6E3A]';

  const iconName = isSyncing
    ? 'sync'
    : !isOnline
      ? 'cloud_off'
      : pendingChanges > 0
        ? 'cloud_upload'
        : 'cloud_done';

  const label = isSyncing
    ? 'Synchro...'
    : !isOnline
      ? 'Hors ligne'
      : pendingChanges > 0
        ? `${pendingChanges} en attente`
        : `Synchro ${formatSyncTime(lastSyncedAt)}`;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="État de synchronisation et cache local"
        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border font-label text-label-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${buttonTone}`}
      >
        <Icon
          name={iconName}
          size={15}
          className={isSyncing ? 'animate-spin' : ''}
        />
        <span className="hidden sm:inline tabular-nums">{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Détails de la synchronisation et du cache local"
          className="animate-surface-enter absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high p-gutter-lg shadow-lg z-40 flex flex-col gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {isOnline ? 'Connecté & synchronisé' : 'Mode hors ligne actif'}
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Dernière synchro : {formatSyncDateTime(lastSyncedAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <Icon name="close" size={16} />
            </button>
          </div>

          <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-md p-gutter-md flex flex-col gap-gutter-xs text-label-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Emploi du temps en cache
              </span>
              <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {syncStatus.cachedSlotsCount} créneaux
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Notes en cache
              </span>
              <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {syncStatus.cachedGradesCount} lignes
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Volume du cache local
              </span>
              <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {syncStatus.cacheSizeKb.toFixed(1)} Ko
              </span>
            </div>
            {pendingChanges > 0 && (
              <div className="flex items-center justify-between gap-gutter-sm pt-1 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="text-warning dark:text-dark-secondary">
                  Modifications locales en attente
                </span>
                <span className="font-mono text-warning dark:text-dark-secondary tabular-nums">
                  {pendingChanges}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] disabled:opacity-60 cursor-pointer"
            >
              <Icon
                name="sync"
                size={16}
                className={isSyncing ? 'animate-spin' : ''}
              />
              <span>
                {isSyncing ? 'Synchronisation...' : 'Synchroniser maintenant'}
              </span>
            </button>

            {syncStatus.browserOnline && (
              <button
                type="button"
                onClick={onToggleSimulatedOffline}
                className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <Icon
                  name={syncStatus.simulatedOffline ? 'wifi' : 'wifi_off'}
                  size={16}
                />
                <span>
                  {syncStatus.simulatedOffline
                    ? 'Repasser en ligne'
                    : 'Tester le mode hors ligne'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
