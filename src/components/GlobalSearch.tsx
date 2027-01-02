import { useEffect, useMemo, useRef, useState } from 'react';
import { DAY_ABBR } from '../data/seed';
import type {
  Announcement,
  DirectoryMember,
  FinalExam,
  ScheduleSlot,
} from '../data/types';
import { SlotStatusBadge } from './Badges';
import { Icon } from './Icon';

interface GlobalSearchProps {
  slots: ScheduleSlot[];
  announcements: Announcement[];
  directory?: DirectoryMember[];
  exams?: FinalExam[];
  onSelectCourse: (query: string) => void;
  onSelectAnnouncement: (query: string) => void;
  onSelectMember?: (query: string) => void;
  onSelectExam?: (query: string) => void;
}

const QUICK_KEYWORDS = [
  'CM',
  'TD',
  'TP',
  'Salle modifiée',
  'INF-204',
  'Amphi',
  'Examen',
  'Horaire',
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function GlobalSearch({
  slots,
  announcements,
  directory = [],
  exams = [],
  onSelectCourse,
  onSelectAnnouncement,
  onSelectMember,
  onSelectExam,
}: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (!inputRef.current || inputRef.current.offsetParent === null) return;
        e.preventDefault();
        setOpen(true);
        inputRef.current.focus();
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const normalizedQuery = normalizeText(query.trim());

  const matchedSlots = useMemo(() => {
    if (!normalizedQuery) return slots.slice(0, 3);
    return slots
      .filter((s) => {
        const hay = normalizeText(
          `${s.courseCode} ${s.courseTitle} ${s.room} ${s.previousRoom ?? ''} ${s.professor} ${s.day} ${s.type} ${s.group ?? ''} ${s.status} ${s.note ?? ''}`,
        );
        return hay.includes(normalizedQuery);
      })
      .slice(0, 5);
  }, [slots, normalizedQuery]);

  const matchedAnnouncements = useMemo(() => {
    const published = announcements.filter((a) => a.status === 'published');
    if (!normalizedQuery) return published.slice(0, 2);
    return published
      .filter((a) => {
        const hay = normalizeText(
          `${a.title} ${a.body} ${a.category} ${a.author} ${a.date}`,
        );
        return hay.includes(normalizedQuery);
      })
      .slice(0, 5);
  }, [announcements, normalizedQuery]);

  const matchedMembers = useMemo(() => {
    if (!directory.length) return [];
    if (!normalizedQuery) return directory.slice(0, 2);
    return directory
      .filter((m) => {
        const hay = normalizeText(
          `${m.fullName} ${m.role} ${m.title} ${m.department} ${m.email} ${m.phone} ${m.officeOrGroup} ${m.matriculeOrId ?? ''} ${m.courses?.join(' ') ?? ''}`,
        );
        return hay.includes(normalizedQuery);
      })
      .slice(0, 4);
  }, [directory, normalizedQuery]);

  const matchedExams = useMemo(() => {
    if (!exams.length || !normalizedQuery) return [];
    return exams
      .filter((e) => {
        const hay = normalizeText(
          `${e.courseCode} ${e.title} ${e.ue} ${e.room} ${e.building} ${e.professor} ${e.examType} ${e.status}`,
        );
        return hay.includes(normalizedQuery);
      })
      .slice(0, 4);
  }, [exams, normalizedQuery]);

  const totalMatches =
    matchedSlots.length +
    matchedAnnouncements.length +
    matchedMembers.length +
    matchedExams.length;

  return (
    <div ref={containerRef} className="relative w-full max-w-[340px] xl:max-w-[380px]">
      <div className="relative flex items-center">
        <Icon
          name="search"
          size={18}
          className="absolute left-3 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Rechercher cours, annonce, contact..."
          aria-label="Recherche globale cours, annonces et annuaire UGB"
          className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low pl-9 pr-14 py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Effacer la recherche"
            className="absolute right-2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            <Icon name="close" size={16} />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex absolute right-2 px-1.5 py-0.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none">
            Ctrl K
          </kbd>
        )}
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Résultats de recherche rapide"
          className="animate-surface-enter absolute right-0 sm:left-0 mt-2 w-[min(92vw,440px)] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high shadow-lg z-40 overflow-hidden flex flex-col"
        >
          {/* Quick keyword filter chips */}
          <div className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Filtres rapides par mot-clé
            </span>
            <div className="flex flex-wrap gap-gutter-xs">
              {QUICK_KEYWORDS.map((kw) => {
                const active = normalizeText(query) === normalizeText(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => {
                      setQuery(active ? '' : kw);
                      inputRef.current?.focus();
                    }}
                    className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm cursor-pointer border whitespace-nowrap ${
                      active
                        ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary dark:border-dark-primary'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                    }`}
                  >
                    {kw}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-gutter-md flex flex-col gap-gutter-md">
            {totalMatches === 0 ? (
              <div className="py-gutter-lg text-center flex flex-col items-center gap-gutter-xs">
                <Icon
                  name="search_off"
                  size={24}
                  className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
                />
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Aucun résultat pour « {query} ».
                </p>
              </div>
            ) : (
              <>
                {matchedSlots.length > 0 && (
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Cours &amp; emploi du temps
                      </span>
                      {query.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCourse(query.trim());
                            setOpen(false);
                          }}
                          className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                        >
                          Filtrer le planning
                        </button>
                      )}
                    </div>
                    {matchedSlots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          onSelectCourse(query.trim() || slot.courseCode);
                          setOpen(false);
                        }}
                        className="w-full text-left rounded-md px-gutter-sm py-gutter-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-start justify-between gap-gutter-sm cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                            {slot.courseCode} • {slot.courseTitle}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {DAY_ABBR[slot.day]} {slot.timeRange} • {slot.room} •{' '}
                            {slot.type}
                          </p>
                        </div>
                        <SlotStatusBadge status={slot.status} />
                      </button>
                    ))}
                  </div>
                )}

                {matchedAnnouncements.length > 0 && (
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Annonces officielles
                      </span>
                      {query.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectAnnouncement(query.trim());
                            setOpen(false);
                          }}
                          className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                        >
                          Filtrer les annonces
                        </button>
                      )}
                    </div>
                    {matchedAnnouncements.map((ann) => (
                      <button
                        key={ann.id}
                        type="button"
                        onClick={() => {
                          onSelectAnnouncement(query.trim() || ann.title);
                          setOpen(false);
                        }}
                        className="w-full text-left rounded-md px-gutter-sm py-gutter-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex flex-col gap-0.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                            {ann.category}
                          </span>
                          <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {ann.date}
                          </span>
                        </div>
                        <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                          {ann.title}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                {matchedMembers.length > 0 && onSelectMember && (
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Annuaire UGB
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectMember(query.trim());
                          setOpen(false);
                        }}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                      >
                        Voir dans l’annuaire
                      </button>
                    </div>
                    {matchedMembers.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          onSelectMember(query.trim() || member.fullName);
                          setOpen(false);
                        }}
                        className="w-full text-left rounded-md px-gutter-sm py-gutter-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between gap-gutter-sm cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                            {member.fullName}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {member.title} • {member.officeOrGroup}
                          </p>
                        </div>
                        <span className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap shrink-0">
                          {member.role}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedExams.length > 0 && onSelectExam && (
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Examens finaux S4
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectExam(query.trim());
                          setOpen(false);
                        }}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                      >
                        Voir le calendrier
                      </button>
                    </div>
                    {matchedExams.map((exam) => (
                      <button
                        key={exam.id}
                        type="button"
                        onClick={() => {
                          onSelectExam(query.trim() || exam.courseCode);
                          setOpen(false);
                        }}
                        className="w-full text-left rounded-md px-gutter-sm py-gutter-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between gap-gutter-sm cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                            {exam.courseCode} • {exam.title}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate tabular-nums">
                            {exam.dateIso} • {exam.startTime}–{exam.endTime} • {exam.room}
                          </p>
                        </div>
                        <span className="px-gutter-sm py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-label-sm whitespace-nowrap shrink-0">
                          {exam.examType}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
