import { useEffect, useMemo, useState } from 'react';
import { INITIAL_DIRECTORY } from '../../data/seed';
import type { DirectoryMember, DirectoryRole } from '../../data/types';
import { Icon } from '../Icon';

interface AnnuaireViewProps {
  initialSearch?: string;
  onNotify?: (title: string, description?: string) => void;
}

const ROLE_TABS: Array<{ id: 'all' | DirectoryRole; label: string }> = [
  { id: 'all', label: 'Tous' },
  { id: 'Enseignant', label: 'Enseignants' },
  { id: 'Administration', label: 'Administration' },
  { id: 'Étudiant', label: 'Étudiants' },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getInitials(fullName: string): string {
  const cleaned = fullName
    .replace(/^(Pr\.|Dr\.|M\.|Mme\.|Service|Direction)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'UG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getRoleStyle(role: DirectoryRole): {
  avatar: string;
  badge: string;
  icon: string;
} {
  if (role === 'Enseignant') {
    return {
      avatar:
        'bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container',
      badge:
        'status-pattern-cm bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container',
      icon: 'school',
    };
  }
  if (role === 'Administration') {
    return {
      avatar:
        'bg-light-secondary text-light-on-secondary dark:bg-dark-secondary-container dark:text-dark-on-secondary-container',
      badge:
        'status-pattern-warning bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container',
      icon: 'verified_user',
    };
  }
  return {
    avatar:
      'bg-light-tertiary text-light-on-tertiary dark:bg-dark-tertiary-container dark:text-dark-on-tertiary-container',
    badge:
      'status-pattern-tp bg-light-tertiary-container text-light-on-tertiary-container dark:bg-dark-tertiary-container dark:text-dark-on-tertiary-container',
    icon: 'person',
  };
}

export function AnnuaireView({ initialSearch = '', onNotify }: AnnuaireViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [roleFilter, setRoleFilter] = useState<'all' | DirectoryRole>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setSearch(initialSearch);
    if (initialSearch) {
      setRoleFilter('all');
      setDeptFilter('all');
    }
  }, [initialSearch]);

  const departments = useMemo(() => {
    const set = new Set(INITIAL_DIRECTORY.map((m) => m.department));
    return Array.from(set).sort();
  }, []);

  const counts = useMemo(() => {
    const faculty = INITIAL_DIRECTORY.filter((m) => m.role === 'Enseignant').length;
    const admin = INITIAL_DIRECTORY.filter((m) => m.role === 'Administration').length;
    const students = INITIAL_DIRECTORY.filter((m) => m.role === 'Étudiant').length;
    return { total: INITIAL_DIRECTORY.length, faculty, admin, students };
  }, []);

  const filtered = useMemo(() => {
    const norm = normalizeText(search.trim());
    return INITIAL_DIRECTORY.filter((member) => {
      if (roleFilter !== 'all' && member.role !== roleFilter) return false;
      if (deptFilter !== 'all' && member.department !== deptFilter) return false;
      if (!norm) return true;
      const haystack = normalizeText(
        `${member.fullName} ${member.role} ${member.title} ${member.department} ${member.email} ${member.phone} ${member.officeOrGroup} ${member.matriculeOrId} ${member.availability} ${(member.courses ?? []).join(' ')}`,
      );
      return haystack.includes(norm);
    });
  }, [search, roleFilter, deptFilter]);

  const handleCopy = async (member: DirectoryMember, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(`${member.id}-${label}`);
      onNotify?.(`${label} copié`, value);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === `${member.id}-${label}` ? null : prev));
      }, 1800);
    } catch {
      onNotify?.(label, value);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* KPI summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch print-kpi-grid">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Membres répertoriés
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {counts.total}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            UFR SAT • Campus de Sanar
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Corps enseignant &amp; scolarité
          </span>
          <p className="font-mono text-display-lg text-warning dark:text-dark-secondary tabular-nums">
            {counts.faculty + counts.admin}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {counts.faculty} enseignants • {counts.admin} services
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Étudiants &amp; délégués
          </span>
          <p className="font-mono text-display-lg text-success dark:text-[#7CD99A] tabular-nums">
            {counts.students}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Contacts de promotion L2
          </span>
        </article>
      </div>

      {/* Filters & quick search toolbar */}
      <div className="flex flex-col gap-gutter-md print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div
            role="tablist"
            aria-label="Filtrer par rôle"
            className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
          >
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRoleFilter(tab.id)}
                  className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary ${
                    active
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm flex-1 justify-end min-w-[240px]">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Icon
                name="search"
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nom, matricule, cours, e-mail..."
                aria-label="Rechercher dans l'annuaire UGB"
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low pl-9 pr-8 py-gutter-xs font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Effacer le filtre"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>

            <select
              aria-label="Filtrer par département"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <option value="all">Tous les départements</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(search.trim() || roleFilter !== 'all' || deptFilter !== 'all') && (
          <div className="flex items-center justify-between gap-gutter-sm text-label-sm font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {filtered.length} résultat{filtered.length > 1 ? 's' : ''} sur{' '}
              {counts.total} membres
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setRoleFilter('all');
                setDeptFilter('all');
              }}
              className="text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <Icon
            name="person_search"
            size={32}
            className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
          />
          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Aucun membre trouvé
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Essayez un autre nom, code de cours (ex : INF-204) ou matricule.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
          {filtered.map((member) => {
            const roleStyle = getRoleStyle(member.role);
            const emailCopied = copiedId === `${member.id}-E-mail`;
            return (
              <article
                key={member.id}
                className="h-full print-avoid-break bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-sm">
                  {/* Top row: Avatar + Identity + Role badge */}
                  <div className="flex items-start gap-gutter-md">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center font-headline text-label-lg shrink-0 ${roleStyle.avatar}`}
                      aria-hidden="true"
                    >
                      {getInitials(member.fullName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-gutter-xs flex-wrap">
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-snug">
                          {member.fullName}
                        </h3>
                        <span
                          className={`inline-flex items-center px-gutter-sm py-0.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${roleStyle.badge}`}
                        >
                          <Icon
                            name={roleStyle.icon}
                            size={12}
                            className="pattern-icon"
                          />
                          <span>{member.role}</span>
                        </span>
                      </div>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {member.title}
                      </p>
                      <p className="font-label text-label-sm text-light-primary dark:text-dark-primary mt-0.5">
                        {member.department}
                      </p>
                    </div>
                  </div>

                  {/* Taught courses chips */}
                  {member.courses && member.courses.length > 0 && (
                    <div className="flex flex-wrap gap-gutter-xs">
                      {member.courses.map((code) => (
                        <span
                          key={code}
                          className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Contact Details */}
                  <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5 text-label-sm">
                    <div className="flex items-center gap-gutter-xs text-light-on-surface dark:text-dark-on-surface min-w-0">
                      <Icon
                        name="mail"
                        size={15}
                        className="text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                      />
                      <span className="truncate font-body">{member.email}</span>
                    </div>
                    <div className="flex items-center gap-gutter-xs text-light-on-surface dark:text-dark-on-surface">
                      <Icon
                        name="call"
                        size={15}
                        className="text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                      />
                      <span className="font-mono tabular-nums">{member.phone}</span>
                    </div>
                    <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <Icon name="location_on" size={15} className="shrink-0" />
                      <span className="truncate">{member.officeOrGroup}</span>
                    </div>
                    <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <Icon name="schedule" size={15} className="shrink-0" />
                      <span className="truncate">{member.availability}</span>
                    </div>
                  </div>
                </div>

                {/* Footer actions */}
                <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-xs print:hidden">
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {member.matriculeOrId}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy(member, member.email, 'E-mail')}
                      title="Copier l'adresse e-mail"
                      aria-label={`Copier l'e-mail de ${member.fullName}`}
                      className="inline-flex items-center gap-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer whitespace-nowrap"
                    >
                      <Icon name={emailCopied ? 'check' : 'content_copy'} size={14} />
                      <span>{emailCopied ? 'Copié' : 'Copier'}</span>
                    </button>
                    <a
                      href={`mailto:${member.email}`}
                      title={`Envoyer un e-mail à ${member.fullName}`}
                      aria-label={`Envoyer un e-mail à ${member.fullName}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container hover:opacity-90"
                    >
                      <Icon name="mail" size={15} />
                    </a>
                    <a
                      href={`tel:${member.phone.replace(/\s+/g, '')}`}
                      title={`Appeler ${member.fullName}`}
                      aria-label={`Appeler ${member.fullName}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                    >
                      <Icon name="call" size={15} />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
