import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import defaultStudentPhoto from '../assets/images/ugb_student_clean_1798903364243.jpg';
import { Icon } from './Icon';

export type PassAccessMode = 'campus' | 'library' | 'restaurant';

interface StudentBadgeCardProps {
  studentName?: string;
  matricule?: string;
  program?: string;
  ufr?: string;
  email?: string;
  group?: string;
  academicYear?: string;
  validUntil?: string;
  onNotify?: (title: string, description?: string, tone?: 'info' | 'warning' | 'success') => void;
}

interface CheckInRecord {
  id: string;
  zone: 'Bibliothèque BU' | 'Restaurant CROUS' | 'Accès Campus';
  time: string;
  token: string;
}

const PHOTO_STORAGE_KEY = 'ugb_student_badge_photo_v1';
const CHECKIN_STORAGE_KEY = 'ugb_student_badge_checkins_v1';
const TOKEN_TTL_SECONDS = 60;

function generatePassToken(seed: string): string {
  const raw = `${seed}-${Date.now().toString(36).toUpperCase()}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) % 0xffffff;
  }
  return `UGB-${hash.toString(16).toUpperCase().padStart(6, '0')}`;
}

function loadCustomPhoto(): string | null {
  try {
    return window.localStorage.getItem(PHOTO_STORAGE_KEY);
  } catch {
    return null;
  }
}

function loadCheckIns(): CheckInRecord[] {
  try {
    const raw = window.localStorage.getItem(CHECKIN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CheckInRecord[];
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
}

const PASS_MODES: Array<{
  id: PassAccessMode;
  label: string;
  shortLabel: string;
  icon: string;
  zoneLabel: 'Accès Campus' | 'Bibliothèque BU' | 'Restaurant CROUS';
  detail: string;
  statusNote: string;
}> = [
  {
    id: 'campus',
    label: 'Pass Campus',
    shortLabel: 'Campus',
    icon: 'badge',
    zoneLabel: 'Accès Campus',
    detail: 'Identité officielle • Examens & UFR SAT',
    statusNote: 'Inscription administrative validée',
  },
  {
    id: 'library',
    label: 'Bibliothèque BU',
    shortLabel: 'Bibliothèque',
    icon: 'local_library',
    zoneLabel: 'Bibliothèque BU',
    detail: 'Salles de lecture & prêts (08:00 – 22:00)',
    statusNote: 'Droits de prêt actifs • 4 ouvrages max.',
  },
  {
    id: 'restaurant',
    label: 'Restaurant CROUS',
    shortLabel: 'Restaurant',
    icon: 'restaurant',
    zoneLabel: 'Restaurant CROUS',
    detail: 'Resto Sanar & Pavillon G • Déjeuner / Dîner',
    statusNote: 'Pass restauration actif • Subventionné',
  },
];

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

export function StudentBadgeCard({
  studentName = 'Aïssatou Diallo',
  matricule = 'P32-1048',
  program = 'L2 Informatique • Semestre 4',
  ufr = 'UFR Sciences Appliquées & Technologie',
  email = 'diallo.aissatou@ugb.edu.sn',
  group = 'Groupe 1 • Village C, Pav. 4',
  academicYear = '2025 – 2026',
  validUntil = '30/09/2027',
  onNotify,
}: StudentBadgeCardProps) {
  const [passMode, setPassMode] = useState<PassAccessMode>('campus');
  const [customPhoto, setCustomPhoto] = useState<string | null>(() => loadCustomPhoto());
  const [qrToken, setQrToken] = useState<string>(() => generatePassToken(matricule));
  const [secondsLeft, setSecondsLeft] = useState<number>(TOKEN_TTL_SECONDS);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>(() => loadCheckIns());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePhotoSrc = customPhoto ?? defaultStudentPhoto;
  const activeModeMeta =
    PASS_MODES.find((m) => m.id === passMode) ?? PASS_MODES[0];

  const qrPayload = useMemo(
    () =>
      JSON.stringify({
        iss: 'UGB-SAINT-LOUIS',
        type: 'STUDENT_CAMPUS_PASS',
        mode: passMode.toUpperCase(),
        matricule,
        name: studentName,
        program,
        year: academicYear,
        validUntil,
        access: ['CAMPUS', 'LIBRARY_BU', 'RESTAURANT_CROUS'],
        token: qrToken,
      }),
    [passMode, matricule, studentName, program, academicYear, validUntil, qrToken],
  );

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(qrPayload, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#1F1F1F',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [qrPayload]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setQrToken(generatePassToken(matricule));
          return TOKEN_TTL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [matricule]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(checkIns));
    } catch {
      // Ignore quota errors
    }
  }, [checkIns]);

  const handleRefreshToken = useCallback(() => {
    setQrToken(generatePassToken(matricule));
    setSecondsLeft(TOKEN_TTL_SECONDS);
    onNotify?.('QR code actualisé', 'Nouveau jeton d’accès temporaire généré.', 'info');
  }, [matricule, onNotify]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify?.(
        'Format non pris en charge',
        'Veuillez sélectionner une image (JPG, PNG ou WebP).',
        'warning',
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        // Resize down to keep localStorage fast and compact
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.88);
        setCustomPhoto(compressed);
        try {
          window.localStorage.setItem(PHOTO_STORAGE_KEY, compressed);
        } catch {
          // Ignore quota errors
        }
        onNotify?.(
          'Photo de profil mise à jour',
          'Votre badge étudiant virtuel a été actualisé.',
          'success',
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetPhoto = () => {
    setCustomPhoto(null);
    try {
      window.localStorage.removeItem(PHOTO_STORAGE_KEY);
    } catch {
      // Ignore
    }
    onNotify?.('Photo par défaut restaurée', undefined, 'info');
  };

  const handleSimulateScan = () => {
    const timeStr = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const record: CheckInRecord = {
      id: `chk-${Date.now()}`,
      zone: activeModeMeta.zoneLabel,
      time: timeStr,
      token: qrToken,
    };
    setCheckIns((prev) => [record, ...prev].slice(0, 4));
    onNotify?.(
      `Accès validé — ${activeModeMeta.zoneLabel}`,
      `${studentName} (${matricule}) • ${timeStr}`,
      'success',
    );
  };

  const handleDownloadBadgePng = async () => {
    if (!qrDataUrl) return;
    setExportingPng(true);
    try {
      const W = 1080;
      const H = 640;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White card background
      drawRoundedRect(ctx, 0, 0, W, H, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.clip();

      // Header band (UGB Burgundy)
      ctx.fillStyle = '#8B1E1E';
      ctx.fillRect(0, 0, W, 150);

      // Gold accent strip
      ctx.fillStyle = '#C9972C';
      ctx.fillRect(0, 150, W, 8);

      // UGB emblem box
      drawRoundedRect(ctx, 48, 36, 78, 78, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.fillStyle = '#8B1E1E';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('UGB', 87, 85);

      // Header text
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 29px system-ui, sans-serif';
      ctx.fillText('Université Gaston Berger de Saint-Louis', 148, 70);
      ctx.fillStyle = '#FCE6D8';
      ctx.font = '500 20px system-ui, sans-serif';
      ctx.fillText(`${ufr} • Carte Étudiante Virtuelle`, 148, 106);

      // Pass mode pill on top-right
      drawRoundedRect(ctx, W - 260, 48, 212, 52, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeModeMeta.label, W - 154, 81);

      // Load student photo
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = src;
        });

      const [photoImg, qrImg] = await Promise.all([
        loadImg(activePhotoSrc),
        loadImg(qrDataUrl),
      ]);

      // Photo frame
      ctx.save();
      drawRoundedRect(ctx, 48, 200, 195, 250, 18);
      ctx.strokeStyle = '#DDD8D2';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.clip();
      const aspect = photoImg.width / photoImg.height;
      const frameAspect = 195 / 250;
      let sx = 0;
      let sy = 0;
      let sw = photoImg.width;
      let sh = photoImg.height;
      if (aspect > frameAspect) {
        sw = photoImg.height * frameAspect;
        sx = (photoImg.width - sw) / 2;
      } else {
        sh = photoImg.width / frameAspect;
        sy = (photoImg.height - sh) / 2;
      }
      ctx.drawImage(photoImg, sx, sy, sw, sh, 48, 200, 195, 250);
      ctx.restore();

      // Student metadata
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5C5C5C';
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillText('TITULAIRE DE LA CARTE', 278, 224);

      ctx.fillStyle = '#1F1F1F';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(studentName, 278, 272);

      ctx.fillStyle = '#8B1E1E';
      ctx.font = 'bold 26px ui-monospace, monospace';
      ctx.fillText(`Matricule : ${matricule}`, 278, 316);

      ctx.fillStyle = '#3F3F3F';
      ctx.font = '500 22px system-ui, sans-serif';
      ctx.fillText(program, 278, 360);
      ctx.fillStyle = '#5C5C5C';
      ctx.font = '500 19px system-ui, sans-serif';
      ctx.fillText(group, 278, 394);
      ctx.fillText(email, 278, 426);

      // QR box
      drawRoundedRect(ctx, W - 292, 196, 244, 290, 18);
      ctx.fillStyle = '#FAF8F5';
      ctx.fill();
      ctx.strokeStyle = '#DDD8D2';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.drawImage(qrImg, W - 270, 214, 200, 200);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1F1F1F';
      ctx.font = 'bold 17px ui-monospace, monospace';
      ctx.fillText(qrToken, W - 170, 442);
      ctx.fillStyle = '#5C5C5C';
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillText(`Valable jusqu’au ${validUntil}`, W - 170, 468);

      // Footer access bar
      ctx.fillStyle = '#F5F2ED';
      ctx.fillRect(0, 524, W, 116);
      ctx.fillStyle = '#DDD8D2';
      ctx.fillRect(0, 524, W, 2);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#1F1F1F';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('Droits d’accès actifs :', 48, 568);

      const badges = [
        { label: '✓ Bibliothèque BU', x: 256 },
        { label: '✓ Restaurant CROUS', x: 472 },
        { label: '✓ Examens & UFR SAT', x: 708 },
      ];
      for (const b of badges) {
        drawRoundedRect(ctx, b.x, 540, 200, 42, 21);
        ctx.fillStyle = '#E6F4EA';
        ctx.fill();
        ctx.fillStyle = '#137333';
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.label, b.x + 100, 567);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#5C5C5C';
      ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText(
        `Année universitaire ${academicYear} • Campus de Sanar, Saint-Louis, Sénégal`,
        48,
        610,
      );

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `ugb-badge-${matricule.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      onNotify?.(
        'Badge étudiant téléchargé',
        `ugb-badge-${matricule.toLowerCase()}.png`,
        'success',
      );
    } catch {
      onNotify?.(
        'Erreur d’export du badge',
        'Impossible de générer le fichier PNG.',
        'warning',
      );
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <section
      aria-label="Badge étudiant virtuel et pass QR campus"
      className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
    >
      {/* Top Section Header + Mode Selector */}
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-xs">
            <Icon
              name="qr_code_2"
              size={22}
              className="text-light-primary dark:text-dark-primary"
            />
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Carte étudiante virtuelle &amp; Pass QR
            </h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Présentez ce QR code pour le contrôle d’accès à la Bibliothèque BU, au Restaurant CROUS et aux salles d’examen.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Type de contrôle d’accès"
          className="print:hidden inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
        >
          {PASS_MODES.map((m) => {
            const active = passMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPassMode(m.id)}
                className={`inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                  active
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Icon name={m.icon} size={16} />
                <span>{m.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Virtual Card + Quick Controls / Check-ins */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-xl items-start">
        {/* Official Virtual Student ID Card */}
        <article className="print-avoid-break xl:col-span-8 rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-md bg-white text-[#1F1F1F]">
          {/* Institutional Header */}
          <div className="bg-[#8B1E1E] border-b-4 border-[#C9972C] px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm text-white">
            <div className="flex items-center gap-gutter-md min-w-0">
              <div
                className="w-11 h-11 rounded-md bg-white text-[#8B1E1E] flex items-center justify-center font-headline font-bold text-sm shrink-0"
                aria-hidden="true"
              >
                UGB
              </div>
              <div className="min-w-0">
                <p className="font-headline text-title-md leading-tight truncate">
                  Université Gaston Berger de Saint-Louis
                </p>
                <p className="font-label text-label-sm text-[#FCE6D8] truncate">
                  {ufr} • Campus de Sanar
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-white/15 text-white font-label text-label-sm whitespace-nowrap shrink-0">
              <Icon name={activeModeMeta.icon} size={14} />
              <span>{activeModeMeta.label}</span>
            </span>
          </div>

          {/* Card Body */}
          <div className="p-gutter-lg flex flex-col sm:flex-row items-center sm:items-stretch justify-between gap-gutter-lg bg-white">
            {/* Photo + Student Info */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-gutter-lg flex-1 min-w-0">
              <div className="w-28 h-36 sm:w-32 sm:h-40 rounded-lg overflow-hidden border-2 border-[#DDD8D2] bg-[#F5F2ED] shrink-0">
                <img
                  src={activePhotoSrc}
                  alt={`Portrait officiel de ${studentName}`}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="flex flex-col gap-1.5 text-center sm:text-left min-w-0 flex-1">
                <span className="font-label text-[11px] uppercase tracking-wider text-[#66605A]">
                  Titulaire • Carte active
                </span>
                <h3 className="font-headline text-headline-md text-[#1F1F1F] leading-tight">
                  {studentName}
                </h3>
                <p className="font-mono text-title-md text-[#8B1E1E] font-semibold tabular-nums">
                  {matricule}
                </p>
                <p className="font-body text-body-md text-[#3B3734] font-medium">
                  {program}
                </p>
                <p className="font-body text-label-sm text-[#5C5650]">
                  {group}
                </p>
                <p className="font-mono text-[12px] text-[#5C5650] truncate">
                  {email}
                </p>

                <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F4EA] text-[#137333] font-label text-[11px] font-semibold whitespace-nowrap">
                    <Icon name="local_library" size={12} />
                    <span>BU autorisée</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F4EA] text-[#137333] font-label text-[11px] font-semibold whitespace-nowrap">
                    <Icon name="restaurant" size={12} />
                    <span>CROUS actif</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Scannable QR Code Panel */}
            <div className="flex flex-col items-center justify-between gap-2 p-gutter-md rounded-lg bg-[#FAF8F5] border border-[#DDD8D2] shrink-0 w-full sm:w-[196px]">
              <div className="w-36 h-36 rounded-md bg-white p-1.5 border border-[#DDD8D2] flex items-center justify-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code d’accès campus pour ${studentName} (${matricule})`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Icon name="qr_code_2" size={48} className="text-[#8B1E1E]" />
                )}
              </div>
              <div className="text-center">
                <p className="font-mono text-[12px] font-bold text-[#1F1F1F] tabular-nums">
                  {qrToken}
                </p>
                <p className="font-label text-[11px] text-[#5C5650] tabular-nums">
                  Renouvellement : {secondsLeft}s
                </p>
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="px-gutter-lg py-gutter-sm bg-[#F5F2ED] border-t border-[#DDD8D2] flex flex-wrap items-center justify-between gap-gutter-xs text-[12px] text-[#5C5650]">
            <span className="font-medium text-[#1F1F1F]">
              {activeModeMeta.statusNote}
            </span>
            <span className="font-mono tabular-nums">
              Année {academicYear} • Exp. {validUntil}
            </span>
          </div>
        </article>

        {/* Actions & Recent Check-in History */}
        <div className="print:hidden xl:col-span-4 flex flex-col gap-gutter-md">
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-sm">
            <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {activeModeMeta.label}
            </p>
            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeModeMeta.detail}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
              aria-label="Importer une photo de profil pour le badge"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-gutter-xs pt-1">
              <button
                type="button"
                onClick={handleSimulateScan}
                className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-sm font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer whitespace-nowrap"
              >
                <Icon name="qr_code_scanner" size={17} />
                <span>Simuler le pointage ({activeModeMeta.shortLabel})</span>
              </button>

              <button
                type="button"
                disabled={exportingPng || !qrDataUrl}
                onClick={() => void handleDownloadBadgePng()}
                className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Icon name="download" size={16} />
                <span>{exportingPng ? 'Génération...' : 'Télécharger le badge (PNG)'}</span>
              </button>

              <div className="grid grid-cols-2 gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container cursor-pointer whitespace-nowrap"
                >
                  <Icon name="photo_camera" size={15} />
                  <span>Changer photo</span>
                </button>
                <button
                  type="button"
                  onClick={handleRefreshToken}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container cursor-pointer whitespace-nowrap"
                >
                  <Icon name="refresh" size={15} />
                  <span>Nouveau QR</span>
                </button>
              </div>

              {customPhoto && (
                <button
                  type="button"
                  onClick={handleResetPhoto}
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:underline cursor-pointer text-center pt-0.5"
                >
                  Restaurer la photo par défaut
                </button>
              )}
            </div>
          </div>

          {/* Local Check-In History */}
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Derniers passages enregistrés
              </p>
              {checkIns.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckIns([])}
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline cursor-pointer"
                >
                  Effacer
                </button>
              )}
            </div>
            {checkIns.length === 0 ? (
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Aucun pointage récent. Utilisez « Simuler le pointage » pour tester le contrôle BU ou CROUS.
              </p>
            ) : (
              <ul className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {checkIns.map((rec) => (
                  <li
                    key={rec.id}
                    className="py-1.5 flex items-center justify-between gap-2 text-label-sm"
                  >
                    <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                      {rec.zone}
                    </span>
                    <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                      {rec.time}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
