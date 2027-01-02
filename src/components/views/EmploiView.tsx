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

type TimetableViewMode = 'detailed' | 'compact';

const VIEW_MODE_STORAGE_KEY = 'ugb_timetable_view_mode_v1';

function loadViewMode(): TimetableViewMode {
  try {
    const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return saved === 'compact' ? 'compact' : 'detailed';
  } catch {
    return 'detailed';
  }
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
  const [viewMode, setViewMode] = useState<TimetableViewMode>(() => loadViewMode());
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [exportingImage, setExportingImage] = useState<boolean>(false);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // Ignore storage quota errors
    }
    if (viewMode === 'detailed') {
      setExpandedSlotId(null);
    }
  }, [viewMode]);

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
      {/* Toolbar: type filters, view density toggle, keyword search, cache status, and exports */}
      <div className="flex flex-col gap-gutter-md print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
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

            <div
              role="radiogroup"
              aria-label="Densité d’affichage de l’emploi du temps"
              className="inline-flex gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <button
                type="button"
                role="radio"
                aria-checked={viewMode === 'detailed'}
                onClick={() => setViewMode('detailed')}
                className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                  viewMode === 'detailed'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Icon name="view_agenda" size={16} />
                <span>Détaillée</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={viewMode === 'compact'}
                onClick={() => setViewMode('compact')}
                className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                  viewMode === 'compact'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Icon name="view_headline" size={16} />
                <span>Compacte</span>
              </button>
            </div>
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

          <div className="flex flex-wrap items-center gap-gutter-md">
            {viewMode === 'compact' && (
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cliquez sur une ligne pour voir les détails
              </span>
            )}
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
      </div>

      <div
        className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 items-stretch print-timetable-grid ${
          viewMode === 'compact' ? 'gap-gutter-sm' : 'gap-gutter-md'
        }`}
      >
        {slotsByDay.map(({ day, items }) => (
          <section
            key={day}
            className={`bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg flex flex-col ${
              viewMode === 'compact' ? 'p-gutter-sm gap-gutter-sm' : 'p-gutter-md gap-gutter-md'
            }`}
          >
            <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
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
            ) : viewMode === 'compact' ? (
              <div className="flex flex-col gap-1.5">
                {items.map((slot) => {
                  const isExpanded = expandedSlotId === slot.id;
                  const startHour = slot.timeRange.split(' - ')[0];
                  const isModified = slot.status !== 'Maintenu';
                  return (
                    <article
                      key={slot.id}
                      className={`rounded-md border overflow-hidden ${
                        slot.status === 'Annulé'
                          ? 'opacity-70 border-light-error/45 dark:border-dark-error/45 bg-light-error-container/20 dark:bg-dark-error-container/20'
                          : isModified
                            ? 'border-[#E9C98E] dark:border-dark-secondary bg-warning-container/25 dark:bg-dark-secondary-container/25'
                            : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                        title={`${slot.timeRange} • ${slot.courseCode} ${slot.courseTitle} • ${slot.room} • ${slot.professor}${isModified ? ` • ${slot.status}` : ''}`}
                        className="w-full text-left px-2 py-1.5 flex flex-col gap-0.5 cursor-pointer hover:bg-light-surface-container/70 dark:hover:bg-dark-surface-container-high focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-light-primary"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                            {startHour}
                          </span>
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="font-mono text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                              {slot.courseCode}
                            </span>
                            <span className="px-1 rounded-xs bg-light-surface-container-highest dark:bg-dark-surface-container-highest font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {slot.type}
                            </span>
                            {isModified && (
                              <Icon
                                name={
                                  slot.status === 'Annulé'
                                    ? 'cancel'
                                    : slot.status === 'Reporté'
                                      ? 'schedule'
                                      : 'swap_horiz'
                                }
                                size={13}
                                className={
                                  slot.status === 'Annulé'
                                    ? 'text-light-error dark:text-dark-error shrink-0'
                                    : 'text-warning dark:text-dark-secondary shrink-0'
                                }
                              />
                            )}
                          </div>
                        </div>
                        <p className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {slot.room}
                          {slot.group ? ` • ${slot.group}` : ''}
                        </p>
                      </button>

                      {isExpanded && (
                        <div className="px-2 pb-2 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1 text-[11px]">
                          <p className="font-title text-light-on-surface dark:text-dark-on-surface leading-snug">
                            {slot.courseTitle}
                          </p>
                          <p className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {slot.timeRange}
                          </p>
                          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {slot.professor}
                            {slot.previousRoom ? ` • ex ${slot.previousRoom}` : ''}
                          </p>
                          {slot.note && (
                            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
                              {slot.note}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            <SlotTypeBadge type={slot.type} group={slot.group} />
                            {isModified && <SlotStatusBadge status={slot.status} />}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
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
                    <div className="flex flex-col gap-0.5 font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="inline-flex items-center gap-1">
                        <Icon name="location_on" size={13} className="shrink-0" />
                        <span>
                          {slot.room}
                          {slot.previousRoom ? (
                            <span className="line-through opacity-75 ml-1">
                              ({slot.previousRoom})
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Icon name="person" size={13} className="shrink-0" />
                        <span>{slot.professor}</span>
                      </span>
                    </div>
                    {slot.note && (
                      <p className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high/60 rounded-sm px-2 py-1">
                        {slot.note}
                      </p>
                    )}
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
