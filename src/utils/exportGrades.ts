import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { COURSE_OPTIONS } from '../data/seed';
import type { StudentGrade } from '../data/types';

export interface ExportGradesOptions {
  mode: 'student' | 'admin';
  studentName?: string;
  matricule?: string;
  courseFilterLabel?: string;
}

interface EnrichedGradeRow {
  matricule: string;
  studentName: string;
  courseCode: string;
  title: string;
  ue: string;
  credits: number;
  cc: number;
  exam: number;
  average: number;
  published: boolean;
  resultLabel: string;
}

function enrichGrades(grades: StudentGrade[]): EnrichedGradeRow[] {
  return grades.map((g) => {
    const course = COURSE_OPTIONS.find((c) => c.code === g.courseCode);
    const average = g.cc * 0.4 + g.exam * 0.6;
    return {
      matricule: g.matricule,
      studentName: g.studentName,
      courseCode: g.courseCode,
      title: course?.fullTitle ?? g.courseCode,
      ue: course?.ue ?? 'UE L2',
      credits: course?.credits ?? 3,
      cc: g.cc,
      exam: g.exam,
      average,
      published: g.published,
      resultLabel: average >= 10 ? 'Validé' : 'Rattrapage',
    };
  });
}

function computeMention(gpa: number): string {
  if (gpa >= 16) return 'Très Bien';
  if (gpa >= 14) return 'Bien';
  if (gpa >= 12) return 'Assez Bien';
  if (gpa >= 10) return 'Passable';
  return 'Ajourné';
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[;"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateFr(): string {
  return new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportGradesCsv(
  grades: StudentGrade[],
  options: ExportGradesOptions,
): string {
  const rows = enrichGrades(grades);
  const totalCredits = rows.reduce((sum, r) => sum + r.credits, 0);
  const weightedGpa =
    totalCredits > 0
      ? rows.reduce((sum, r) => sum + r.average * r.credits, 0) / totalCredits
      : 0;
  const validatedCredits = rows
    .filter((r) => r.average >= 10)
    .reduce((sum, r) => sum + r.credits, 0);

  const lines: string[] = [];

  if (options.mode === 'student') {
    lines.push(
      ['Université Gaston Berger de Saint-Louis — UFR SAT', 'Relevé de notes provisoire (S4)']
        .map(escapeCsvCell)
        .join(';'),
    );
    lines.push(
      [
        `Étudiant : ${options.studentName ?? 'Aïssatou Diallo'}`,
        `Matricule : ${options.matricule ?? 'P32-1048'}`,
        'Année : 2025-2026',
        `Édité le : ${formatDateFr()}`,
      ]
        .map(escapeCsvCell)
        .join(';'),
    );
    lines.push('');
    lines.push(
      [
        'Code EC',
        'Intitulé',
        'UE',
        'Crédits',
        'CC (40%)',
        'Examen (60%)',
        'Moyenne (/20)',
        'Résultat',
      ]
        .map(escapeCsvCell)
        .join(';'),
    );

    for (const r of rows) {
      lines.push(
        [
          r.courseCode,
          r.title,
          r.ue,
          r.credits,
          r.cc.toFixed(2).replace('.', ','),
          r.exam.toFixed(2).replace('.', ','),
          r.average.toFixed(2).replace('.', ','),
          r.resultLabel,
        ]
          .map(escapeCsvCell)
          .join(';'),
      );
    }

    lines.push('');
    lines.push(
      [
        'Synthèse S4',
        `Mention : ${computeMention(weightedGpa)}`,
        '',
        `${validatedCredits}/${totalCredits}`,
        '',
        '',
        weightedGpa.toFixed(2).replace('.', ','),
        '',
      ]
        .map(escapeCsvCell)
        .join(';'),
    );
  } else {
    lines.push(
      [
        'Université Gaston Berger de Saint-Louis — UFR SAT',
        `État des notes (${options.courseFilterLabel ?? 'Toutes les matières'})`,
      ]
        .map(escapeCsvCell)
        .join(';'),
    );
    lines.push(
      ['Année : 2025-2026 • Semestre 4', `Édité le : ${formatDateFr()}`]
        .map(escapeCsvCell)
        .join(';'),
    );
    lines.push('');
    lines.push(
      [
        'Matricule',
        'Étudiant',
        'Code EC',
        'Intitulé',
        'Crédits',
        'CC (40%)',
        'Examen (60%)',
        'Moyenne (/20)',
        'Publication',
        'Résultat',
      ]
        .map(escapeCsvCell)
        .join(';'),
    );

    for (const r of rows) {
      lines.push(
        [
          r.matricule,
          r.studentName,
          r.courseCode,
          r.title,
          r.credits,
          r.cc.toFixed(2).replace('.', ','),
          r.exam.toFixed(2).replace('.', ','),
          r.average.toFixed(2).replace('.', ','),
          r.published ? 'Publiée' : 'Brouillon',
          r.resultLabel,
        ]
          .map(escapeCsvCell)
          .join(';'),
      );
    }
  }

  const filename =
    options.mode === 'student'
      ? `releve-notes-${slugify(options.matricule ?? 'etudiant')}-s4.csv`
      : `etat-notes-${slugify(options.courseFilterLabel ?? 'toutes-matieres')}-s4.csv`;

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, filename);
  return filename;
}

export function exportGradesPdf(
  grades: StudentGrade[],
  options: ExportGradesOptions,
): string {
  const rows = enrichGrades(grades);
  const doc = new jsPDF({
    orientation: options.mode === 'admin' ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;

  const bordeaux: [number, number, number] = [139, 30, 30];
  const gold: [number, number, number] = [201, 151, 44];
  const ink: [number, number, number] = [31, 31, 31];
  const muted: [number, number, number] = [92, 92, 92];
  const surfaceLow: [number, number, number] = [242, 241, 238];
  const outline: [number, number, number] = [221, 216, 210];

  // Institutional header band
  doc.setFillColor(...bordeaux);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setFillColor(...gold);
  doc.rect(0, 28, pageWidth, 2, 'F');

  // Monogram mark
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('UGB', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Université Gaston Berger de Saint-Louis • UFR SAT', margin, 18.5);
  doc.text('Service de la Scolarité • Campus de Sanar', margin, 23.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const docTitle =
    options.mode === 'student'
      ? 'RELEVÉ DE NOTES PROVISOIRE'
      : 'ÉTAT DES NOTES — ADMINISTRATION';
  doc.text(docTitle, pageWidth - margin, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Année académique 2025 - 2026 • Semestre 4', pageWidth - margin, 21, {
    align: 'right',
  });

  // Metadata box
  const metaY = 38;
  doc.setFillColor(...surfaceLow);
  doc.setDrawColor(...outline);
  doc.roundedRect(margin, metaY, pageWidth - margin * 2, 18, 2, 2, 'FD');

  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  if (options.mode === 'student') {
    doc.text('Étudiant(e)', margin + 4, metaY + 6.5);
    doc.text('Matricule', margin + 78, metaY + 6.5);
    doc.text('Filière', margin + 115, metaY + 6.5);
    doc.text('Date d’édition', pageWidth - margin - 4, metaY + 6.5, { align: 'right' });

    doc.setTextColor(...ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(options.studentName ?? 'Aïssatou Diallo', margin + 4, metaY + 13);
    doc.text(options.matricule ?? 'P32-1048', margin + 78, metaY + 13);
    doc.text('L2 Informatique', margin + 115, metaY + 13);
    doc.text(formatDateFr(), pageWidth - margin - 4, metaY + 13, { align: 'right' });
  } else {
    doc.text('Périmètre exporté', margin + 4, metaY + 6.5);
    doc.text('Pondération officielle', margin + 100, metaY + 6.5);
    doc.text('Nombre de lignes', margin + 178, metaY + 6.5);
    doc.text('Date d’édition', pageWidth - margin - 4, metaY + 6.5, { align: 'right' });

    doc.setTextColor(...ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      options.courseFilterLabel ?? 'Toutes les matières',
      margin + 4,
      metaY + 13,
    );
    doc.text('40 % CC • 60 % Examen', margin + 100, metaY + 13);
    doc.text(String(rows.length), margin + 178, metaY + 13);
    doc.text(formatDateFr(), pageWidth - margin - 4, metaY + 13, { align: 'right' });
  }

  // Table
  const startY = metaY + 25;

  if (options.mode === 'student') {
    autoTable(doc, {
      startY,
      margin: { left: margin, right: margin, bottom: 24 },
      head: [['EC', 'Intitulé de la matière', 'Crédits', 'CC (40%)', 'Examen (60%)', 'Moyenne', 'Résultat']],
      body: rows.map((r) => [
        r.courseCode,
        `${r.title}\n${r.ue}`,
        String(r.credits),
        r.cc.toFixed(2),
        r.exam.toFixed(2),
        r.average.toFixed(2),
        r.resultLabel,
      ]),
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: ink,
        cellPadding: 3.5,
        lineColor: outline,
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: bordeaux,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      alternateRowStyles: {
        fillColor: [248, 247, 244],
      },
      columnStyles: {
        0: { cellWidth: 20, fontStyle: 'bold', textColor: bordeaux },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 16, halign: 'right' },
        3: { cellWidth: 20, halign: 'right' },
        4: { cellWidth: 24, halign: 'right' },
        5: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: bordeaux },
        6: { cellWidth: 24, halign: 'center' },
      },
    });
  } else {
    autoTable(doc, {
      startY,
      margin: { left: margin, right: margin, bottom: 24 },
      head: [
        [
          'Matricule',
          'Étudiant(e)',
          'EC',
          'Matière',
          'Crédits',
          'CC (40%)',
          'Examen (60%)',
          'Moyenne',
          'Statut',
          'Résultat',
        ],
      ],
      body: rows.map((r) => [
        r.matricule,
        r.studentName,
        r.courseCode,
        r.title,
        String(r.credits),
        r.cc.toFixed(2),
        r.exam.toFixed(2),
        r.average.toFixed(2),
        r.published ? 'Publiée' : 'Brouillon',
        r.resultLabel,
      ]),
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        textColor: ink,
        cellPadding: 3,
        lineColor: outline,
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: bordeaux,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      alternateRowStyles: {
        fillColor: [248, 247, 244],
      },
      columnStyles: {
        0: { cellWidth: 24 },
        1: { cellWidth: 42 },
        2: { cellWidth: 20, fontStyle: 'bold', textColor: bordeaux },
        3: { cellWidth: 'auto' },
        4: { cellWidth: 16, halign: 'right' },
        5: { cellWidth: 19, halign: 'right' },
        6: { cellWidth: 24, halign: 'right' },
        7: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: bordeaux },
        8: { cellWidth: 22, halign: 'center' },
        9: { cellWidth: 24, halign: 'center' },
      },
    });
  }

  // Summary block after table
  const finalY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
    startY + 40;
  const summaryY = Math.min(finalY + 8, pageHeight - 42);

  doc.setFillColor(...surfaceLow);
  doc.setDrawColor(...outline);
  doc.roundedRect(margin, summaryY, pageWidth - margin * 2, 20, 2, 2, 'FD');

  if (options.mode === 'student') {
    const totalCredits = rows.reduce((sum, r) => sum + r.credits, 0);
    const weightedGpa =
      totalCredits > 0
        ? rows.reduce((sum, r) => sum + r.average * r.credits, 0) / totalCredits
        : 0;
    const validatedCredits = rows
      .filter((r) => r.average >= 10)
      .reduce((sum, r) => sum + r.credits, 0);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...muted);
    doc.text('Moyenne générale S4 (pondérée)', margin + 5, summaryY + 7);
    doc.text('Crédits ECTS validés', margin + 76, summaryY + 7);
    doc.text('Mention provisoire', margin + 132, summaryY + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...bordeaux);
    doc.text(`${weightedGpa.toFixed(2)} / 20`, margin + 5, summaryY + 14.5);
    doc.setTextColor(27, 110, 58);
    doc.text(`${validatedCredits} / ${totalCredits}`, margin + 76, summaryY + 14.5);
    doc.setTextColor(...ink);
    doc.text(computeMention(weightedGpa), margin + 132, summaryY + 14.5);
  } else {
    const publishedCount = rows.filter((r) => r.published).length;
    const simpleAvg =
      rows.length > 0
        ? rows.reduce((sum, r) => sum + r.average, 0) / rows.length
        : 0;
    const validatedCount = rows.filter((r) => r.average >= 10).length;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...muted);
    doc.text('Moyenne de la sélection', margin + 5, summaryY + 7);
    doc.text('Notes publiées', margin + 80, summaryY + 7);
    doc.text('Matières / étudiants validés', margin + 148, summaryY + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...bordeaux);
    doc.text(`${simpleAvg.toFixed(2)} / 20`, margin + 5, summaryY + 14.5);
    doc.setTextColor(27, 110, 58);
    doc.text(`${publishedCount} / ${rows.length}`, margin + 80, summaryY + 14.5);
    doc.setTextColor(...ink);
    doc.text(`${validatedCount} / ${rows.length}`, margin + 148, summaryY + 14.5);
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...outline);
    doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      'Document provisoire généré depuis le Portail Étudiant UGB — Saint-Louis, Sénégal.',
      margin,
      pageHeight - 8.5,
    );
    doc.text(`Page ${i} / ${totalPages}`, pageWidth - margin, pageHeight - 8.5, {
      align: 'right',
    });
  }

  const filename =
    options.mode === 'student'
      ? `releve-notes-${slugify(options.matricule ?? 'etudiant')}-s4.pdf`
      : `etat-notes-${slugify(options.courseFilterLabel ?? 'toutes-matieres')}-s4.pdf`;

  doc.save(filename);
  return filename;
}
