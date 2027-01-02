import { useEffect, useMemo, useState } from 'react';
import { COURSE_OPTIONS } from '../../data/seed';
import type { StudentGrade } from '../../data/types';
import { Icon } from '../Icon';

interface GpaCalculatorProps {
  allGrades: StudentGrade[];
  onNotify?: (title: string, description?: string) => void;
}

type GpaScaleId = 'standard' | 'strict';

interface CourseOverride {
  cc?: number;
  exam?: number;
  credits?: number;
  included?: boolean;
}

interface CustomCourseRow {
  id: string;
  courseCode: string;
  title: string;
  credits: number;
  cc: number;
  exam: number;
  included: boolean;
}

interface SavedCalculatorState {
  scale: GpaScaleId;
  includeDrafts: boolean;
  priorCredits: number;
  priorAverage: number;
  overrides: Record<string, Record<string, CourseOverride>>;
  customCourses: CustomCourseRow[];
}

const STORAGE_KEY = 'ugb_gpa_calculator_v1';

const DEFAULT_SAVED: SavedCalculatorState = {
  scale: 'standard',
  includeDrafts: false,
  priorCredits: 90,
  priorAverage: 13.2,
  overrides: {},
  customCourses: [],
};

function loadSavedState(): SavedCalculatorState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVED;
    const parsed = JSON.parse(raw) as Partial<SavedCalculatorState>;
    return {
      scale: parsed.scale === 'strict' ? 'strict' : 'standard',
      includeDrafts: Boolean(parsed.includeDrafts),
      priorCredits:
        typeof parsed.priorCredits === 'number' && !Number.isNaN(parsed.priorCredits)
          ? Math.max(0, Math.min(180, parsed.priorCredits))
          : 90,
      priorAverage:
        typeof parsed.priorAverage === 'number' && !Number.isNaN(parsed.priorAverage)
          ? Math.max(0, Math.min(20, parsed.priorAverage))
          : 13.2,
      overrides: parsed.overrides ?? {},
      customCourses: Array.isArray(parsed.customCourses) ? parsed.customCourses : [],
    };
  } catch {
    return DEFAULT_SAVED;
  }
}

function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val * 100) / 100));
}

function convertToGpa(
  score20: number,
  scale: GpaScaleId,
): { points: number; letter: string } {
  if (scale === 'strict') {
    if (score20 >= 16) return { points: 4.0, letter: 'A' };
    if (score20 >= 14) return { points: 3.7, letter: 'A-' };
    if (score20 >= 13) return { points: 3.3, letter: 'B+' };
    if (score20 >= 12) return { points: 3.0, letter: 'B' };
    if (score20 >= 11) return { points: 2.5, letter: 'C+' };
    if (score20 >= 10) return { points: 2.0, letter: 'C' };
    return { points: 0.0, letter: 'F' };
  }
  if (score20 >= 16) return { points: 4.0, letter: 'A' };
  if (score20 >= 14) return { points: 3.5, letter: 'B+' };
  if (score20 >= 12) return { points: 3.0, letter: 'B' };
  if (score20 >= 10) return { points: 2.0, letter: 'C' };
  return { points: 0.0, letter: 'F' };
}

function getMention(score20: number): string {
  if (score20 >= 16) return 'Très Bien';
  if (score20 >= 14) return 'Bien';
  if (score20 >= 12) return 'Assez Bien';
  if (score20 >= 10) return 'Passable';
  return 'Ajourné';
}

export function GpaCalculator({ allGrades, onNotify }: GpaCalculatorProps) {
  const students = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of allGrades) {
      if (!map.has(g.matricule)) {
        map.set(g.matricule, g.studentName);
      }
    }
    return Array.from(map.entries()).map(([matricule, name]) => ({
      matricule,
      name,
    }));
  }, [allGrades]);

  const [selectedMatricule, setSelectedMatricule] = useState<string>(
    students.find((s) => s.matricule === 'P32-1048')?.matricule ??
      students[0]?.matricule ??
      '',
  );
  const [saved, setSaved] = useState<SavedCalculatorState>(() => loadSavedState());

  // New custom course draft form
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCredits, setNewCredits] = useState('2');
  const [newCc, setNewCc] = useState('14');
  const [newExam, setNewExam] = useState('13');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore quota errors
    }
  }, [saved]);

  const recordedRows = useMemo(() => {
    const studentOverrides = saved.overrides[selectedMatricule] ?? {};
    return allGrades
      .filter(
        (g) =>
          g.matricule === selectedMatricule && (saved.includeDrafts || g.published),
      )
      .map((g) => {
        const course = COURSE_OPTIONS.find((c) => c.code === g.courseCode);
        const ov = studentOverrides[g.courseCode] ?? {};
        const cc = ov.cc ?? g.cc;
        const exam = ov.exam ?? g.exam;
        const credits = ov.credits ?? course?.credits ?? 3;
        const included = ov.included ?? true;
        const average = cc * 0.4 + exam * 0.6;
        const gpa = convertToGpa(average, saved.scale);
        return {
          id: g.id,
          source: 'recorded' as const,
          courseCode: g.courseCode,
          title: course?.fullTitle ?? g.courseCode,
          ue: course?.ue ?? 'UE L2',
          published: g.published,
          cc,
          exam,
          credits,
          included,
          average,
          gpaPoints: gpa.points,
          letter: gpa.letter,
        };
      });
  }, [allGrades, selectedMatricule, saved]);

  const customRows = useMemo(
    () =>
      saved.customCourses.map((c) => {
        const average = c.cc * 0.4 + c.exam * 0.6;
        const gpa = convertToGpa(average, saved.scale);
        return {
          id: c.id,
          source: 'custom' as const,
          courseCode: c.courseCode,
          title: c.title,
          ue: 'UE personnalisée',
          published: true,
          cc: c.cc,
          exam: c.exam,
          credits: c.credits,
          included: c.included,
          average,
          gpaPoints: gpa.points,
          letter: gpa.letter,
        };
      }),
    [saved.customCourses, saved.scale],
  );

  const allRows = useMemo(
    () => [...recordedRows, ...customRows],
    [recordedRows, customRows],
  );

  const stats = useMemo(() => {
    const active = allRows.filter((r) => r.included);
    const totalCredits = active.reduce((sum, r) => sum + r.credits, 0);
    const weightedPoints20 = active.reduce((sum, r) => sum + r.average * r.credits, 0);
    const weightedPointsGpa = active.reduce(
      (sum, r) => sum + r.gpaPoints * r.credits,
      0,
    );
    const validatedCredits = active
      .filter((r) => r.average >= 10)
      .reduce((sum, r) => sum + r.credits, 0);
    const pendingCredits = Math.max(0, totalCredits - validatedCredits);

    const avg20 = totalCredits > 0 ? weightedPoints20 / totalCredits : 0;
    const gpa4 = totalCredits > 0 ? weightedPointsGpa / totalCredits : 0;

    // Cumulative projection with prior semesters (S1-S3)
    const cumTotalCredits = saved.priorCredits + totalCredits;
    const cumValidatedCredits = saved.priorCredits + validatedCredits;
    const cumAvg20 =
      cumTotalCredits > 0
        ? (saved.priorAverage * saved.priorCredits + weightedPoints20) / cumTotalCredits
        : 0;
    const priorGpa4 = convertToGpa(saved.priorAverage, saved.scale).points;
    const cumGpa4 =
      cumTotalCredits > 0
        ? (priorGpa4 * saved.priorCredits + weightedPointsGpa) / cumTotalCredits
        : 0;

    const licenceProgressPct = Math.min(100, Math.round((cumValidatedCredits / 180) * 100));

    return {
      activeCount: active.length,
      totalCredits,
      validatedCredits,
      pendingCredits,
      weightedPoints20,
      avg20,
      gpa4,
      mention: getMention(avg20),
      letter: convertToGpa(avg20, saved.scale).letter,
      cumValidatedCredits,
      cumTotalCredits,
      cumAvg20,
      cumGpa4,
      licenceProgressPct,
    };
  }, [allRows, saved.priorCredits, saved.priorAverage, saved.scale]);

  const updateRecordedOverride = (courseCode: string, patch: CourseOverride) => {
    setSaved((prev) => {
      const currentForStudent = prev.overrides[selectedMatricule] ?? {};
      const currentCourse = currentForStudent[courseCode] ?? {};
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [selectedMatricule]: {
            ...currentForStudent,
            [courseCode]: { ...currentCourse, ...patch },
          },
        },
      };
    });
  };

  const updateCustomCourse = (id: string, patch: Partial<CustomCourseRow>) => {
    setSaved((prev) => ({
      ...prev,
      customCourses: prev.customCourses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const removeCustomCourse = (id: string) => {
    setSaved((prev) => ({
      ...prev,
      customCourses: prev.customCourses.filter((c) => c.id !== id),
    }));
    onNotify?.('Matière personnalisée retirée');
  };

  const handleAddCustomCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCode.trim().toUpperCase() || `OPT-${saved.customCourses.length + 1}`;
    const title = newTitle.trim();
    if (!title) return;
    const entry: CustomCourseRow = {
      id: `custom-${Date.now()}`,
      courseCode: code,
      title,
      credits: Math.round(clamp(Number.parseFloat(newCredits), 1, 10)),
      cc: clamp(Number.parseFloat(newCc), 0, 20),
      exam: clamp(Number.parseFloat(newExam), 0, 20),
      included: true,
    };
    setSaved((prev) => ({
      ...prev,
      customCourses: [...prev.customCourses, entry],
    }));
    setNewCode('');
    setNewTitle('');
    setNewCredits('2');
    onNotify?.('Matière ajoutée au calculateur', `${code} • ${title} (${entry.credits} ECTS)`);
  };

  const handleReset = () => {
    setSaved((prev) => {
      const nextOverrides = { ...prev.overrides };
      delete nextOverrides[selectedMatricule];
      return {
        ...prev,
        overrides: nextOverrides,
        customCourses: [],
        priorCredits: 90,
        priorAverage: 13.2,
      };
    });
    onNotify?.(
      'Calculateur réinitialisé',
      'Notes et crédits restaurés à partir du dossier officiel.',
    );
  };

  const scaleRows =
    saved.scale === 'strict'
      ? [
          { range: '16,00 – 20,00', gpa: '4.00', letter: 'A', label: 'Très Bien' },
          { range: '14,00 – 15,99', gpa: '3.70', letter: 'A-', label: 'Bien' },
          { range: '13,00 – 13,99', gpa: '3.30', letter: 'B+', label: 'Assez Bien +' },
          { range: '12,00 – 12,99', gpa: '3.00', letter: 'B', label: 'Assez Bien' },
          { range: '11,00 – 11,99', gpa: '2.50', letter: 'C+', label: 'Passable +' },
          { range: '10,00 – 10,99', gpa: '2.00', letter: 'C', label: 'Passable' },
          { range: '0,00 – 9,99', gpa: '0.00', letter: 'F', label: 'Ajourné' },
        ]
      : [
          { range: '16,00 – 20,00', gpa: '4.00', letter: 'A', label: 'Très Bien' },
          { range: '14,00 – 15,99', gpa: '3.50', letter: 'B+', label: 'Bien' },
          { range: '12,00 – 13,99', gpa: '3.00', letter: 'B', label: 'Assez Bien' },
          { range: '10,00 – 11,99', gpa: '2.00', letter: 'C', label: 'Passable' },
          { range: '0,00 – 9,99', gpa: '0.00', letter: 'F', label: 'Ajourné' },
        ];

  const selectedStudentName =
    students.find((s) => s.matricule === selectedMatricule)?.name ?? selectedMatricule;

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Control Header */}
      <section className="print:hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Dossier étudiant
            </span>
            <select
              value={selectedMatricule}
              onChange={(e) => setSelectedMatricule(e.target.value)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              {students.map((s) => (
                <option key={s.matricule} value={s.matricule}>
                  {s.name} ({s.matricule})
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Barème GPA / 4.0
            </span>
            <div
              role="radiogroup"
              aria-label="Barème de conversion GPA"
              className="inline-flex p-0.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'strict', label: 'Détaillé (+/-)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={saved.scale === opt.id}
                  onClick={() => setSaved((prev) => ({ ...prev, scale: opt.id }))}
                  className={`px-gutter-sm py-1 rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap ${
                    saved.scale === opt.id
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-gutter-xs mt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={saved.includeDrafts}
              onChange={(e) =>
                setSaved((prev) => ({ ...prev, includeDrafts: e.target.checked }))
              }
              className="w-4 h-4 accent-[#8B1E1E] cursor-pointer"
            />
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Inclure les brouillons non publiés
            </span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer whitespace-nowrap"
        >
          <Icon name="restart_alt" size={16} />
          <span>Réinitialiser</span>
        </button>
      </section>

      {/* Core KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch print-kpi-grid">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            GPA international (/4.00)
          </span>
          <div className="flex items-baseline gap-gutter-sm">
            <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
              {stats.gpa4.toFixed(2)}
            </p>
            <span className="px-gutter-sm py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-mono text-label-md">
              {stats.letter}
            </span>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {selectedStudentName} • Barème {saved.scale === 'strict' ? 'détaillé' : 'standard'}
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Moyenne pondérée (/20)
          </span>
          <p className="font-mono text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {stats.avg20.toFixed(2)}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Mention : {stats.mention} • {stats.weightedPoints20.toFixed(1)} pts /{' '}
            {stats.totalCredits} cr.
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Crédits académiques validés
          </span>
          <p
            className={`font-mono text-display-lg tabular-nums ${
              stats.pendingCredits === 0 && stats.totalCredits > 0
                ? 'text-success dark:text-[#7CD99A]'
                : 'text-warning dark:text-dark-secondary'
            }`}
          >
            {stats.validatedCredits} / {stats.totalCredits}
          </p>
          <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden mt-1">
            <div
              className={`h-full rounded-full transition-all ${
                stats.pendingCredits === 0 && stats.totalCredits > 0
                  ? 'bg-success dark:bg-[#7CD99A]'
                  : 'bg-light-primary dark:bg-dark-primary'
              }`}
              style={{
                width: `${
                  stats.totalCredits > 0
                    ? Math.round((stats.validatedCredits / stats.totalCredits) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {stats.pendingCredits > 0
              ? `${stats.pendingCredits} ECTS à rattraper`
              : `${stats.activeCount} matière(s) incluse(s)`}
          </span>
        </article>
      </div>

      {/* Cumulative Licence Projection (S1-S4) */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Calcul cumulatif Licence (S1 à S4 — objectif 180 ECTS)
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Combinez vos acquis des semestres précédents avec les crédits du semestre en cours.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-end">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Crédits acquis (S1–S3)
            </span>
            <input
              type="number"
              min={0}
              max={180}
              step={1}
              value={saved.priorCredits}
              onChange={(e) =>
                setSaved((prev) => ({
                  ...prev,
                  priorCredits: Math.round(clamp(Number.parseFloat(e.target.value), 0, 180)),
                }))
              }
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Moyenne antérieure (/20)
            </span>
            <input
              type="number"
              min={0}
              max={20}
              step={0.1}
              value={saved.priorAverage}
              onChange={(e) =>
                setSaved((prev) => ({
                  ...prev,
                  priorAverage: clamp(Number.parseFloat(e.target.value), 0, 20),
                }))
              }
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
          </label>

          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cumulatif /20 &amp; GPA
            </p>
            <p className="font-mono text-title-lg text-light-primary dark:text-dark-primary tabular-nums mt-0.5">
              {stats.cumAvg20.toFixed(2)}/20 • {stats.cumGpa4.toFixed(2)}
            </p>
          </div>

          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Progression Licence ({stats.licenceProgressPct}%)
            </p>
            <p className="font-mono text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {stats.cumValidatedCredits} / 180 ECTS
            </p>
          </div>
        </div>
      </section>

      {/* Weighted Course Breakdown Table */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Détail du calcul pondéré par matière
          </h2>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Modifiez les notes ou crédits sans altérer le relevé officiel
          </span>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto print-table-wrap">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant w-10">
                  Incl.
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Matière / EC
                </th>
                <th className="px-gutter-sm py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Crédits
                </th>
                <th className="px-gutter-sm py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  CC (/20)
                </th>
                <th className="px-gutter-sm py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Examen (/20)
                </th>
                <th className="px-gutter-sm py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Moy. /20
                </th>
                <th className="px-gutter-sm py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  GPA
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Pts / Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {allRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Aucune note publiée pour cet étudiant. Activez « Inclure les brouillons » ou ajoutez une matière ci-dessous.
                  </td>
                </tr>
              ) : (
                allRows.map((row) => (
                  <tr
                    key={`${row.source}-${row.id}`}
                    className={!row.included ? 'opacity-50' : undefined}
                  >
                    <td className="px-gutter-md py-gutter-sm">
                      <input
                        type="checkbox"
                        checked={row.included}
                        aria-label={`Inclure ${row.courseCode} dans le calcul`}
                        onChange={(e) =>
                          row.source === 'recorded'
                            ? updateRecordedOverride(row.courseCode, {
                                included: e.target.checked,
                              })
                            : updateCustomCourse(row.id, { included: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#8B1E1E] cursor-pointer"
                      />
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        {row.courseCode} • {row.title}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {row.ue}
                        {!row.published ? ' • Brouillon' : ''}
                      </p>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm">
                      <input
                        type="number"
                        min={1}
                        max={12}
                        step={1}
                        aria-label={`Crédits de ${row.courseCode}`}
                        value={row.credits}
                        onChange={(e) => {
                          const credits = Math.round(
                            clamp(Number.parseFloat(e.target.value), 1, 12),
                          );
                          if (row.source === 'recorded') {
                            updateRecordedOverride(row.courseCode, { credits });
                          } else {
                            updateCustomCourse(row.id, { credits });
                          }
                        }}
                        className="w-16 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 py-1 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      />
                    </td>
                    <td className="px-gutter-sm py-gutter-sm">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        aria-label={`CC de ${row.courseCode}`}
                        value={row.cc}
                        onChange={(e) => {
                          const cc = clamp(Number.parseFloat(e.target.value), 0, 20);
                          if (row.source === 'recorded') {
                            updateRecordedOverride(row.courseCode, { cc });
                          } else {
                            updateCustomCourse(row.id, { cc });
                          }
                        }}
                        className="w-18 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 py-1 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      />
                    </td>
                    <td className="px-gutter-sm py-gutter-sm">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        aria-label={`Examen de ${row.courseCode}`}
                        value={row.exam}
                        onChange={(e) => {
                          const exam = clamp(Number.parseFloat(e.target.value), 0, 20);
                          if (row.source === 'recorded') {
                            updateRecordedOverride(row.courseCode, { exam });
                          } else {
                            updateCustomCourse(row.id, { exam });
                          }
                        }}
                        className="w-18 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 py-1 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      />
                    </td>
                    <td className="px-gutter-sm py-gutter-sm font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                      {row.average.toFixed(2)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm font-mono text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap">
                      {row.gpaPoints.toFixed(1)} ({row.letter})
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      <div className="inline-flex items-center gap-gutter-xs justify-end">
                        <span className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {(row.average * row.credits).toFixed(1)}
                        </span>
                        {row.source === 'custom' && (
                          <button
                            type="button"
                            onClick={() => removeCustomCourse(row.id)}
                            aria-label={`Retirer ${row.courseCode}`}
                            className="p-1 text-light-error dark:text-dark-error hover:bg-light-error-container/40 rounded-sm cursor-pointer"
                          >
                            <Icon name="delete" size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Custom Course + Scale Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={handleAddCustomCourse}
          className="print:hidden lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div>
            <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Ajouter une matière ou UE optionnelle
            </h3>
            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ex. Anglais scientifique, Projet tutoré, Sport universitaire ou rattrapage.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-gutter-sm">
            <input
              type="text"
              placeholder="Code (ex. ANG-201)"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className="col-span-1 sm:col-span-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            <input
              type="text"
              required
              placeholder="Intitulé de la matière"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="col-span-1 sm:col-span-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            <input
              type="number"
              min={1}
              max={10}
              aria-label="Crédits de la nouvelle matière"
              placeholder="Cr."
              value={newCredits}
              onChange={(e) => setNewCredits(e.target.value)}
              className="col-span-1 sm:col-span-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
            <input
              type="number"
              min={0}
              max={20}
              step={0.5}
              aria-label="Note CC"
              placeholder="CC /20"
              value={newCc}
              onChange={(e) => setNewCc(e.target.value)}
              className="col-span-1 sm:col-span-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
            <input
              type="number"
              min={0}
              max={20}
              step={0.5}
              aria-label="Note Examen"
              placeholder="Examen /20"
              value={newExam}
              onChange={(e) => setNewExam(e.target.value)}
              className="col-span-1 sm:col-span-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-1.5 font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
            <button
              type="submit"
              className="col-span-2 sm:col-span-4 inline-flex items-center justify-center gap-1 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-1.5 font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
            >
              <Icon name="add" size={17} />
              <span>Ajouter</span>
            </button>
          </div>
        </form>

        <section className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            Table de correspondance UGB / GPA
          </h3>
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {scaleRows.map((row) => (
              <div
                key={row.letter}
                className="py-1.5 flex items-center justify-between gap-gutter-sm font-body text-label-sm"
              >
                <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {row.range}
                </span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {row.label}
                </span>
                <span className="font-mono text-light-primary dark:text-dark-primary tabular-nums font-semibold">
                  {row.gpa} ({row.letter})
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
