import { useMemo, useState } from 'react';
import { COURSE_OPTIONS } from '../../data/seed';
import type { StudentGrade } from '../../data/types';
import { exportGradesCsv, exportGradesPdf } from '../../utils/exportGrades';
import { Icon } from '../Icon';

interface AdminNotesTabProps {
  grades: StudentGrade[];
  onUpdateGrade: (id: string, cc: number, exam: number, published: boolean) => void;
  onExport?: (format: 'PDF' | 'CSV', filename: string) => void;
}

type AdminSortOption = 'default' | 'coeff-desc' | 'coeff-asc' | 'avg-desc' | 'avg-asc' | 'name-asc';

export function AdminNotesTab({ grades, onUpdateGrade, onExport }: AdminNotesTabProps) {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [coeffFilter, setCoeffFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<AdminSortOption>('coeff-desc');
  const [drafts, setDrafts] = useState<Record<string, { cc: string; exam: string }>>({});

  const getCourseCoeff = (code: string) =>
    COURSE_OPTIONS.find((c) => c.code === code)?.credits ?? 3;

  const availableCoeffs = useMemo(
    () =>
      Array.from(new Set(COURSE_OPTIONS.map((c) => c.credits))).sort((a, b) => b - a),
    [],
  );

  const clampScore = (val: string, fallback: number) => {
    const parsed = Number.parseFloat(val);
    if (Number.isNaN(parsed)) return fallback;
    return Math.max(0, Math.min(20, Math.round(parsed * 100) / 100));
  };

  const visibleGrades = useMemo(() => {
    const filtered = grades.filter((g) => {
      if (courseFilter !== 'all' && g.courseCode !== courseFilter) return false;
      if (coeffFilter !== 'all' && getCourseCoeff(g.courseCode) !== Number(coeffFilter)) {
        return false;
      }
      return true;
    });

    const getLiveAvg = (g: StudentGrade) => {
      const d = drafts[g.id];
      const ccVal = d ? clampScore(d.cc, g.cc) : g.cc;
      const examVal = d ? clampScore(d.exam, g.exam) : g.exam;
      return ccVal * 0.4 + examVal * 0.6;
    };

    const sorted = [...filtered];
    switch (sortBy) {
      case 'coeff-desc':
        sorted.sort(
          (a, b) => getCourseCoeff(b.courseCode) - getCourseCoeff(a.courseCode) || getLiveAvg(b) - getLiveAvg(a),
        );
        break;
      case 'coeff-asc':
        sorted.sort(
          (a, b) => getCourseCoeff(a.courseCode) - getCourseCoeff(b.courseCode) || getLiveAvg(b) - getLiveAvg(a),
        );
        break;
      case 'avg-desc':
        sorted.sort((a, b) => getLiveAvg(b) - getLiveAvg(a));
        break;
      case 'avg-asc':
        sorted.sort((a, b) => getLiveAvg(a) - getLiveAvg(b));
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.studentName.localeCompare(b.studentName, 'fr'));
        break;
      default:
        break;
    }
    return sorted;
  }, [grades, courseFilter, coeffFilter, sortBy, drafts]);

  const getDraft = (g: StudentGrade) =>
    drafts[g.id] ?? { cc: g.cc.toString(), exam: g.exam.toString() };

  const setField = (g: StudentGrade, field: 'cc' | 'exam', value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [g.id]: {
        ...getDraft(g),
        [field]: value,
      },
    }));
  };

  const courseFilterLabel =
    courseFilter === 'all'
      ? 'Toutes les matières'
      : COURSE_OPTIONS.find((c) => c.code === courseFilter)?.label ?? courseFilter;

  const exportableGrades = useMemo(
    () =>
      visibleGrades.map((g) => {
        const d = drafts[g.id];
        if (!d) return g;
        return {
          ...g,
          cc: clampScore(d.cc, g.cc),
          exam: clampScore(d.exam, g.exam),
        };
      }),
    [visibleGrades, drafts],
  );

  const handleExportCsv = () => {
    const filename = exportGradesCsv(exportableGrades, {
      mode: 'admin',
      courseFilterLabel,
    });
    onExport?.('CSV', filename);
  };

  const handleExportPdf = () => {
    const filename = exportGradesPdf(exportableGrades, {
      mode: 'admin',
      courseFilterLabel,
    });
    onExport?.('PDF', filename);
  };

  return (
    <div className="flex flex-col gap-gutter-lg animate-surface-enter">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Saisie &amp; publication des notes
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Pondération officielle : 40 % Contrôle continu (CC) • 60 % Examen terminal
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="Filtrer par matière"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <option value="all">Toutes les matières</option>
            {COURSE_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label} (×{c.credits})
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrer par coefficient"
            value={coeffFilter}
            onChange={(e) => setCoeffFilter(e.target.value)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <option value="all">Tous coeff.</option>
            {availableCoeffs.map((coeff) => (
              <option key={coeff} value={String(coeff)}>
                Coeff. {coeff}
              </option>
            ))}
          </select>

          <select
            aria-label="Trier les notes"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as AdminSortOption)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <option value="coeff-desc">Coeff. ↓</option>
            <option value="coeff-asc">Coeff. ↑</option>
            <option value="avg-desc">Moyenne ↓</option>
            <option value="avg-asc">Moyenne ↑</option>
            <option value="name-asc">Étudiant A–Z</option>
            <option value="default">Ordre initial</option>
          </select>

          <button
            type="button"
            disabled={exportableGrades.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <Icon name="table_view" size={16} />
            <span>CSV</span>
          </button>

          <button
            type="button"
            disabled={exportableGrades.length === 0}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <Icon name="picture_as_pdf" size={16} />
            <span>PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Étudiant
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                EC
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
                  onClick={() =>
                    setSortBy((prev) => (prev === 'coeff-desc' ? 'coeff-asc' : 'coeff-desc'))
                  }
                  className="inline-flex items-center gap-1 cursor-pointer hover:text-light-primary dark:hover:text-dark-primary whitespace-nowrap"
                >
                  <span>Coeff.</span>
                  <Icon
                    name={
                      sortBy === 'coeff-desc'
                        ? 'arrow_downward'
                        : sortBy === 'coeff-asc'
                          ? 'arrow_upward'
                          : 'unfold_more'
                    }
                    size={15}
                  />
                </button>
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                CC (/20)
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Examen (/20)
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Moyenne
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Statut
              </th>
              <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {visibleGrades.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Aucune note ne correspond aux filtres sélectionnés.
                </td>
              </tr>
            ) : (
              visibleGrades.map((g) => {
                const d = getDraft(g);
                const ccVal = clampScore(d.cc, g.cc);
                const examVal = clampScore(d.exam, g.exam);
                const avg = (ccVal * 0.4 + examVal * 0.6).toFixed(2);
                const coeff = getCourseCoeff(g.courseCode);
                return (
                  <tr
                    key={g.id}
                    className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/50"
                  >
                    <td className="px-gutter-lg py-gutter-md">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {g.studentName}
                      </p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {g.matricule}
                      </p>
                    </td>
                    <td className="px-gutter-md py-gutter-md font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                      {g.courseCode}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-mono text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      ×{coeff}
                    </td>
                  <td className="px-gutter-md py-gutter-md">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      aria-label={`Note CC de ${g.studentName}`}
                      value={d.cc}
                      onChange={(e) => setField(g, 'cc', e.target.value)}
                      className="w-20 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                    />
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      aria-label={`Note Examen de ${g.studentName}`}
                      value={d.exam}
                      onChange={(e) => setField(g, 'exam', e.target.value)}
                      className="w-20 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                    />
                  </td>
                  <td className="px-gutter-md py-gutter-md font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {avg}
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                        g.published
                          ? 'status-pattern-success bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0]'
                          : 'status-pattern-warning bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
                      }`}
                    >
                      <Icon
                        name={g.published ? 'check_circle' : 'edit_note'}
                        size={13}
                        className="pattern-icon"
                      />
                      <span>{g.published ? 'Publiée' : 'Brouillon'}</span>
                    </span>
                  </td>
                  <td className="px-gutter-lg py-gutter-md text-right">
                    <button
                      type="button"
                      onClick={() => onUpdateGrade(g.id, ccVal, examVal, true)}
                      className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
                    >
                      <Icon name="save" size={16} />
                      <span>{g.published ? 'Actualiser' : 'Publier'}</span>
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
