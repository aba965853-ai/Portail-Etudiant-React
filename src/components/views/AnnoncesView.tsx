import { useEffect, useMemo, useState } from 'react';
import type { Announcement } from '../../data/types';
import { Icon } from '../Icon';

interface AnnoncesViewProps {
  announcements: Announcement[];
  initialSearch?: string;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function AnnoncesView({
  announcements,
  initialSearch = '',
  onMarkRead,
  onMarkAllRead,
}: AnnoncesViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | Announcement['category']>('all');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  const published = useMemo(() => {
    const byStatus = announcements.filter((a) => a.status === 'published');
    const byCategory =
      categoryFilter === 'all'
        ? byStatus
        : byStatus.filter((a) => a.category === categoryFilter);
    const q = normalizeText(searchQuery.trim());
    if (!q) return byCategory;
    return byCategory.filter((a) => {
      const hay = normalizeText(`${a.title} ${a.body} ${a.category} ${a.author} ${a.date}`);
      return hay.includes(q);
    });
  }, [announcements, categoryFilter, searchQuery]);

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

        <div className="flex flex-wrap items-center gap-gutter-sm w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Icon
              name="search"
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une annonce..."
              aria-label="Filtrer les annonces par mot-clé"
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

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="done_all" size={16} />
              <span>Tout marquer lu</span>
            </button>
          )}
        </div>
      </div>

      {published.length === 0 ? (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
          <Icon
            name="search_off"
            size={28}
            className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
          />
          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Aucune annonce trouvée
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Modifiez le mot-clé ou sélectionnez une autre catégorie.
          </p>
        </div>
      ) : (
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
      )}
    </div>
  );
}
