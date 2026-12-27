import { useMemo, useState } from 'react';
import {
  COURSE_OPTIONS,
  DAY_ABBR,
  DAYS_OF_WEEK,
  ROOM_LOCATIONS,
} from '../../data/seed';
import type {
  AdminTab,
  Announcement,
  DayOfWeek,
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
