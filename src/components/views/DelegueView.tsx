import { useState } from 'react';
import type { Announcement, DelegateRequest } from '../../data/types';
import { DelegateStatusBadge } from '../Badges';
import { Icon } from '../Icon';

interface DelegueViewProps {
  delegates: DelegateRequest[];
  onSubmitAnnouncement: (payload: {
    title: string;
    body: string;
    category: Announcement['category'];
    author: string;
    publishNow: boolean;
  }) => void;
}

export function DelegueView({ delegates, onSubmitAnnouncement }: DelegueViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('Campus');
  const [body, setBody] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onSubmitAnnouncement({
      title: title.trim(),
      body: body.trim(),
      category,
      author: 'Aïssatou Diallo (Déléguée L2)',
      publishNow: false,
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start animate-surface-enter">
      <section className="lg:col-span-7 flex flex-col gap-gutter-md">
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Délégués accrédités — L2 Informatique &amp; Maths
        </h2>
        <div className="flex flex-col gap-gutter-md">
          {delegates.map((d) => (
            <article
              key={d.id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md flex-wrap"
            >
              <div className="min-w-0">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {d.studentName}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {d.program} • {d.group} • {d.matricule}
                </p>
              </div>
              <DelegateStatusBadge status={d.status} />
            </article>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Proposer une annonce à modérer
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Votre proposition sera transmise à l&apos;onglet Modération des annonces de la Scolarité.
        </p>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="del-title"
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Titre de la proposition
          </label>
          <input
            id="del-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Atelier de préparation TP Linux"
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="del-category"
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Catégorie
          </label>
          <select
            id="del-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Announcement['category'])}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="Campus">Campus</option>
            <option value="Horaire">Horaire</option>
            <option value="Examen">Examen</option>
            <option value="Bourse">Bourse</option>
          </select>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="del-body"
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Contenu
          </label>
          <textarea
            id="del-body"
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Précisez la date, la salle souhaitée et le public concerné..."
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-lg py-gutter-md font-label text-label-lg hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer"
        >
          <Icon name="send" size={18} />
          <span>Soumettre pour validation</span>
        </button>
      </form>
    </div>
  );
}
