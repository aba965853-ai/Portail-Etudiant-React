import { COURSE_OPTIONS } from '../../data/seed';
import type { StudentGrade } from '../../data/types';
import { exportGradesCsv, exportGradesPdf } from '../../utils/exportGrades';
import { Icon } from '../Icon';

interface NotesViewProps {
  grades: StudentGrade[];
  onExport?: (format: 'PDF' | 'CSV', filename: string) => void;
}

export function NotesView({ grades, onExport }: NotesViewProps) {
  // Show published transcript for the reference student profile (Aïssatou Diallo • P32-1048)
  const studentGrades = grades.filter((g) => g.matricule === 'P32-1048' && g.published);

  const enriched = studentGrades.map((g) => {
    const course = COURSE_OPTIONS.find((c) => c.code === g.courseCode);
    const average = g.cc * 0.4 + g.exam * 0.6;
    return {
      ...g,
      title: course?.fullTitle || g.courseCode,
      ue: course?.ue || 'UE L2',
      credits: course?.credits || 3,
      average,
    };
  });

  const totalCredits = enriched.reduce((sum, item) => sum + item.credits, 0);
  const weightedGpa =
    totalCredits > 0
      ? enriched.reduce((sum, item) => sum + item.average * item.credits, 0) / totalCredits
      : 0;
  const validatedCredits = enriched
    .filter((item) => item.average >= 10)
    .reduce((sum, item) => sum + item.credits, 0);

  const handleExportPdf = () => {
    const filename = exportGradesPdf(studentGrades, {
      mode: 'student',
      studentName: 'Aïssatou Diallo',
      matricule: 'P32-1048',
    });
    onExport?.('PDF', filename);
  };

  const handleExportCsv = () => {
    const filename = exportGradesCsv(studentGrades, {
      mode: 'student',
      studentName: 'Aïssatou Diallo',
      matricule: 'P32-1048',
    });
    onExport?.('CSV', filename);
  };

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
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
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              disabled={studentGrades.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <Icon name="table_view" size={16} />
              <span>Exporter CSV</span>
            </button>
            <button
              type="button"
              disabled={studentGrades.length === 0}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <Icon name="picture_as_pdf" size={16} />
              <span>Télécharger PDF</span>
            </button>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Matière / EC
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Crédits
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                CC (40 %)
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Examen (60 %)
              </th>
              <th className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Moyenne
              </th>
              <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                Résultat
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {enriched.map((item) => (
              <tr key={item.id}>
                <td className="px-gutter-lg py-gutter-md">
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {item.courseCode} • {item.title}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.ue}
                  </p>
                </td>
                <td className="px-gutter-md py-gutter-md font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {item.credits}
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
                    className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                      item.average >= 10
                        ? 'bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0]'
                        : 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                    }`}
                  >
                    {item.average >= 10 ? 'Validé' : 'Rattrapage'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
