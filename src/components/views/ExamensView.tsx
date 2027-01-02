import { useEffect, useMemo, useState } from 'react';
import { INITIAL_FINAL_EXAMS } from '../../data/seed';
import type { FinalExam } from '../../data/types';
import { Icon } from '../Icon';

interface ExamensViewProps {
  exams?: FinalExam[];
  initialSearch?: string;
  onNotify?: (title: string, description?: string) => void;
}

type ExamFilter = 'all' | 'Écrit' | 'Pratique' | 'Salle modifiée';
type ExamSort = 'chrono' | 'coeff-desc';

const MONTHS_FR = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

const WEEKDAYS_FR = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getExamDateRange(exam: FinalExam): { start: Date; end: Date } {
  const [y, m, d] = exam.dateIso.split('-').map(Number);
  const [sh, sm] = exam.startTime.split(':').map(Number);
  const [eh, em] = exam.endTime.split(':').map(Number);
  const start = new Date(y, m - 1, d, sh, sm, 0, 0);
  const end = new Date(y, m - 1, d, eh, em, 0, 0);
  return { start, end };
}

function formatCountdownParts(ms: number) {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function formatShortCountdown(start: Date, end: Date, now: Date): {
  label: string;
  phase: 'upcoming' | 'soon' | 'ongoing' | 'done';
} {
  const nowMs = now.getTime();
  if (nowMs >= end.getTime()) {
    return { label: 'Terminé', phase: 'done' };
  }
  if (nowMs >= start.getTime() && nowMs < end.getTime()) {
    return { label: 'En cours', phase: 'ongoing' };
  }
  const diff = start.getTime() - nowMs;
  const { days, hours, minutes } = formatCountdownParts(diff);
  if (days === 0 && hours === 0) {
    return { label: `Dans ${minutes} min`, phase: 'soon' };
  }
  if (days === 0) {
    return { label: `Dans ${hours}h ${String(minutes).padStart(2, '0')}m`, phase: 'soon' };
  }
  if (days <= 4) {
    return { label: `Dans ${days}j ${hours}h`, phase: 'soon' };
  }
  return { label: `Dans ${days}j ${hours}h`, phase: 'upcoming' };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsDateLocal(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(
    d.getHours(),
  )}${pad2(d.getMinutes())}00`;
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function downloadExamsIcs(items: FinalExam[], filename: string) {
  const dtStamp = formatIcsDateLocal(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Portail Etudiant UGB//Examens S4//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const exam of items) {
    const { start, end } = getExamDateRange(exam);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${exam.id}@ugb.edu.sn`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${formatIcsDateLocal(start)}`,
      `DTEND:${formatIcsDateLocal(end)}`,
      `SUMMARY:${escapeIcsText(`Examen ${exam.courseCode} — ${exam.title} (${exam.examType})`)}`,
      `LOCATION:${escapeIcsText(`${exam.room}, ${exam.building}, UGB Saint-Louis`)}`,
      `DESCRIPTION:${escapeIcsText(`Surveillant : ${exam.professor}. ${exam.seatZone}. ${exam.instructions}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Rappel examen ${exam.courseCode} dans 1 heure — ${exam.room}`)}`,
      'TRIGGER:-PT1H',
      'END:VALARM',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ExamensView({
  exams = INITIAL_FINAL_EXAMS,
  initialSearch = '',
  onNotify,
}: ExamensViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [filter, setFilter] = useState<ExamFilter>('all');
  const [sortBy, setSortBy] = useState<ExamSort>('chrono');

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const enriched = useMemo(
    () =>
      exams
        .map((exam) => {
          const { start, end } = getExamDateRange(exam);
          return { ...exam, start, end };
        })
        .sort((a, b) => a.start.getTime() - b.start.getTime()),
    [exams],
  );

  const upcomingExams = useMemo(
    () => enriched.filter((e) => e.end.getTime() > now.getTime()),
    [enriched, now],
  );

  const nextExam = upcomingExams[0] ?? null;
  const totalCredits = enriched.reduce((sum, e) => sum + e.credits, 0);
  const modifiedRoomsCount = enriched.filter((e) => e.status === 'Salle modifiée').length;

  const filteredExams = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const list = enriched.filter((exam) => {
      if (filter === 'Écrit' && exam.examType !== 'Écrit') return false;
      if (filter === 'Pratique' && exam.examType !== 'Pratique') return false;
      if (filter === 'Salle modifiée' && exam.status !== 'Salle modifiée') return false;
      if (q) {
        const hay = normalizeText(
          `${exam.courseCode} ${exam.title} ${exam.ue} ${exam.room} ${exam.previousRoom ?? ''} ${exam.building} ${exam.professor} ${exam.examType} ${exam.status}`,
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'coeff-desc') {
      return [...list].sort(
        (a, b) => b.credits - a.credits || a.start.getTime() - b.start.getTime(),
      );
    }
    return list;
  }, [enriched, filter, searchQuery, sortBy]);

  const handleExportAll = () => {
    downloadExamsIcs(exams, 'ugb-examens-finaux-s4.ics');
    onNotify?.(
      'Calendrier exporté (.ics)',
      `${exams.length} épreuves ajoutées au fichier ugb-examens-finaux-s4.ics.`,
    );
  };

  const handleExportSingle = (exam: FinalExam) => {
    const filename = `ugb-examen-${exam.courseCode.toLowerCase()}.ics`;
    downloadExamsIcs([exam], filename);
    onNotify?.(`Rappel exporté : ${exam.courseCode}`, `${exam.room} • ${filename}`);
  };

  const nextCountdown = nextExam
    ? formatCountdownParts(nextExam.start.getTime() - now.getTime())
    : null;
  const nextIsOngoing =
    nextExam !== null &&
    now.getTime() >= nextExam.start.getTime() &&
    now.getTime() < nextExam.end.getTime();

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Live Countdown Hero Card */}
      {nextExam && nextCountdown && (
        <section
          aria-label="Prochain examen final"
          className="print-avoid-break bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-primary/35 dark:border-dark-primary/40 rounded-lg p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-xl"
        >
          <div className="flex flex-col gap-gutter-sm min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap">
                <Icon name={nextIsOngoing ? 'play_circle' : 'timer'} size={14} />
                <span>{nextIsOngoing ? 'Épreuve en cours' : 'Prochaine épreuve'}</span>
              </span>
              <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                {nextExam.courseCode} • ×{nextExam.credits}
              </span>
              <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap">
                {nextExam.examType}
              </span>
            </div>

            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {nextExam.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="event" size={17} className="text-light-primary dark:text-dark-primary" />
                <span className="tabular-nums">
                  {WEEKDAYS_FR[nextExam.start.getDay()]} {pad2(nextExam.start.getDate())}{' '}
                  {MONTHS_FR[nextExam.start.getMonth()]} {nextExam.start.getFullYear()} •{' '}
                  {nextExam.startTime} – {nextExam.endTime}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="location_on" size={17} className="text-light-primary dark:text-dark-primary" />
                <span>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {nextExam.room}
                  </strong>{' '}
                  ({nextExam.building})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="person" size={17} />
                <span>{nextExam.professor}</span>
              </span>
            </div>

            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {nextExam.seatZone} — {nextExam.instructions}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-gutter-md shrink-0">
            {nextIsOngoing ? (
              <div className="rounded-lg bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container px-gutter-lg py-gutter-md font-headline text-title-lg">
                Épreuve en cours
              </div>
            ) : (
              <div
                className="grid grid-cols-4 gap-gutter-xs"
                role="timer"
                aria-live="off"
                aria-label={`Compte à rebours : ${nextCountdown.days} jours, ${nextCountdown.hours} heures, ${nextCountdown.minutes} minutes, ${nextCountdown.seconds} secondes`}
              >
                {[
                  { value: pad2(nextCountdown.days), label: 'Jours' },
                  { value: pad2(nextCountdown.hours), label: 'Heures' },
                  { value: pad2(nextCountdown.minutes), label: 'Min' },
                  { value: pad2(nextCountdown.seconds), label: 'Sec' },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="min-w-[60px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm text-center"
                  >
                    <p className="font-mono text-headline-lg text-light-primary dark:text-dark-primary leading-none tabular-nums">
                      {unit.value}
                    </p>
                    <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleExportSingle(nextExam)}
              className="print:hidden inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
            >
              <Icon name="calendar_add_on" size={16} />
              <span>Ajouter à mon agenda (.ics)</span>
            </button>
          </div>
        </section>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch print-kpi-grid">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Épreuves programmées
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {upcomingExams.length} / {enriched.length}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Session normale • Janvier 2027
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Crédits en jeu
          </span>
          <p className="font-mono text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {totalCredits} ECTS
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Pondération 60 % examen terminal
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Changements de salle
          </span>
          <p className="font-mono text-display-lg text-warning dark:text-dark-secondary tabular-nums">
            {modifiedRoomsCount}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {modifiedRoomsCount > 0
              ? 'Vérifiez l’amphi avant de vous déplacer'
              : 'Toutes les salles initiales confirmées'}
          </span>
        </article>
      </div>

      {/* Filters & Export Toolbar */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Calendrier complet des examens finaux — S4
          </h2>
          <div className="print:hidden flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap"
            >
              <Icon name="print" size={16} />
              <span>Imprimer</span>
            </button>
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
            >
              <Icon name="download" size={16} />
              <span>Exporter tout (.ics)</span>
            </button>
          </div>
        </div>

        <div className="print:hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative flex-1 min-w-[220px]">
            <Icon
              name="search"
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher matière, amphi, surveillant..."
              aria-label="Rechercher dans le calendrier des examens"
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container pl-9 pr-3 py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div
              role="group"
              aria-label="Filtrer par type d’épreuve"
              className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
            >
              {(
                [
                  { id: 'all', label: 'Toutes' },
                  { id: 'Écrit', label: 'Écrit' },
                  { id: 'Pratique', label: 'Pratique' },
                  { id: 'Salle modifiée', label: 'Salle modifiée' },
                ] as Array<{ id: ExamFilter; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                  className={`px-gutter-sm py-1 rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap ${
                    filter === item.id
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Trier les examens"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ExamSort)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              <option value="chrono">Chronologique</option>
              <option value="coeff-desc">Coefficient ↓</option>
            </select>
          </div>
        </div>

        {/* Exam Cards Grid */}
        {filteredExams.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <Icon
              name="event_busy"
              size={28}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
            />
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Aucune épreuve ne correspond à votre recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilter('all');
              }}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            {filteredExams.map((exam) => {
              const countdown = formatShortCountdown(exam.start, exam.end, now);
              const isRoomChanged = exam.status === 'Salle modifiée';
              const isNext = nextExam?.id === exam.id;

              return (
                <article
                  key={exam.id}
                  className={`print-avoid-break h-full rounded-lg border bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md ${
                    isRoomChanged
                      ? 'border-[#E9C98E] dark:border-dark-secondary'
                      : isNext
                        ? 'border-light-primary/60 dark:border-dark-primary/60'
                        : 'border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-gutter-sm">
                    {/* Top row: date block + title + status */}
                    <div className="flex items-start justify-between gap-gutter-md">
                      <div className="flex items-start gap-gutter-md min-w-0">
                        <div className="w-14 shrink-0 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant py-1.5 text-center">
                          <p className="font-label text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {WEEKDAYS_FR[exam.start.getDay()]}
                          </p>
                          <p className="font-mono text-headline-md text-light-primary dark:text-dark-primary leading-tight tabular-nums">
                            {pad2(exam.start.getDate())}
                          </p>
                          <p className="font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {MONTHS_FR[exam.start.getMonth()]}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-gutter-xs">
                            <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                              {exam.courseCode}
                            </span>
                            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              ×{exam.credits}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {exam.examType}
                            </span>
                          </div>
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                            {exam.title}
                          </h3>
                          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {exam.ue}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${
                          isRoomChanged
                            ? 'status-pattern-warning bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
                            : 'status-pattern-success bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0]'
                        }`}
                      >
                        <Icon
                          name={isRoomChanged ? 'swap_horiz' : 'check_circle'}
                          size={13}
                          className="pattern-icon"
                        />
                        <span>{exam.status}</span>
                      </span>
                    </div>

                    {/* Time + Room Info */}
                    <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-xs font-body text-body-md">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                        <span className="inline-flex items-center gap-1.5 text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          <Icon name="schedule" size={16} />
                          <strong>
                            {exam.startTime} – {exam.endTime}
                          </strong>
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-label-sm">
                            ({exam.durationLabel})
                          </span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-label-sm tabular-nums ${
                            countdown.phase === 'ongoing'
                              ? 'text-light-error dark:text-dark-error font-bold'
                              : countdown.phase === 'soon'
                                ? 'text-light-primary dark:text-dark-primary font-semibold'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          <Icon name="hourglass_bottom" size={14} />
                          <span>{countdown.label}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-light-on-surface dark:text-dark-on-surface">
                        <Icon
                          name="room"
                          size={16}
                          className="text-light-primary dark:text-dark-primary shrink-0"
                        />
                        <strong>{exam.room}</strong>
                        {exam.previousRoom && (
                          <span className="line-through text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            (anciennement {exam.previousRoom})
                          </span>
                        )}
                      </div>

                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {exam.building} • {exam.seatZone}
                      </p>
                    </div>

                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        Consignes :
                      </strong>{' '}
                      {exam.instructions}
                    </p>
                  </div>

                  <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <Icon name="badge" size={15} />
                      <span>Surveillant : {exam.professor}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleExportSingle(exam)}
                      className="print:hidden inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Icon name="calendar_add_on" size={15} />
                      <span>Rappel .ics</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
