import { useMemo, useState } from 'react';
import type { Announcement } from '../../data/types';
import { Icon } from '../Icon';

interface AnnoncesViewProps {
  announcements: Announcement[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function AnnoncesView({
  announcements,
  onMarkRead,
  onMarkAllRead,
}: AnnoncesViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | Announcement['category']>('all');

  const published = useMemo(() => {
    const base = announcements.filter((a) => a.status === 'published');
    return categoryFilter === 'all'
      ? base
      : base.filter((a) => a.category === categoryFilter);
  }, [announcements, categoryFilter]);

  const unreadCount = announcements.filter((a) => a.status === 'published' && a.unread).length;

  return (
    <div className="flex flex-col gap-gutter-lg animate-surface-enter">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="inline-flex flex-wrap gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          {(['all', 'Horaire', 'Examen', 'Bourse', 'Campus'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {cat === 'all' ? 'Toutes' : cat}
            </button>
          ))}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap"
          >
            <Icon name="done_all" size={16} />
            <span>Tout marquer comme lu</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-gutter-md">
        {published.map((item) => (
          <article
            key={item.id}
            className={`bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm ${
              item.unread
                ? 'border-light-primary/60 dark:border-dark-primary/60'
                : 'border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  {item.category}
                </span>
                <span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">
                  •
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.author}
                </span>
                {item.unread && (
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                    Nouveau
                  </span>
                )}
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {item.date}
              </span>
            </div>

            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              {item.title}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {item.body}
            </p>

            {item.unread && (
              <div className="flex justify-end pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => onMarkRead(item.id)}
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  <Icon name="check" size={16} />
                  <span>Marquer comme lu</span>
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
