import { useEffect, useMemo, useState } from 'react';
import { COURSE_OPTIONS } from '../../data/seed';
import type { StudentGrade } from '../../data/types';
import { Icon } from '../Icon';

interface SimulatedEntry {
  cc: number;
  exam: number;
  upcoming: boolean;
}

interface GradeSimulatorProps {
  officialGrades: StudentGrade[];
  onNotify?: (title: string, description?: string) => void;
}

const SIMULATOR_STORAGE_KEY = 'ugb_grade_simulator_v1';
const TARGET_OPTIONS = [
  { label: 'Valider', value: 10 },
  { label: 'Assez Bien', value: 12 },
  { label: 'Bien', value: 14 },
  { label: 'Très Bien', value: 16 },
];

function computeMention(gpa: number): string {
  if (gpa >= 16) return 'Très Bien';
  if (gpa >= 14) return 'Bien';
  if (gpa >= 12) return 'Assez Bien';
  if (gpa >= 10) return 'Passable';
  return 'Ajourné';
}

function clampScore(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(20, Math.round(value * 2) / 2));
}

function loadSavedEntries(): Record<string, SimulatedEntry> {
  try {
    const raw = window.localStorage.getItem(SIMULATOR_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, SimulatedEntry>;
  } catch {
    return {};
  }
}

export function GradeSimulator({ officialGrades, onNotify }: GradeSimulatorProps) {
  const [selectedTarget, setSelectedTarget] = useState<number>(14);
  const [overrides, setOverrides] = useState<Record<string, SimulatedEntry>>(() =>
    loadSavedEntries(),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SIMULATOR_STORAGE_KEY, JSON.stringify(overrides));
    } catch {
      // Ignore quota errors
    }
  }, [overrides]);

  const rows = useMemo(() => {
    return officialGrades.map((g, idx) => {
      const course = COURSE_OPTIONS.find((c) => c.code === g.courseCode);
      const saved = overrides[g.courseCode];
      const cc = saved ? saved.cc : g.cc;
      const exam = saved ? saved.exam : g.exam;
      // Default last 3 courses as "upcoming" exams so target calculator is immediately meaningful
      const upcoming = saved ? saved.upcoming : idx >= 3;
      const credits = course?.credits ?? 3;
      const simulatedAverage = cc * 0.4 + exam * 0.6;
      const officialAverage = g.cc * 0.4 + g.exam * 0.6;
      const minExamToPass = Math.max(0, (10 - cc * 0.4) / 0.6);

      return {
        courseCode: g.courseCode,
        title: course?.fullTitle ?? g.courseCode,
        ue: course?.ue ?? 'UE L2',
        credits,
        officialCc: g.cc,
        officialExam: g.exam,
        officialAverage,
        cc,
        exam,
        upcoming,
        simulatedAverage,
        minExamToPass,
      };
    });
  }, [officialGrades, overrides]);

  const totals = useMemo(() => {
    const totalCredits = rows.reduce((sum, r) => sum + r.credits, 0);
    const officialGpa =
      totalCredits > 0
        ? rows.reduce((sum, r) => sum + r.officialAverage * r.credits, 0) / totalCredits
        : 0;
    const simulatedGpa =
      totalCredits > 0
        ? rows.reduce((sum, r) => sum + r.simulatedAverage * r.credits, 0) / totalCredits
        : 0;
    const validatedCredits = rows
      .filter((r) => r.simulatedAverage >= 10)
      .reduce((sum, r) => sum + r.credits, 0);

    return {
      totalCredits,
      officialGpa,
      simulatedGpa,
      delta: simulatedGpa - officialGpa,
      validatedCredits,
      mention: computeMention(simulatedGpa),
      allValidated: totalCredits > 0 && validatedCredits === totalCredits,
    };
  }, [rows]);

  // Compute uniform exam score needed on all "upcoming" courses to reach selectedTarget
  const targetCalculation = useMemo(() => {
    const upcomingRows = rows.filter((r) => r.upcoming);
    const upcomingWeight = upcomingRows.reduce((sum, r) => sum + r.credits * 0.6, 0);
    if (upcomingRows.length === 0 || upcomingWeight === 0) {
      return { status: 'no-upcoming' as const, requiredScore: 0, upcomingCount: 0 };
    }

    const totalNeededPoints = selectedTarget * totals.totalCredits;
    const fixedPoints = rows.reduce((sum, r) => {
      if (r.upcoming) {
        return sum + r.cc * 0.4 * r.credits;
      }
      return sum + r.simulatedAverage * r.credits;
    }, 0);

    const requiredScore = (totalNeededPoints - fixedPoints) / upcomingWeight;

    if (requiredScore <= 0) {
      return {
        status: 'secured' as const,
        requiredScore: 0,
        upcomingCount: upcomingRows.length,
      };
    }
    if (requiredScore > 20) {
      return {
        status: 'unreachable' as const,
        requiredScore,
        upcomingCount: upcomingRows.length,
      };
    }
    return {
      status: 'achievable' as const,
      requiredScore,
      upcomingCount: upcomingRows.length,
    };
  }, [rows, selectedTarget, totals.totalCredits]);

  const updateRow = (
    courseCode: string,
    patch: Partial<SimulatedEntry>,
    fallback: SimulatedEntry,
  ) => {
    setOverrides((prev) => {
      const current = prev[courseCode] ?? fallback;
      return {
        ...prev,
        [courseCode]: {
          cc: patch.cc !== undefined ? clampScore(patch.cc) : current.cc,
          exam: patch.exam !== undefined ? clampScore(patch.exam) : current.exam,
          upcoming: patch.upcoming !== undefined ? patch.upcoming : current.upcoming,
        },
      };
    });
  };

  const applyTargetScenario = () => {
    if (targetCalculation.status !== 'achievable' && targetCalculation.status !== 'secured') {
      return;
    }
    const targetExam = Math.min(20, Math.max(0, Math.round(targetCalculation.requiredScore * 2) / 2));
    setOverrides((prev) => {
      const next = { ...prev };
      for (const r of rows) {
        if (r.upcoming) {
          next[r.courseCode] = {
            cc: r.cc,
            exam: targetExam,
            upcoming: true,
          };
        }
      }
      return next;
    });
    onNotify?.(
      `Scénario ${selectedTarget}/20 appliqué`,
      `${targetExam.toFixed(1)} / 20 appliqué aux ${targetCalculation.upcomingCount} examens à venir.`,
    );
  };

  const handleReset = () => {
    setOverrides({});
    try {
      window.localStorage.removeItem(SIMULATOR_STORAGE_KEY);
    } catch {
      // Ignore
    }
    onNotify?.('Simulateur réinitialisé', 'Valeurs restaurées depuis le relevé officiel.');
  };

  const deltaLabel =
    Math.abs(totals.delta) < 0.01
      ? 'Identique au relevé officiel'
      : `${totals.delta > 0 ? '+' : ''}${totals.delta.toFixed(2)} pt vs relevé`;

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Live Simulation KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Moyenne simulée S4
          </span>
          <p className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
            {totals.simulatedGpa.toFixed(2)}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {deltaLabel}
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Crédits ECTS projetés
          </span>
          <p
            className={`font-mono text-display-lg tabular-nums ${
              totals.allValidated
                ? 'text-success dark:text-[#7CD99A]'
                : 'text-warning dark:text-dark-secondary'
            }`}
          >
            {totals.validatedCredits} / {totals.totalCredits}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {totals.allValidated
              ? 'Semestre entièrement validé'
              : 'Rattrapage nécessaire sur certains EC'}
          </span>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Mention projetée
          </span>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            {totals.mention}
          </p>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {totals.simulatedGpa >= 10
              ? 'Validation anticipée (≥ 10,00)'
              : 'Sous le seuil de validation'}
          </span>
        </article>
      </div>

      {/* Goal Target Calculator */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Objectif de validation du semestre
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Calculez la note uniforme à obtenir sur vos examens marqués « À venir ».
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer whitespace-nowrap"
          >
            <Icon name="restart_alt" size={16} />
            <span>Réinitialiser</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant w-fit">
          {TARGET_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSelectedTarget(opt.value)}
              className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap tabular-nums ${
                selectedTarget === opt.value
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {opt.label} ({opt.value}/20)
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container rounded-md p-gutter-md">
          <div className="flex items-start gap-gutter-sm min-w-0 flex-1">
            <Icon
              name={
                targetCalculation.status === 'secured'
                  ? 'verified'
                  : targetCalculation.status === 'unreachable'
                    ? 'warning'
                    : targetCalculation.status === 'no-upcoming'
                      ? 'info'
                      : 'calculate'
              }
              size={20}
              className={`mt-0.5 ${
                targetCalculation.status === 'secured'
                  ? 'text-success dark:text-[#7CD99A]'
                  : targetCalculation.status === 'unreachable'
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-light-primary dark:text-dark-primary'
              }`}
            />
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              {targetCalculation.status === 'no-upcoming' &&
                'Marquez au moins un EC « À venir » ci-dessous pour simuler une cible d’examen.'}
              {targetCalculation.status === 'secured' &&
                `Objectif de ${selectedTarget}/20 déjà sécurisé avec vos notes actuelles, même avec 0,00/20 aux ${targetCalculation.upcomingCount} examens à venir.`}
              {targetCalculation.status === 'unreachable' &&
                `L’objectif de ${selectedTarget}/20 est hors de portée avec les notes figées (nécessiterait ${targetCalculation.requiredScore.toFixed(2)}/20 aux examens à venir).`}
              {targetCalculation.status === 'achievable' && (
                <>
                  Il vous faut en moyenne{' '}
                  <strong className="font-mono text-light-primary dark:text-dark-primary tabular-nums">
                    {targetCalculation.requiredScore.toFixed(2)} / 20
                  </strong>{' '}
                  sur vos {targetCalculation.upcomingCount} examens à venir pour atteindre{' '}
                  <span className="font-mono tabular-nums">{selectedTarget}/20</span>.
                </>
              )}
            </p>
          </div>

          {(targetCalculation.status === 'achievable' ||
            targetCalculation.status === 'secured') && (
            <button
              type="button"
              onClick={applyTargetScenario}
              className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="auto_fix_high" size={16} />
              <span>Appliquer aux examens</span>
            </button>
          )}
        </div>
      </section>

      {/* Per-EC Interactive Sliders */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Simulation par matière (40 % CC • 60 % Examen)
          </h2>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sauvegardé localement pour consultation hors ligne
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
          {rows.map((row) => {
            const passed = row.simulatedAverage >= 10;
            const fallback: SimulatedEntry = {
              cc: row.cc,
              exam: row.exam,
              upcoming: row.upcoming,
            };

            return (
              <article
                key={row.courseCode}
                className={`h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md ${
                  row.upcoming
                    ? 'border-light-primary/40 dark:border-dark-primary/40'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                          {row.courseCode}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {row.credits} crédits
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {row.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateRow(
                          row.courseCode,
                          { upcoming: !row.upcoming },
                          fallback,
                        )
                      }
                      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm cursor-pointer whitespace-nowrap shrink-0 border ${
                        row.upcoming
                          ? 'bg-light-secondary-container text-light-on-secondary-container border-[#E9C98E] dark:bg-dark-secondary-container dark:text-dark-on-secondary-container dark:border-dark-secondary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <Icon name={row.upcoming ? 'schedule' : 'lock'} size={13} />
                      <span>{row.upcoming ? 'À venir' : 'Passé'}</span>
                    </button>
                  </div>

                  {/* CC & Exam Inputs */}
                  <div className="grid grid-cols-12 gap-gutter-md items-center pt-1">
                    <div className="col-span-4 flex flex-col gap-1">
                      <label
                        htmlFor={`sim-cc-${row.courseCode}`}
                        className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      >
                        CC (40 %)
                      </label>
                      <input
                        id={`sim-cc-${row.courseCode}`}
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        value={row.cc}
                        onChange={(e) =>
                          updateRow(
                            row.courseCode,
                            { cc: Number.parseFloat(e.target.value) },
                            fallback,
                          )
                        }
                        className="w-full rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      />
                    </div>

                    <div className="col-span-8 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`sim-exam-${row.courseCode}`}
                          className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                        >
                          Examen simulé (60 %)
                        </label>
                        <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                          {row.exam.toFixed(1)} / 20
                        </span>
                      </div>
                      <input
                        id={`sim-exam-${row.courseCode}`}
                        type="range"
                        min={0}
                        max={20}
                        step={0.5}
                        value={row.exam}
                        onChange={(e) =>
                          updateRow(
                            row.courseCode,
                            { exam: Number.parseFloat(e.target.value) },
                            fallback,
                          )
                        }
                        className="w-full accent-[#8B1E1E] dark:accent-[#FFB3AD] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Row */}
                <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    Min. examen pour 10 :{' '}
                    <strong className="font-mono text-light-on-surface dark:text-dark-on-surface">
                      {row.minExamToPass.toFixed(2)}/20
                    </strong>
                  </span>
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                      {row.simulatedAverage.toFixed(2)}
                    </span>
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                        passed
                          ? 'status-pattern-success bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0]'
                          : 'status-pattern-error bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                      }`}
                    >
                      <Icon
                        name={passed ? 'check_circle' : 'error'}
                        size={13}
                        className="pattern-icon"
                      />
                      <span>{passed ? 'Validé' : 'Rattrapage'}</span>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
