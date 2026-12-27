import { useMemo, useState } from 'react';
import type { DelegateRequest, DelegateRequestStatus } from '../../data/types';
import { DelegateStatusBadge } from '../Badges';
import { Icon } from '../Icon';

interface AdminDeleguesTabProps {
  delegates: DelegateRequest[];
  onUpdateStatus: (id: string, status: DelegateRequestStatus) => void;
}

export function AdminDeleguesTab({ delegates, onUpdateStatus }: AdminDeleguesTabProps) {
  const [filter, setFilter] = useState<'all' | DelegateRequestStatus>('all');

  const counts = useMemo(
    () => ({
      pending: delegates.filter((d) => d.status === 'En attente').length,
      validated: delegates.filter((d) => d.status === 'Validé').length,
      rejected: delegates.filter((d) => d.status === 'Refusé').length,
    }),
    [delegates],
  );

  const visible = useMemo(
    () => (filter === 'all' ? delegates : delegates.filter((d) => d.status === filter)),
    [delegates, filter],
  );

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Demandes en attente
          </span>
          <p className="font-mono text-display-lg text-warning dark:text-dark-secondary tabular-nums">
            {counts.pending}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            À examiner par la Scolarité
          </span>
        </article>
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Délégués accrédités
          </span>
          <p className="font-mono text-display-lg text-success dark:text-[#7CD99A] tabular-nums">
            {counts.validated}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Actifs sur l&apos;année académique
          </span>
        </article>
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Demandes refusées
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {counts.rejected}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Archivées avec motif
          </span>
        </article>
      </div>

      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Requêtes de mandat — UFR SAT
          </h2>
          <div className="inline-flex flex-wrap gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(['all', 'En attente', 'Validé', 'Refusé'] as const).map((statusOption) => (
              <button
                key={statusOption}
                type="button"
                onClick={() => setFilter(statusOption)}
                className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap ${
                  filter === statusOption
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {statusOption === 'all' ? 'Toutes' : statusOption}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {visible.map((req) => (
            <article
              key={req.id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {req.studentName}
                    </h3>
                    <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {req.matricule} • {req.program} • {req.group}
                    </p>
                  </div>
                  <DelegateStatusBadge status={req.status} />
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {req.motivation}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {req.email} • Déposé le {req.submittedAt}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                {req.status !== 'Refusé' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(req.id, 'Refusé')}
                    className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="close" size={16} />
                    <span>Refuser</span>
                  </button>
                )}
                {req.status !== 'Validé' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(req.id, 'Validé')}
                    className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="check" size={16} />
                    <span>Valider le mandat</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
