import { useMemo, useState } from 'react';
import type { Announcement } from '../../data/types';
import { Icon } from '../Icon';

interface AdminAnnoncesTabProps {
  announcements: Announcement[];
  onModerate: (id: string, decision: 'published' | 'rejected') => void;
  onCreateOfficial: (payload: {
    title: string;
    body: string;
    category: Announcement['category'];
    author: string;
    publishNow: boolean;
    priority?: 'normal' | 'urgent';
  }) => void;
}

export function AdminAnnoncesTab({
  announcements,
  onModerate,
  onCreateOfficial,
}: AdminAnnoncesTabProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('Horaire');
  const [body, setBody] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);

  const pending = useMemo(
    () => announcements.filter((a) => a.status === 'pending'),
    [announcements],
  );
  const recentPublished = useMemo(
    () => announcements.filter((a) => a.status === 'published').slice(0, 4),
    [announcements],
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onCreateOfficial({
      title: title.trim(),
      body: body.trim(),
      category,
      author: 'Scolarité UFR SAT',
      publishNow: true,
      priority: isUrgent ? 'urgent' : 'normal',
    });
    setTitle('');
    setBody('');
    setIsUrgent(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start animate-surface-enter">
      <section className="lg:col-span-7 flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            En attente de modération
          </h2>
          <span className="status-pattern-warning inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm tabular-nums whitespace-nowrap">
            <Icon name="schedule" size={13} className="pattern-icon" />
            <span>{pending.length} à valider</span>
          </span>
        </div>

        {pending.length === 0 ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center">
            <Icon name="task_alt" size={28} className="text-success dark:text-[#7CD99A] mb-gutter-xs" />
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Toutes les propositions ont été traitées
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Les nouvelles soumissions des délégués apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {pending.map((item) => (
              <article
                key={item.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.category} • {item.author}
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {item.date}
                  </span>
                </div>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {item.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.body}
                </p>
                <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                  <button
                    type="button"
                    onClick={() => onModerate(item.id, 'rejected')}
                    className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container cursor-pointer"
                  >
                    <Icon name="block" size={16} />
                    <span>Refuser</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onModerate(item.id, 'published')}
                    className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer"
                  >
                    <Icon name="publish" size={16} />
                    <span>Publier</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="pt-gutter-sm flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            Dernières annonces publiées
          </h3>
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {recentPublished.map((item) => (
              <div key={item.id} className="p-gutter-md flex items-start justify-between gap-gutter-md">
                <div className="min-w-0">
                  <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.title}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.category} • {item.author} • {item.date}
                  </p>
                </div>
                <span className="status-pattern-success inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0] font-label text-label-sm shrink-0 whitespace-nowrap">
                  <Icon name="check_circle" size={13} className="pattern-icon" />
                  <span>Publiée</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <form
        onSubmit={handlePublish}
        className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Publier une annonce officielle
        </h2>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="official-title"
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Objet
          </label>
          <input
            id="official-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Ouverture des inscriptions pédagogiques"
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="official-category"
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Catégorie
          </label>
          <select
            id="official-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Announcement['category'])}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="Horaire">Horaire</option>
            <option value="Examen">Examen</option>
            <option value="Bourse">Bourse</option>
            <option value="Campus">Campus</option>
          </select>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="official-body"
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Message
          </label>
          <textarea
            id="official-body"
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Rédigez le communiqué officiel destiné aux étudiants..."
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <label className="flex items-start gap-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isUrgent}
            onChange={(e) => setIsUrgent(e.target.checked)}
            className="mt-0.5 accent-[#8B1E1E] dark:accent-[#FFB3AD] w-4 h-4 shrink-0"
          />
          <span className="flex flex-col">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Marquer comme alerte urgente
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Déclenche une notification locale et incrémente le badge d&apos;alertes.
            </span>
          </span>
        </label>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-lg py-gutter-md font-label text-label-lg hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer"
        >
          <Icon name={isUrgent ? 'notifications_active' : 'campaign'} size={18} />
          <span>{isUrgent ? 'Diffuser en alerte urgente' : 'Diffuser immédiatement'}</span>
        </button>
      </form>
    </div>
  );
}
