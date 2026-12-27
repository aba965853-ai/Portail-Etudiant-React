import { DAY_ABBR } from '../../data/seed';
import type { AdminTab, Announcement, NavSection, ScheduleSlot } from '../../data/types';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';
import { Icon } from '../Icon';

interface AccueilViewProps {
  slots: ScheduleSlot[];
  announcements: Announcement[];
  unreadCount: number;
  onNavigate: (section: NavSection, adminTab?: AdminTab) => void;
}

export function AccueilView({
  slots,
  announcements,
  unreadCount,
  onNavigate,
}: AccueilViewProps) {
  const modifiedSlots = slots.filter((s) => s.status !== 'Maintenu');
  const publishedAnnouncements = announcements
    .filter((a) => a.status === 'published')
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Séances cette semaine
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {slots.length}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            L2 Informatique • Semestre 4
          </span>
        </article>
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Alertes d&apos;horaire
          </span>
          <p className="font-mono text-display-lg text-warning dark:text-dark-secondary tabular-nums">
            {modifiedSlots.length}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Salles modifiées, reports ou annulations
          </span>
        </article>
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Annonces non lues
          </span>
          <p className="font-mono text-display-lg text-success dark:text-[#7CD99A] tabular-nums">
            {unreadCount}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Communiqués officiels UGB
          </span>
        </article>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <section className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Prochains cours &amp; ajustements
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('emploi')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
            >
              Voir l&apos;emploi du temps
            </button>
          </div>
          <div className="flex flex-col gap-gutter-md">
            {slots.slice(0, 4).map((slot) => (
              <article
                key={slot.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                      {DAY_ABBR[slot.day]} • {slot.timeRange}
                    </span>
                    <SlotTypeBadge type={slot.type} group={slot.group} />
                  </div>
                  <SlotStatusBadge status={slot.status} />
                </div>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-1">
                  {slot.courseCode} • {slot.courseTitle}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {slot.room}
                  {slot.previousRoom ? ` (au lieu de ${slot.previousRoom})` : ''} •{' '}
                  {slot.professor}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Dernières annonces
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('annonces')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
            >
              Tout lire
            </button>
          </div>
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {publishedAnnouncements.map((item) => (
              <div key={item.id} className="p-gutter-lg flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                    {item.category}
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {item.date}
                  </span>
                </div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {item.title}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('admin', 'creneaux')}
            className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-lg py-gutter-md font-label text-label-lg hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer"
          >
            <Icon name="edit_calendar" size={18} />
            <span>Gérer les créneaux &amp; salles</span>
          </button>
        </section>
      </div>
    </div>
  );
}
