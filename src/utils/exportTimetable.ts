import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DAY_ABBR, DAYS_OF_WEEK } from '../data/seed';
import type { ScheduleSlot } from '../data/types';

function formatDateFr(): string {
  return new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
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

function sortSlots(slots: ScheduleSlot[]): ScheduleSlot[] {
  return [...slots].sort((a, b) => {
    const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return a.timeRange.localeCompare(b.timeRange);
  });
}

export function exportTimetablePdf(
  slots: ScheduleSlot[],
  filterLabel = 'Tous les cours',
): string {
  const sorted = sortSlots(slots);
  const doc = new jsPDF({
    orientation: 'landscape',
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

  // Institutional header
  doc.setFillColor(...bordeaux);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFillColor(...gold);
  doc.rect(0, 26, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('UGB', margin, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Université Gaston Berger de Saint-Louis • UFR SAT', margin, 17.5);
  doc.text('Campus de Sanar • L2 Informatique', margin, 22.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('EMPLOI DU TEMPS HEBDOMADAIRE', pageWidth - margin, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Année 2025 - 2026 • Semestre 4 • ${filterLabel}`, pageWidth - margin, 20, {
    align: 'right',
  });

  // Compact summary strip
  const metaY = 34;
  const activeCount = sorted.filter((s) => s.status !== 'Annulé').length;
  const modifiedCount = sorted.filter((s) => s.status !== 'Maintenu').length;

  doc.setFillColor(...surfaceLow);
  doc.setDrawColor(...outline);
  doc.roundedRect(margin, metaY, pageWidth - margin * 2, 14, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  doc.text('Séances affichées :', margin + 4, metaY + 8.5);
  doc.text('Séances actives :', margin + 62, metaY + 8.5);
  doc.text('Changements / alertes :', margin + 120, metaY + 8.5);
  doc.text(`Édité le : ${formatDateFr()}`, pageWidth - margin - 4, metaY + 8.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...ink);
  doc.text(String(sorted.length), margin + 35, metaY + 8.5);
  doc.setTextColor(27, 110, 58);
  doc.text(String(activeCount), margin + 91, metaY + 8.5);
  doc.setTextColor(138, 90, 0);
  doc.text(String(modifiedCount), margin + 157, metaY + 8.5);

  // Table
  autoTable(doc, {
    startY: metaY + 20,
    margin: { left: margin, right: margin, bottom: 20 },
    head: [['Jour', 'Horaire', 'Type', 'EC & Intitulé', 'Salle / Amphi', 'Enseignant', 'Statut']],
    body: sorted.map((s) => [
      s.day,
      s.timeRange,
      s.group ? `${s.type} • ${s.group}` : s.type,
      `${s.courseCode} — ${s.courseTitle}`,
      s.previousRoom ? `${s.room} (au lieu de ${s.previousRoom})` : s.room,
      s.professor,
      s.status,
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
      0: { cellWidth: 24, fontStyle: 'bold' },
      1: { cellWidth: 26, font: 'courier', textColor: bordeaux },
      2: { cellWidth: 24 },
      3: { cellWidth: 'auto' },
      4: { cellWidth: 50 },
      5: { cellWidth: 32 },
      6: { cellWidth: 26, halign: 'center' },
    },
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...outline);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      'Emploi du temps généré depuis le Portail Étudiant UGB — Saint-Louis, Sénégal.',
      margin,
      pageHeight - 8,
    );
    doc.text(`Page ${i} / ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = `emploi-du-temps-l2-info-${slugify(filterLabel)}.pdf`;
  doc.save(filename);
  return filename;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > 0) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth) {
      lines[maxLines - 1] = last.slice(0, Math.max(0, last.length - 3)) + '…';
    }
  }
  return lines;
}

export async function exportTimetableImage(
  slots: ScheduleSlot[],
  filterLabel = 'Tous les cours',
): Promise<string> {
  const width = 1600;
  const maxPerDay = Math.max(
    2,
    ...DAYS_OF_WEEK.map((d) => slots.filter((s) => s.day === d).length),
  );
  const cardHeight = 148;
  const cardGap = 14;
  const headerHeight = 146;
  const footerHeight = 64;
  const colHeaderHeight = 54;
  const bodyHeight = colHeaderHeight + 24 + maxPerDay * cardHeight + (maxPerDay - 1) * cardGap + 24;
  const height = Math.max(820, headerHeight + bodyHeight + footerHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Impossible de générer le résumé image.');
  }

  // Background
  ctx.fillStyle = '#F8F7F4';
  ctx.fillRect(0, 0, width, height);

  // Institutional header bar
  ctx.fillStyle = '#8B1E1E';
  ctx.fillRect(0, 0, width, headerHeight);
  ctx.fillStyle = '#C9972C';
  ctx.fillRect(0, headerHeight, width, 6);

  // Brand badge
  drawRoundedRect(ctx, 48, 42, 64, 64, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Red Hat Text", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UGB', 80, 82);

  // Header text
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px "Red Hat Text", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('Emploi du temps — L2 Informatique', 132, 72);
  ctx.fillStyle = '#FFEDEB';
  ctx.font = '500 20px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(
    `Université Gaston Berger de Saint-Louis • UFR SAT • Semestre 4 (${filterLabel})`,
    132,
    106,
  );

  // Right date meta
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 18px "Spline Sans Mono", monospace';
  ctx.fillText(`${slots.length} créneaux`, width - 48, 72);
  ctx.fillStyle = '#FFEDEB';
  ctx.font = '400 17px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(`Édité le ${formatDateFr()}`, width - 48, 102);

  // 5 Day Columns
  const sideMargin = 48;
  const colGap = 20;
  const colWidth = (width - sideMargin * 2 - colGap * 4) / 5;
  const gridTop = headerHeight + 34;

  DAYS_OF_WEEK.forEach((day, colIndex) => {
    const colX = sideMargin + colIndex * (colWidth + colGap);
    const daySlots = slots
      .filter((s) => s.day === day)
      .sort((a, b) => a.timeRange.localeCompare(b.timeRange));

    // Column container
    drawRoundedRect(ctx, colX, gridTop, colWidth, bodyHeight - 20, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#DDD8D2';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Column header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1F1F1F';
    ctx.font = '700 21px "Red Hat Text", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(day, colX + 18, gridTop + 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#5C5C5C';
    ctx.font = '500 17px "Spline Sans Mono", monospace';
    ctx.fillText(String(daySlots.length), colX + colWidth - 18, gridTop + 34);

    // Header divider
    ctx.beginPath();
    ctx.moveTo(colX + 14, gridTop + colHeaderHeight);
    ctx.lineTo(colX + colWidth - 14, gridTop + colHeaderHeight);
    ctx.strokeStyle = '#DDD8D2';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (daySlots.length === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5C5C5C';
      ctx.font = '400 16px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('Aucun créneau', colX + colWidth / 2, gridTop + colHeaderHeight + 54);
      return;
    }

    daySlots.forEach((slot, rowIdx) => {
      const cardX = colX + 14;
      const cardY = gridTop + colHeaderHeight + 18 + rowIdx * (cardHeight + cardGap);
      const cardW = colWidth - 28;

      const isCancelled = slot.status === 'Annulé';
      const isModified = slot.status === 'Salle modifiée' || slot.status === 'Reporté';

      drawRoundedRect(ctx, cardX, cardY, cardW, cardHeight, 10);
      ctx.fillStyle = isCancelled
        ? '#FFF1F0'
        : isModified
          ? '#FFF9EE'
          : '#F2F1EE';
      ctx.fill();
      ctx.strokeStyle = isCancelled
        ? '#E6ABA5'
        : isModified
          ? '#E9C98E'
          : '#DDD8D2';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Time line
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8B1E1E';
      ctx.font = '600 15px "Spline Sans Mono", monospace';
      ctx.fillText(`${DAY_ABBR[slot.day]} • ${slot.timeRange}`, cardX + 14, cardY + 28);

      // Type pill
      const typeText = slot.group ? `${slot.type} • ${slot.group}` : slot.type;
      ctx.font = '600 13px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
      const badgeW = Math.min(cardW - 28, ctx.measureText(typeText).width + 18);
      drawRoundedRect(ctx, cardX + 14, cardY + 104, badgeW, 26, 13);
      ctx.fillStyle =
        slot.type === 'CM'
          ? '#FFEDEB'
          : slot.type === 'TD'
            ? '#FFEFD7'
            : '#E3F3FF';
      ctx.fill();
      ctx.fillStyle =
        slot.type === 'CM'
          ? '#680109'
          : slot.type === 'TD'
            ? '#412D00'
            : '#003549';
      ctx.fillText(typeText, cardX + 23, cardY + 121);

      // Status label if not Maintenu
      if (slot.status !== 'Maintenu') {
        ctx.textAlign = 'right';
        ctx.fillStyle = isCancelled ? '#BA1A1A' : '#8A5A00';
        ctx.font = '600 13px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
        ctx.fillText(slot.status, cardX + cardW - 14, cardY + 121);
      }

      // Course title
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1F1F1F';
      ctx.font = '600 16px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
      const lines = wrapText(
        ctx,
        `${slot.courseCode} • ${slot.courseTitle}`,
        cardW - 28,
        2,
      );
      lines.forEach((line, idx) => {
        ctx.fillText(line, cardX + 14, cardY + 54 + idx * 20);
      });

      // Room line
      ctx.fillStyle = '#5C5C5C';
      ctx.font = '400 14px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
      const roomLine = slot.previousRoom
        ? `${slot.room} (ex ${slot.previousRoom})`
        : slot.room;
      const clampedRoom = wrapText(ctx, roomLine, cardW - 28, 1)[0] ?? slot.room;
      ctx.fillText(clampedRoom, cardX + 14, cardY + 94);
    });
  });

  // Footer
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5C5C5C';
  ctx.font = '500 15px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(
    'Portail Étudiant UGB — Planning officiel synchronisé • Campus de Sanar, Saint-Louis',
    48,
    height - 26,
  );
  ctx.textAlign = 'right';
  ctx.font = '500 14px "Spline Sans Mono", monospace';
  ctx.fillText('2025 - 2026 • S4', width - 48, height - 26);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Échec de conversion en PNG.'));
    }, 'image/png');
  });

  const filename = `emploi-du-temps-l2-info-${slugify(filterLabel)}.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}
