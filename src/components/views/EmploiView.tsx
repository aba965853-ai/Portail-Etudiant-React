import { useMemo, useState } from 'react';
import { DAYS_OF_WEEK } from '../../data/seed';
import type { ScheduleSlot, SlotType } from '../../data/types';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';

interface EmploiViewProps {
  slots: ScheduleSlot[];
  onManageSlots: () => void;
}

export function EmploiView({ slots, onManageSlots }: EmploiViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | SlotType>('all');

  const slotsByDay = useMemo(() => {
    const filtered =
      typeFilter === 'all' ? slots : slots.filter((s) => s.type === typeFilter);
    return DAYS_OF_WEEK.map((day) => ({
      day,
      items: filtered
        .filter((s) => s.day === day)
        .sort((a, b) => a.timeRange.localeCompare(b.timeRange)),
    }));
  }, [slots, typeFilter]);

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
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

        <button
          type="button"
          onClick={onManageSlots}
          className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap"
        >
          Modifier dans Administration
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-gutter-md items-stretch">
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
