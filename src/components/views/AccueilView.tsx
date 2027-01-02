import { useEffect, useMemo, useState } from 'react';
import {
  COURSE_OPTIONS,
  DAY_ABBR,
  DAYS_OF_WEEK,
  INITIAL_FINAL_EXAMS,
  ROOM_LOCATIONS,
} from '../../data/seed';
import type {
  AdminTab,
  Announcement,
  DayOfWeek,
  FinalExam,
  NavSection,
  ScheduleSlot,
  StudentGrade,
} from '../../data/types';
import { exportGradesCsv, exportGradesPdf } from '../../utils/exportGrades';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';
import { Icon } from '../Icon';

interface AccueilViewProps {
  slots: ScheduleSlot[];
  announcements: Announcement[];
  grades: StudentGrade[];
  unreadCount: number;
  onNavigate: (section: NavSection, adminTab?: AdminTab) => void;
  onOpenSimulator?: () => void;
  onMarkRead: (id: string) => void;
  onExport?: (format: 'PDF' | 'CSV', filename: string) => void;
}

type RoomFilter = 'all' | 'changed' | 'lab';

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

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getExamBounds(exam: FinalExam): { start: Date; end: Date } {
  const [y, m, d] = exam.dateIso.split('-').map(Number);
  const [sh, sm] = exam.startTime.split(':').map(Number);
  const [eh, em] = exam.endTime.split(':').map(Number);
  return {
    start: new Date(y, m - 1, d, sh, sm, 0, 0),
    end: new Date(y, m - 1, d, eh, em, 0, 0),
  };
}

function getCountdownParts(ms: number) {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function AccueilView({
  slots,
  announcements,
  grades,
  unreadCount,
  onNavigate,
  onOpenSimulator,
  onMarkRead,
  onExport,
}: AccueilViewProps) {
  const [courseDayFilter, setCourseDayFilter] = useState<'all' | DayOfWeek>('all');
  const [roomFilter, setRoomFilter] = useState<RoomFilter>('all');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timerId);
  }, []);

  const upcomingExams = useMemo(() => {
    const nowMs = now.getTime();
    return INITIAL_FINAL_EXAMS.map((exam) => ({ exam, ...getExamBounds(exam) }))
      .filter((entry) => entry.end.getTime() > nowMs)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [now]);

  const nextExamEntry = upcomingExams[0] ?? null;
  const followingExamEntry = upcomingExams[1] ?? null;
  const nextExamOngoing =
    nextExamEntry !== null &&
    now.getTime() >= nextExamEntry.start.getTime() &&
    now.getTime() < nextExamEntry.end.getTime();
  const nextExamCountdown = nextExamEntry
    ? getCountdownParts(nextExamEntry.start.getTime() - now.getTime())
    : null;

  const activeSlots = useMemo(
    () => slots.filter((s) => s.status !== 'Annulé'),
    [slots],
  );

  const modifiedSlots = useMemo(
    () => slots.filter((s) => s.status !== 'Maintenu'),
    [slots],
  );

  const sortedUpcoming = useMemo(() => {
    const filtered =
      courseDayFilter === 'all'
        ? slots
        : slots.filter((s) => s.day === courseDayFilter);
    return [...filtered]
      .sort((a, b) => {
        const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return a.timeRange.localeCompare(b.timeRange);
      })
      .slice(0, courseDayFilter === 'all' ? 4 : 6);
  }, [slots, courseDayFilter]);

  const roomCards = useMemo(() => {
    const sorted = [...slots].sort((a, b) => {
      const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return a.timeRange.localeCompare(b.timeRange);
    });

    const uniqueByRoom = new Map<string, ScheduleSlot>();
    for (const slot of sorted) {
      if (!uniqueByRoom.has(slot.room)) {
        uniqueByRoom.set(slot.room, slot);
      }
    }

    const entries = Array.from(uniqueByRoom.entries()).map(([room, nextSlot]) => {
      const info = ROOM_LOCATIONS[room] ?? {
        zone: 'Campus de Sanar • UFR SAT',
        capacity: 'Capacité standard',
        kind: room.toLowerCase().includes('amphi')
          ? ('Amphi' as const)
          : room.toLowerCase().includes('labo')
            ? ('Labo' as const)
            : ('TD' as const),
      };
      return { room, nextSlot, info };
    });

    if (roomFilter === 'changed') {
      return entries.filter((e) => e.nextSlot.status !== 'Maintenu');
    }
    if (roomFilter === 'lab') {
      return entries.filter((e) => e.info.kind === 'Labo');
    }
    return entries;
  }, [slots, roomFilter]);

  const publishedAnnouncements = useMemo(
    () => announcements.filter((a) => a.status === 'published').slice(0, 4),
    [announcements],
  );

  const studentGrades = useMemo(
    () => grades.filter((g) => g.matricule === 'P32-1048' && g.published),
    [grades],
  );

  const gradeSummary = useMemo(() => {
    const enriched = studentGrades.map((g) => {
      const course = COURSE_OPTIONS.find((c) => c.code === g.courseCode);
      const average = g.cc * 0.4 + g.exam * 0.6;
      return {
        ...g,
        title: course?.fullTitle ?? g.courseCode,
        credits: course?.credits ?? 3,
        average,
      };
    });
    const totalCredits = enriched.reduce((sum, item) => sum + item.credits, 0);
    const validatedCredits = enriched
      .filter((item) => item.average >= 10)
      .reduce((sum, item) => sum + item.credits, 0);
    const gpa =
      totalCredits > 0
        ? enriched.reduce((sum, item) => sum + item.average * item.credits, 0) /
          totalCredits
        : 0;
    const mention =
      gpa >= 16
        ? 'Très Bien'
        : gpa >= 14
          ? 'Bien'
          : gpa >= 12
            ? 'Assez Bien'
            : gpa >= 10
              ? 'Passable'
              : 'Ajourné';
    const progressPct =
      totalCredits > 0 ? Math.round((validatedCredits / totalCredits) * 100) : 0;

    return {
      enriched,
      totalCredits,
      validatedCredits,
      gpa,
      mention,
      progressPct,
    };
  }, [studentGrades]);

  const handleQuickExportPdf = () => {
    const filename = exportGradesPdf(studentGrades, {
      mode: 'student',
      studentName: 'Aïssatou Diallo',
      matricule: 'P32-1048',
    });
    onExport?.('PDF', filename);
  };

  const handleQuickExportCsv = () => {
    const filename = exportGradesCsv(studentGrades, {
      mode: 'student',
      studentName: 'Aïssatou Diallo',
      matricule: 'P32-1048',
    });
    onExport?.('CSV', filename);
  };

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Prominent Next Examination Countdown Widget */}
      {nextExamEntry && nextExamCountdown ? (
        <section
          aria-label="Compte à rebours du prochain examen"
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-primary/35 dark:border-dark-primary/40 rounded-lg p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-xl"
        >
          <div className="flex flex-col gap-gutter-sm min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap">
                <Icon
                  name={nextExamOngoing ? 'play_circle' : 'timer'}
                  size={14}
                />
                <span>
                  {nextExamOngoing
                    ? 'Examen en cours'
                    : 'Prochaine session d’examen • S4'}
                </span>
              </span>
              <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                {nextExamEntry.exam.courseCode} • ×{nextExamEntry.exam.credits}
              </span>
              <span className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap">
                {nextExamEntry.exam.examType}
              </span>
              {nextExamEntry.exam.status === 'Salle modifiée' && (
                <span className="status-pattern-warning inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap">
                  <Icon name="swap_horiz" size={13} className="pattern-icon" />
                  <span>Salle modifiée</span>
                </span>
              )}
            </div>

            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {nextExamEntry.exam.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-xs font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Icon
                  name="event"
                  size={16}
                  className="text-light-primary dark:text-dark-primary"
                />
                <span>
                  {WEEKDAYS_FR[nextExamEntry.start.getDay()]}{' '}
                  {pad2(nextExamEntry.start.getDate())}{' '}
                  {MONTHS_FR[nextExamEntry.start.getMonth()]}{' '}
                  {nextExamEntry.start.getFullYear()} •{' '}
                  {nextExamEntry.exam.startTime} – {nextExamEntry.exam.endTime}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon
                  name="location_on"
                  size={16}
                  className="text-light-primary dark:text-dark-primary"
                />
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {nextExamEntry.exam.room}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="person" size={16} />
                <span>{nextExamEntry.exam.professor}</span>
              </span>
            </div>

            {followingExamEntry && (
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Ensuite :{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {followingExamEntry.exam.courseCode}
                </strong>{' '}
                — {WEEKDAYS_FR[followingExamEntry.start.getDay()]}{' '}
                {pad2(followingExamEntry.start.getDate())}{' '}
                {MONTHS_FR[followingExamEntry.start.getMonth()]} ({followingExamEntry.exam.room})
              </p>
            )}
          </div>

          <div className="flex flex-col items-start lg:items-end gap-gutter-md shrink-0">
            {nextExamOngoing ? (
              <div className="rounded-lg bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container px-gutter-lg py-gutter-md font-headline text-title-lg">
                Épreuve en cours
              </div>
            ) : (
              <div
                role="timer"
                aria-live="off"
                aria-label={`Temps restant : ${nextExamCountdown.days} jours, ${nextExamCountdown.hours} heures, ${nextExamCountdown.minutes} minutes, ${nextExamCountdown.seconds} secondes`}
                className="grid grid-cols-4 gap-gutter-xs"
              >
                {[
                  { value: pad2(nextExamCountdown.days), label: 'Jours' },
                  { value: pad2(nextExamCountdown.hours), label: 'Heures' },
                  { value: pad2(nextExamCountdown.minutes), label: 'Min' },
                  { value: pad2(nextExamCountdown.seconds), label: 'Sec' },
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
              onClick={() => onNavigate('examens')}
              className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <Icon name="event_upcoming" size={16} />
              <span>Calendrier des examens</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Icon name="verified" size={24} className="text-success dark:text-[#7CD99A]" />
            <div>
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Toutes les épreuves S4 sont terminées
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Consultez votre relevé officiel ou le calendrier des examens.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('examens')}
            className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
          >
            Voir le calendrier
          </button>
        </section>
      )}

      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Séances actives
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {activeSlots.length}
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
            Moyenne générale S4
          </span>
          <p className="font-mono text-display-lg text-success dark:text-[#7CD99A] tabular-nums">
            {gradeSummary.gpa.toFixed(2)}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {gradeSummary.mention} • {gradeSummary.validatedCredits}/{gradeSummary.totalCredits}{' '}
            crédits validés
          </span>
        </article>
      </div>

      {/* Main 2-Column Student Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 7 Cols: Upcoming Courses + Room Locations */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-xl min-w-0">
          {/* Upcoming Courses */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="min-w-0">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Prochains cours
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Aïssatou Diallo • P32-1048 • L2 Informatique
                </p>
              </div>

              <div className="flex items-center gap-gutter-sm">
                <select
                  aria-label="Filtrer les prochains cours par jour"
                  value={courseDayFilter}
                  onChange={(e) =>
                    setCourseDayFilter(e.target.value as 'all' | DayOfWeek)
                  }
                  className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary"
                >
                  <option value="all">Tous les jours</option>
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onNavigate('emploi')}
                  className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Semaine
                </button>
              </div>
            </div>

            {sortedUpcoming.length === 0 ? (
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center">
                <Icon
                  name="event_available"
                  size={28}
                  className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
                />
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-1">
                  Aucun cours prévu pour {courseDayFilter}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                {sortedUpcoming.map((slot) => (
                  <article
                    key={slot.id}
                    className={`bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm ${
                      slot.status === 'Annulé'
                        ? 'border-light-error/40 dark:border-dark-error/40 opacity-85'
                        : 'border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap">
                          {DAY_ABBR[slot.day]} • {slot.timeRange}
                        </span>
                        <SlotTypeBadge type={slot.type} group={slot.group} />
                      </div>
                      <SlotStatusBadge status={slot.status} />
                    </div>

                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {slot.courseCode} • {slot.courseTitle}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md">
                      <span className="inline-flex items-center gap-gutter-xs">
                        <Icon name="location_on" size={16} />
                        <span>
                          {slot.room}
                          {slot.previousRoom
                            ? ` (au lieu de ${slot.previousRoom})`
                            : ''}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-gutter-xs">
                        <Icon name="person" size={16} />
                        <span>{slot.professor}</span>
                      </span>
                    </div>

                    {slot.note && (
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm px-gutter-md py-gutter-xs">
                        {slot.note}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Room Locations Card Section */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Localisation des salles
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Amphis, salles TD et laboratoires — Campus de Sanar
                </p>
              </div>

              <div className="inline-flex gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                {(
                  [
                    { id: 'all', label: 'Toutes' },
                    { id: 'changed', label: 'Modifiées' },
                    { id: 'lab', label: 'Labos' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRoomFilter(opt.id)}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap ${
                      roomFilter === opt.id
                        ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {roomCards.length === 0 ? (
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg text-center">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Aucune salle ne correspond à ce filtre.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-stretch">
                {roomCards.map(({ room, nextSlot, info }) => (
                  <article
                    key={room}
                    className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {room}
                        </h3>
                        <SlotStatusBadge status={nextSlot.status} />
                      </div>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-gutter-xs">
                        <Icon name="pin_drop" size={15} />
                        <span>{info.zone}</span>
                      </p>
                    </div>

                    <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                      <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums truncate">
                        {nextSlot.courseCode} • {DAY_ABBR[nextSlot.day]}{' '}
                        {nextSlot.timeRange.split(' - ')[0]}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap shrink-0">
                        {info.capacity}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 Cols: Quick Access to Grades + Latest Announcements */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-xl min-w-0">
          {/* Quick Access to Grades Card */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Accès rapide aux notes
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Relevé provisoire • Semestre 4
                </p>
              </div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0] font-label text-label-sm whitespace-nowrap shrink-0">
                {gradeSummary.mention}
              </span>
            </div>

            <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-md p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Moyenne pondérée
                </span>
                <span className="font-mono text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                  {gradeSummary.gpa.toFixed(2)}{' '}
                  <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    / 20
                  </span>
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>Progression ECTS</span>
                  <span className="font-mono tabular-nums">
                    {gradeSummary.validatedCredits} / {gradeSummary.totalCredits} crédits
                  </span>
                </div>
                <div
                  className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden"
                  role="progressbar"
                  aria-valuenow={gradeSummary.progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Crédits ECTS validés"
                >
                  <div
                    className="h-full rounded-full bg-success dark:bg-[#7CD99A]"
                    style={{ width: `${gradeSummary.progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {gradeSummary.enriched.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="py-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.courseCode} • {item.title}
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      CC {item.cc.toFixed(1)} • Examen {item.exam.toFixed(1)}
                    </p>
                  </div>
                  <span className="font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                    {item.average.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-md font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  <Icon name="school" size={18} />
                  <span>Voir tout le relevé</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenSimulator ? onOpenSimulator() : onNavigate('notes')
                  }
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container px-gutter-md py-gutter-md font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  <Icon name="calculate" size={18} />
                  <span>Simuler ma moyenne</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  disabled={studentGrades.length === 0}
                  onClick={handleQuickExportCsv}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  <Icon name="table_view" size={16} />
                  <span>Exporter CSV</span>
                </button>
                <button
                  type="button"
                  disabled={studentGrades.length === 0}
                  onClick={handleQuickExportPdf}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  <Icon name="picture_as_pdf" size={16} />
                  <span>Exporter PDF</span>
                </button>
              </div>
            </div>
          </section>

          {/* Latest Announcements Card */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                  Dernières annonces
                </h2>
                {unreadCount > 0 && (
                  <span
                    role="status"
                    aria-label={`${unreadCount} annonces non lues`}
                    className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-sm tabular-nums shrink-0"
                  >
                    {unreadCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('annonces')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Tout lire
              </button>
            </div>

            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {publishedAnnouncements.map((item) => (
                <article
                  key={item.id}
                  className="p-gutter-lg flex flex-col gap-gutter-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                        {item.category}
                      </span>
                      {item.unread && (
                        <span className="inline-flex items-center px-gutter-xs py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                          Nouveau
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {item.date}
                    </span>
                  </div>

                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                    {item.body}
                  </p>

                  {item.unread && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => onMarkRead(item.id)}
                        className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                      >
                        <Icon name="check" size={14} />
                        <span>Marquer lu</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
