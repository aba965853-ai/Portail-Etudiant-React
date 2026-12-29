import { useMemo, useState } from 'react';
import {
  COURSE_OPTIONS,
  DAY_ABBR,
  DAYS_OF_WEEK,
  OTHER_PROMOTIONS_SLOT_COUNT,
  ROOM_POOL,
} from '../../data/seed';
import type { DayOfWeek, ScheduleSlot, SlotStatus, SlotType } from '../../data/types';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';
import { Icon } from '../Icon';

interface AdminCreneauxTabProps {
  slots: ScheduleSlot[];
  onSaveSlot: (
    slotInput: Omit<ScheduleSlot, 'id' | 'updatedAt'>,
    existingId?: string,
  ) => void;
  onDeleteSlot: (id: string) => void;
  pushEnabled?: boolean;
  onOpenPushSettings?: () => void;
}

export function AdminCreneauxTab({
  slots,
  onSaveSlot,
  onDeleteSlot,
  pushEnabled = true,
  onOpenPushSettings,
}: AdminCreneauxTabProps) {
  const [dayFilter, setDayFilter] = useState<'all' | DayOfWeek>('all');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [courseCode, setCourseCode] = useState<string>('INF-204');
  const [type, setType] = useState<SlotType>('CM');
  const [group, setGroup] = useState<string>('Gr. 1');
  const [day, setDay] = useState<DayOfWeek>('Lundi');
  const [timeRange, setTimeRange] = useState<string>('08:00 - 10:00');
  const [room, setRoom] = useState<string>('Amphi Madior Diouf');
  const [status, setStatus] = useState<SlotStatus>('Maintenu');
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeSlotsCount = useMemo(() => {
    const nonCancelled = slots.filter((s) => s.status !== 'Annulé').length;
    return OTHER_PROMOTIONS_SLOT_COUNT + nonCancelled;
  }, [slots]);

  const modifiedCount = useMemo(
    () => slots.filter((s) => s.status !== 'Maintenu').length,
    [slots],
  );

  const availableRoomsCount = useMemo(() => {
    const occupiedRooms = new Set(
      slots.filter((s) => s.status !== 'Annulé').map((s) => s.room.trim().toLowerCase()),
    );
    return Math.max(0, ROOM_POOL.length - occupiedRooms.size);
  }, [slots]);

  const filteredSlots = useMemo(() => {
    const base = dayFilter === 'all' ? slots : slots.filter((s) => s.day === dayFilter);
    return [...base].sort((a, b) => {
      const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return a.timeRange.localeCompare(b.timeRange);
    });
  }, [slots, dayFilter]);

  const handleEdit = (slot: ScheduleSlot) => {
    setEditingId(slot.id);
    setCourseCode(slot.courseCode);
    setType(slot.type);
    setGroup(slot.group || 'Gr. 1');
    setDay(slot.day);
    setTimeRange(slot.timeRange);
    setRoom(slot.room);
    setStatus(slot.status);
    setNote(slot.note || '');
    setFormError(null);
  };

  const resetForm = () => {
    setEditingId(null);
    setCourseCode('INF-204');
    setType('CM');
    setGroup('Gr. 1');
    setDay('Lundi');
    setTimeRange('08:00 - 10:00');
    setRoom('Amphi Madior Diouf');
    setStatus('Maintenu');
    setNote('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeRange.trim() || !room.trim()) {
      setFormError("Veuillez renseigner l'horaire et la salle / amphi.");
      return;
    }
    const course =
      COURSE_OPTIONS.find((c) => c.code === courseCode) || COURSE_OPTIONS[0];

    onSaveSlot(
      {
        day,
        timeRange: timeRange.trim(),
        type,
        group: type === 'CM' ? undefined : group.trim() || 'Gr. 1',
        courseCode: course.code,
        courseTitle: course.fullTitle,
        room: room.trim(),
        professor: course.professor,
        status,
        note: note.trim() || undefined,
      },
      editingId || undefined,
    );

    setFormError(null);
    if (!editingId) {
      setNote('');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Créneaux actifs
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {activeSlotsCount}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Semaine en cours • UFR SAT
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Modifications récentes
          </span>
          <p className="font-mono text-display-lg text-warning dark:text-dark-secondary tabular-nums">
            {modifiedCount}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Changements de salle et reports
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Salles disponibles
          </span>
          <p className="font-mono text-display-lg text-success dark:text-[#7CD99A] tabular-nums">
            {availableRoomsCount}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Amphis &amp; Salles TD Sanar
          </span>
        </article>
      </div>

      {/* 2-Column Split: Schedule List + Edit/Add Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 7 cols: Active Slots List */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-md min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Créneaux de la semaine — L2 Informatique
            </h2>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {onOpenPushSettings && (
                <button
                  type="button"
                  onClick={onOpenPushSettings}
                  className={`inline-flex items-center gap-gutter-xs rounded-md border px-gutter-md py-gutter-xs font-label text-label-md cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                    pushEnabled
                      ? 'bg-light-primary-container border-light-primary/30 text-light-on-primary-container dark:bg-dark-primary-container dark:border-dark-primary/40 dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <Icon
                    name={pushEnabled ? 'notifications_active' : 'notifications_off'}
                    size={16}
                  />
                  <span>Alertes push</span>
                </button>
              )}
              <select
                aria-label="Filtrer par jour"
                value={dayFilter}
                onChange={(e) => setDayFilter(e.target.value as 'all' | DayOfWeek)}
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                <option value="all">Tous les jours</option>
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredSlots.length === 0 ? (
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <Icon
                name="event_busy"
                size={28}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              />
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Aucun créneau planifié pour {dayFilter}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Utilisez le formulaire à droite pour ajouter un nouveau cours ce jour-là.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  if (dayFilter !== 'all') setDay(dayFilter);
                }}
                className="mt-gutter-xs inline-flex items-center gap-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <Icon name="add" size={16} />
                <span>Planifier ce jour</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {filteredSlots.map((slot) => {
                const isSelected = editingId === slot.id;
                return (
                  <article
                    key={slot.id}
                    className={`bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm transition-colors ${
                      isSelected
                        ? 'border-light-primary dark:border-dark-primary ring-1 ring-light-primary/20 dark:ring-dark-primary/30'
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

                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {slot.room}
                      {slot.previousRoom ? ` (au lieu de ${slot.previousRoom})` : ''} •{' '}
                      {slot.professor}
                    </p>

                    {slot.note && (
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-low dark:bg-dark-surface-container rounded-sm px-gutter-md py-gutter-xs">
                        {slot.note}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Mis à jour : {slot.updatedAt}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEdit(slot)}
                        className={`inline-flex items-center gap-gutter-xs rounded-md border px-gutter-md py-gutter-xs font-label text-label-md cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-light-primary ${
                          isSelected
                            ? 'bg-light-primary-container border-light-primary text-light-on-primary-container dark:bg-dark-primary-container dark:border-dark-primary dark:text-dark-on-primary-container'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                        }`}
                      >
                        <Icon name="edit" size={16} />
                        <span>{isSelected ? 'En cours' : 'Modifier'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 5 cols: Add / Update Slot Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 lg:sticky lg:top-[88px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {editingId
                ? 'Mettre à jour ce créneau'
                : 'Planifier ou mettre à jour un créneau'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nouveau
              </button>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="slot-ec"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Matière / EC
            </label>
            <select
              id="slot-ec"
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              {COURSE_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="slot-type"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Type
              </label>
              <select
                id="slot-type"
                value={type}
                onChange={(e) => setType(e.target.value as SlotType)}
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                <option value="CM">CM</option>
                <option value="TD">TD</option>
                <option value="TP">TP</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="slot-jour"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Jour
              </label>
              <select
                id="slot-jour"
                value={day}
                onChange={(e) => setDay(e.target.value as DayOfWeek)}
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {type !== 'CM' && (
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="slot-groupe"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Groupe concerné
              </label>
              <input
                id="slot-groupe"
                type="text"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="Ex: Gr. 1, Gr. 2"
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="slot-horaire"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Horaire
              </label>
              <input
                id="slot-horaire"
                type="text"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                placeholder="08:00 - 10:00"
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus-visible:outline-2 focus-visible:outline-light-primary"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="slot-salle"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Salle / Amphi
              </label>
              <input
                id="slot-salle"
                list="ugb-rooms-list"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Amphi Madior Diouf"
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
              />
              <datalist id="ugb-rooms-list">
                {ROOM_POOL.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="slot-statut"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Statut du créneau
            </label>
            <select
              id="slot-statut"
              value={status}
              onChange={(e) => setStatus(e.target.value as SlotStatus)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <option value="Maintenu">Maintenu</option>
              <option value="Salle modifiée">Salle modifiée</option>
              <option value="Reporté">Reporté</option>
              <option value="Annulé">Annulé</option>
            </select>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="slot-motif"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Motif / Note aux étudiants (optionnel)
            </label>
            <textarea
              id="slot-motif"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Déplacé en TD-14 pour travaux de maintenance..."
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
            />
          </div>

          {formError && (
            <p
              role="alert"
              className="font-label text-label-sm text-light-error dark:text-dark-error bg-light-error-container dark:bg-dark-error-container rounded-sm px-gutter-md py-gutter-xs"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-lg py-gutter-md font-label text-label-lg hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <Icon name="notifications_active" size={18} />
            <span>Enregistrer et notifier</span>
          </button>

          {onOpenPushSettings && (
            <button
              type="button"
              onClick={onOpenPushSettings}
              className="w-full inline-flex items-center justify-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
            >
              <Icon name="tune" size={14} />
              <span>
                {pushEnabled
                  ? 'Push temps réel actif • Configurer les alertes'
                  : 'Push désactivé • Activer les alertes de salle'}
              </span>
            </button>
          )}

          {editingId && (
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={resetForm}
                className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
              >
                Annuler la modification
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteSlot(editingId);
                  resetForm();
                }}
                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-error dark:text-dark-error hover:underline cursor-pointer"
              >
                <Icon name="delete" size={16} />
                <span>Supprimer</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
