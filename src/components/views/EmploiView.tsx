import { useEffect, useMemo, useState } from 'react';
import { DAYS_OF_WEEK } from '../../data/seed';
import type { ScheduleSlot, SlotType } from '../../data/types';
import { exportTimetableImage, exportTimetablePdf } from '../../utils/exportTimetable';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';
import { Icon } from '../Icon';
import { formatSyncDateTime } from '../SyncIndicator';

interface EmploiViewProps {
  slots: ScheduleSlot[];
  isOnline?: boolean;
  lastSyncedAt?: string;
  initialSearch?: string;
  onManageSlots: () => void;
  onExport?: (format: 'PDF' | 'PNG', filename: string) => void;
  onError?: (message: string) => void;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function EmploiView({
  slots,
  isOnline = true,
  lastSyncedAt,
  initialSearch = '',
  onManageSlots,
  onExport,
  onError,
}: EmploiViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | SlotType>('all');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [exportingImage, setExportingImage] = useState<boolean>(false);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  const filteredSlots = useMemo(() => {
    const byType =
      typeFilter === 'all' ? slots : slots.filter((s) => s.type === typeFilter);
    const q = normalizeText(searchQuery.trim());
    if (!q) return byType;
    return byType.filter((s) => {
      const hay = normalizeText(
        `${s.courseCode} ${s.courseTitle} ${s.room} ${s.previousRoom ?? ''} ${s.professor} ${s.day} ${s.type} ${s.group ?? ''} ${s.status} ${s.note ?? ''}`,
      );
      return hay.includes(q);
    });
  }, [slots, typeFilter, searchQuery]);

  const slotsByDay = useMemo(() => {
    return DAYS_OF_WEEK.map((day) => ({
      day,
      items: filteredSlots
        .filter((s) => s.day === day)
        .sort((a, b) => a.timeRange.localeCompare(b.timeRange)),
    }));
  }, [filteredSlots]);

  const filterLabel =
    searchQuery.trim()
      ? `${typeFilter === 'all' ? 'Tous' : typeFilter} — ${searchQuery.trim()}`
      : typeFilter === 'all'
        ? 'Tous les cours'
        : typeFilter;

  const handleExportPdf = () => {
    const filename = exportTimetablePdf(filteredSlots, filterLabel);
    onExport?.('PDF', filename);
  };

  const handleExportImage = async () => {
    setExportingImage(true);
    try {
      const filename = await exportTimetableImage(filteredSlots, filterLabel);
      onExport?.('PNG', filename);
    } catch {
      onError?.("Impossible de générer l'image du planning.");
    } finally {
      setExportingImage(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Toolbar: type filters, keyword search, cache status, and exports */}
      <div className="flex flex-col gap-gutter-md print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="inline-flex flex-wrap gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(['all', 'CM', 'TD', 'TP'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {t === 'all' ? 'Tous les cours' : t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="print" size={16} />
              <span>Imprimer</span>
            </button>

            <button
              type="button"
              disabled={filteredSlots.length === 0 || exportingImage}
              onClick={() => void handleExportImage()}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="image" size={16} />
              <span>{exportingImage ? 'Génération...' : 'Image PNG'}</span>
            </button>

            <button
              type="button"
              disabled={filteredSlots.length === 0}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="picture_as_pdf" size={16} />
              <span>Exporter PDF</span>
            </button>

            <button
              type="button"
              onClick={onManageSlots}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="edit_calendar" size={16} />
              <span>Administration</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative w-full sm:max-w-sm">
            <Icon
              name="search"
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer par cours, salle, professeur..."
              aria-label="Filtrer l'emploi du temps par mot-clé"
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low pl-9 pr-8 py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer le filtre"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>

          {lastSyncedAt && (
            <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              <Icon name={isOnline ? 'offline_pin' : 'cloud_off'} size={16} />
              <span>
                {isOnline
                  ? `Cache local • ${formatSyncDateTime(lastSyncedAt)}`
                  : `Hors ligne • Cache du ${formatSyncDateTime(lastSyncedAt)}`}
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-gutter-md items-stretch print-timetable-grid">
        {slotsByDay.map(({ day, items }) => (
          <section
            key={day}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {day}
              </h2>
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {items.length}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md text-center">
                Aucun créneau
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {items.map((slot) => (
                  <article
                    key={slot.id}
                    className={`rounded-md border p-gutter-md flex flex-col gap-gutter-xs ${
                      slot.status === 'Annulé'
                        ? 'opacity-70 border-light-error/40 dark:border-dark-error/40 bg-light-error-container/20 dark:bg-dark-error-container/20'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container'
                    }`}
                  >
                    <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                      {slot.timeRange}
                    </span>
                    <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface leading-snug">
                      {slot.courseCode} • {slot.courseTitle}
                    </p>
                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {slot.room}
                    </p>
                    <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                      <SlotTypeBadge type={slot.type} group={slot.group} />
                      {slot.status !== 'Maintenu' && <SlotStatusBadge status={slot.status} />}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
