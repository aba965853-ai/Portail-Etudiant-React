import { useEffect, useMemo, useState } from 'react';
import { COURSE_OPTIONS } from '../../data/seed';
import type { StudentGrade } from '../../data/types';
import { exportGradesCsv, exportGradesPdf } from '../../utils/exportGrades';
import { Icon } from '../Icon';
import { formatSyncDateTime } from '../SyncIndicator';
import { GpaCalculator } from './GpaCalculator';
import { GradeSimulator } from './GradeSimulator';

export type NotesTab = 'releve' | 'calculateur' | 'simulateur';

type SortOption =
  | 'coeff-desc'
  | 'coeff-asc'
  | 'avg-desc'
  | 'avg-asc'
  | 'title-asc'
  | 'default';

interface NotesViewProps {
  grades: StudentGrade[];
  initialTab?: NotesTab;
  isOnline?: boolean;
  lastSyncedAt?: string;
  onExport?: (format: 'PDF' | 'CSV', filename: string) => void;
  onNotify?: (title: string, description?: string) => void;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function NotesView({
  grades,
  initialTab = 'releve',
  isOnline = true,
  lastSyncedAt,
  onExport,
  onNotify,
}: NotesViewProps) {
  const [activeTab, setActiveTab] = useState<NotesTab>(initialTab);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [coeffFilter, setCoeffFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('coeff-desc');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Show published transcript for the reference student profile (Aïssatou Diallo • P32-1048)
  const studentGrades = useMemo(
    () => grades.filter((g) => g.matricule === 'P32-1048' && g.published),
    [grades],
  );

  const enriched = useMemo(
    () =>
      studentGrades.map((g) => {
        const course = COURSE_OPTIONS.find((c) => c.code === g.courseCode);
        const average = g.cc * 0.4 + g.exam * 0.6;
        return {
          ...g,
          title: course?.fullTitle || g.courseCode,
          ue: course?.ue || 'UE L2',
          credits: course?.credits || 3,
          average,
        };
      }),
    [studentGrades],
  );

  const availableCoeffs = useMemo(
    () =>
      Array.from(new Set(enriched.map((item) => item.credits))).sort((a, b) => b - a),
    [enriched],
  );

  const filteredAndSorted = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const filtered = enriched.filter((item) => {
      if (selectedCourses.length > 0 && !selectedCourses.includes(item.courseCode)) {
        return false;
      }
      if (coeffFilter !== 'all' && item.credits !== Number(coeffFilter)) {
        return false;
      }
      if (q) {
        const hay = normalizeText(`${item.courseCode} ${item.title} ${item.ue}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case 'coeff-desc':
        sorted.sort((a, b) => b.credits - a.credits || b.average - a.average);
        break;
      case 'coeff-asc':
        sorted.sort((a, b) => a.credits - b.credits || b.average - a.average);
        break;
      case 'avg-desc':
        sorted.sort((a, b) => b.average - a.average || b.credits - a.credits);
        break;
      case 'avg-asc':
        sorted.sort((a, b) => a.average - b.average || b.credits - a.credits);
        break;
      case 'title-asc':
        sorted.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
        break;
      default:
        break;
    }
    return sorted;
  }, [enriched, selectedCourses, coeffFilter, searchQuery, sortBy]);

  const totalCredits = enriched.reduce((sum, item) => sum + item.credits, 0);
  const weightedGpa =
    totalCredits > 0
      ? enriched.reduce((sum, item) => sum + item.average * item.credits, 0) / totalCredits
      : 0;
  const validatedCredits = enriched
    .filter((item) => item.average >= 10)
    .reduce((sum, item) => sum + item.credits, 0);

  const filteredCredits = filteredAndSorted.reduce((sum, item) => sum + item.credits, 0);
  const filteredWeightedGpa =
    filteredCredits > 0
      ? filteredAndSorted.reduce((sum, item) => sum + item.average * item.credits, 0) /
        filteredCredits
      : 0;

  const hasActiveFilter =
    selectedCourses.length > 0 || coeffFilter !== 'all' || searchQuery.trim().length > 0;

  const toggleCourse = (code: string) => {
    setSelectedCourses((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const resetFilters = () => {
    setSelectedCourses([]);
    setCoeffFilter('all');
    setSearchQuery('');
    setSortBy('coeff-desc');
  };

  const toggleCoeffSort = () => {
    setSortBy((prev) => (prev === 'coeff-desc' ? 'coeff-asc' : 'coeff-desc'));
  };

  const toggleAverageSort = () => {
    setSortBy((prev) => (prev === 'avg-desc' ? 'avg-asc' : 'avg-desc'));
  };

  const exportList = useMemo(
    () =>
      filteredAndSorted.map(
        ({ title: _t, ue: _u, credits: _c, average: _a, ...grade }) => grade,
      ),
    [filteredAndSorted],
  );

  const handleExportPdf = () => {
    const filename = exportGradesPdf(exportList, {
      mode: 'student',
      studentName: 'Aïssatou Diallo',
      matricule: 'P32-1048',
    });
    onExport?.('PDF', filename);
  };

  const handleExportCsv = () => {
    const filename = exportGradesCsv(exportList, {
      mode: 'student',
      studentName: 'Aïssatou Diallo',
      matricule: 'P32-1048',
    });
    onExport?.('CSV', filename);
  };

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Sub-navigation tabs + local cache status */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md print:hidden">
        <div
          role="tablist"
          aria-label="Sections des notes"
          className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'releve'}
            onClick={() => setActiveTab('releve')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-sm font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary ${
              activeTab === 'releve'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Icon name="receipt_long" size={18} />
            <span>Relevé officiel</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'calculateur'}
            onClick={() => setActiveTab('calculateur')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-sm font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary ${
              activeTab === 'calculateur'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Icon name="functions" size={18} />
            <span>Calculateur GPA &amp; Crédits</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'simulateur'}
            onClick={() => setActiveTab('simulateur')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-sm font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary ${
              activeTab === 'simulateur'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Icon name="calculate" size={18} />
            <span>Simulateur de moyenne</span>
          </button>
        </div>

        {lastSyncedAt && (
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <Icon name={isOnline ? 'offline_pin' : 'cloud_off'} size={16} />
            <span>
              {isOnline
                ? `En cache hors ligne • ${formatSyncDateTime(lastSyncedAt)}`
                : `Lecture hors ligne • Cache du ${formatSyncDateTime(lastSyncedAt)}`}
            </span>
          </span>
        )}
      </div>

      {activeTab === 'simulateur' ? (
        <GradeSimulator officialGrades={studentGrades} onNotify={onNotify} />
      ) : activeTab === 'calculateur' ? (
        <GpaCalculator allGrades={grades} onNotify={onNotify} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch print-kpi-grid">
            <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Moyenne générale S4
              </span>
              <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
                {weightedGpa.toFixed(2)}
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sur 20 • Calcul pondéré ECTS
              </span>
            </article>
            <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Crédits validés
              </span>
              <p className="font-mono text-display-lg text-success dark:text-[#7CD99A] tabular-nums">
                {validatedCredits} / {totalCredits}
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Aïssatou Diallo • P32-1048
              </span>
            </article>
            <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Mention provisoire
              </span>
              <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                {weightedGpa >= 16
                  ? 'Très Bien'
                  : weightedGpa >= 14
                    ? 'Bien'
                    : weightedGpa >= 12
                      ? 'Assez Bien'
                      : weightedGpa >= 10
                        ? 'Passable'
                        : 'Ajourné'}
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Synchronisé avec Saisie des notes
              </span>
            </article>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Détail des unités &amp; matières — Semestre 4
              </h2>
              <div className="flex flex-wrap items-center gap-gutter-sm print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-light-primary"
                >
                  <Icon name="print" size={16} />
                  <span>Imprimer</span>
                </button>
                <button
                  type="button"
                  disabled={exportList.length === 0}
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-light-primary"
                >
                  <Icon name="table_view" size={16} />
                  <span>Exporter CSV</span>
                </button>
                <button
                  type="button"
                  disabled={exportList.length === 0}
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  <Icon name="picture_as_pdf" size={16} />
                  <span>Télécharger PDF</span>
                </button>
              </div>
            </div>

            {/* Interactive subject filter & coefficient sorting toolbar */}
            <section
              aria-label="Filtres et tri des résultats"
              className="print:hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <div className="relative flex-1 min-w-[200px]">
                  <Icon
                    name="search"
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher une matière ou UE..."
                    aria-label="Rechercher une matière dans le relevé"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container pl-9 pr-3 py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus-visible:outline-2 focus-visible:outline-light-primary"
                  />
                </div>

                <label className="inline-flex items-center gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    Coeff.
                  </span>
                  <select
                    aria-label="Filtrer par coefficient"
                    value={coeffFilter}
                    onChange={(e) => setCoeffFilter(e.target.value)}
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary"
                  >
                    <option value="all">Tous</option>
                    {availableCoeffs.map((coeff) => (
                      <option key={coeff} value={String(coeff)}>
                        Coefficient {coeff}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    Trier
                  </span>
                  <select
                    aria-label="Trier les résultats"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary"
                  >
                    <option value="coeff-desc">Coefficient (décroissant)</option>
                    <option value="coeff-asc">Coefficient (croissant)</option>
                    <option value="avg-desc">Moyenne (décroissante)</option>
                    <option value="avg-asc">Moyenne (croissante)</option>
                    <option value="title-asc">Matière (A–Z)</option>
                    <option value="default">Ordre initial</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div
                  className="flex flex-wrap items-center gap-gutter-xs"
                  role="group"
                  aria-label="Filtrer par matière"
                >
                  <button
                    type="button"
                    aria-pressed={selectedCourses.length === 0}
                    onClick={() => setSelectedCourses([])}
                    className={`inline-flex items-center px-gutter-sm py-1 rounded-full border font-label text-label-sm cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                      selectedCourses.length === 0
                        ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary dark:border-dark-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    Toutes ({enriched.length})
                  </button>
                  {enriched.map((item) => {
                    const active = selectedCourses.includes(item.courseCode);
                    return (
                      <button
                        key={item.courseCode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCourse(item.courseCode)}
                        title={item.title}
                        className={`inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full border font-label text-label-sm cursor-pointer whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-light-primary ${
                          active
                            ? 'bg-light-primary-container text-light-on-primary-container border-light-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container dark:border-dark-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        <span className="font-mono">{item.courseCode}</span>
                        <span className="opacity-75 font-mono text-[11px]">
                          ×{item.credits}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="filter_alt_off" size={15} />
                    <span>Réinitialiser</span>
                  </button>
                )}
              </div>

              {hasActiveFilter && (
                <div className="pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  <span>
                    {filteredAndSorted.length} matière
                    {filteredAndSorted.length > 1 ? 's' : ''} affichée
                    {filteredAndSorted.length > 1 ? 's' : ''} sur {enriched.length}
                  </span>
                  {filteredAndSorted.length > 0 && (
                    <span>
                      Total coeff. : <strong>{filteredCredits}</strong> • Moyenne de la sélection :{' '}
                      <strong className="text-light-primary dark:text-dark-primary">
                        {filteredWeightedGpa.toFixed(2)}/20
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </section>

            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto print-table-wrap">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Matière / EC
                    </th>
                    <th
                      className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      aria-sort={
                        sortBy === 'coeff-desc'
                          ? 'descending'
                          : sortBy === 'coeff-asc'
                            ? 'ascending'
                            : 'none'
                      }
                    >
                      <button
                        type="button"
                        onClick={toggleCoeffSort}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-light-primary dark:hover:text-dark-primary focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm whitespace-nowrap"
                      >
                        <span>Coeff. / Crédits</span>
                        <Icon
                          name={
                            sortBy === 'coeff-desc'
                              ? 'arrow_downward'
                              : sortBy === 'coeff-asc'
                                ? 'arrow_upward'
                                : 'unfold_more'
                          }
                          size={15}
                          className={
                            sortBy === 'coeff-desc' || sortBy === 'coeff-asc'
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'opacity-60'
                          }
                        />
                      </button>
                    </th>
                    <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      CC (40 %)
                    </th>
                    <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Examen (60 %)
                    </th>
                    <th
                      className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      aria-sort={
                        sortBy === 'avg-desc'
                          ? 'descending'
                          : sortBy === 'avg-asc'
                            ? 'ascending'
                            : 'none'
                      }
                    >
                      <button
                        type="button"
                        onClick={toggleAverageSort}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-light-primary dark:hover:text-dark-primary focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm whitespace-nowrap"
                      >
                        <span>Moyenne</span>
                        <Icon
                          name={
                            sortBy === 'avg-desc'
                              ? 'arrow_downward'
                              : sortBy === 'avg-asc'
                                ? 'arrow_upward'
                                : 'unfold_more'
                          }
                          size={15}
                          className={
                            sortBy === 'avg-desc' || sortBy === 'avg-asc'
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'opacity-60'
                          }
                        />
                      </button>
                    </th>
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                      Résultat
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {filteredAndSorted.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-lg py-gutter-xl text-center"
                      >
                        <div className="flex flex-col items-center gap-gutter-sm">
                          <Icon
                            name="search_off"
                            size={26}
                            className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          />
                          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Aucune matière ne correspond aux filtres sélectionnés.
                          </p>
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                          >
                            Réinitialiser les filtres
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredAndSorted.map((item) => (
                      <tr key={item.id}>
                        <td className="px-gutter-lg py-gutter-md">
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {item.courseCode} • {item.title}
                          </p>
                          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.ue}
                          </p>
                        </td>
                        <td className="px-gutter-md py-gutter-md">
                          <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                            {item.credits}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-md font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {item.cc.toFixed(2)}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {item.exam.toFixed(2)}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                          {item.average.toFixed(2)}
                        </td>
                        <td className="px-gutter-lg py-gutter-md text-right">
                          <span
                            className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                              item.average >= 10
                                ? 'status-pattern-success bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0]'
                                : 'status-pattern-error bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                            }`}
                          >
                            <Icon
                              name={item.average >= 10 ? 'check_circle' : 'error'}
                              size={13}
                              className="pattern-icon"
                            />
                            <span>{item.average >= 10 ? 'Validé' : 'Rattrapage'}</span>
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
