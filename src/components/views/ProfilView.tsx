import type { ThemeMode } from '../../data/types';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';
import { Icon } from '../Icon';

interface ProfilViewProps {
  themeMode: ThemeMode;
  systemPrefersDark: boolean;
  highContrast: boolean;
  statusPatterns: boolean;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onToggleHighContrast: () => void;
  onToggleStatusPatterns: () => void;
  onResetDemoData: () => void;
}

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: string }> = [
  { id: 'system', label: 'Système', icon: 'contrast' },
  { id: 'light', label: 'Clair', icon: 'light_mode' },
  { id: 'dark', label: 'Sombre', icon: 'dark_mode' },
];

export function ProfilView({
  themeMode,
  systemPrefersDark,
  highContrast,
  statusPatterns,
  onChangeThemeMode,
  onToggleHighContrast,
  onToggleStatusPatterns,
  onResetDemoData,
}: ProfilViewProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start animate-surface-enter">
      <section className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-lg">
          <div className="w-14 h-14 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center font-headline text-headline-md shrink-0">
            SC
          </div>
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Scolarité UGB
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Administrateur • UFR Sciences Appliquées &amp; Technologie (Sanar)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Adresse institutionnelle
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-1">
              scolarite.sat@ugb.edu.sn
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Campus
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-1">
              Route de Ngallèle, Saint-Louis
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Année académique
            </p>
            <p className="font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
              2025 - 2026 • Semestre 4
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Droits actifs
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-1">
              Planification, Notes, Modération
            </p>
          </div>
        </div>
      </section>

      <section className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Préférences d&apos;affichage
        </h2>

        <div className="flex flex-col gap-gutter-sm pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Apparence &amp; thème
            </p>
            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Système détecté : {systemPrefersDark ? 'Sombre' : 'Clair'}. En mode
              Système, le portail s&apos;adapte automatiquement à votre appareil.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Sélection du thème"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {THEME_OPTIONS.map((opt) => {
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeThemeMode(opt.id)}
                  className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                    active
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <Icon name={opt.icon} size={16} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-gutter-xs">
            <Icon
              name="accessibility_new"
              size={18}
              className="text-light-primary dark:text-dark-primary"
            />
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Accessibilité visuelle
            </p>
          </div>

          <div className="flex items-center justify-between gap-gutter-md">
            <div className="min-w-0">
              <p
                id="label-high-contrast"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Mode contraste élevé
              </p>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Renforce le contraste texte/fond, épaissit les bordures et accentue les contours de focus.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              aria-labelledby="label-high-contrast"
              onClick={onToggleHighContrast}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                highContrast
                  ? 'bg-light-primary border-light-primary dark:bg-dark-primary dark:border-dark-primary'
                  : 'bg-light-surface-container-highest border-light-outline dark:bg-dark-surface-container-highest dark:border-dark-outline'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full transition-transform ${
                  highContrast
                    ? 'translate-x-5 bg-light-on-primary dark:bg-dark-on-primary'
                    : 'translate-x-1 bg-light-on-surface-variant dark:bg-dark-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-gutter-md">
            <div className="min-w-0">
              <p
                id="label-status-patterns"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Motifs texturés de statut
              </p>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ajoute des textures géométriques et des icônes aux statuts pour une lecture sans dépendre de la couleur.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={statusPatterns}
              aria-labelledby="label-status-patterns"
              onClick={onToggleStatusPatterns}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                statusPatterns
                  ? 'bg-light-primary border-light-primary dark:bg-dark-primary dark:border-dark-primary'
                  : 'bg-light-surface-container-highest border-light-outline dark:bg-dark-surface-container-highest dark:border-dark-outline'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full transition-transform ${
                  statusPatterns
                    ? 'translate-x-5 bg-light-on-primary dark:bg-dark-on-primary'
                    : 'translate-x-1 bg-light-on-surface-variant dark:bg-dark-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-sm">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Aperçu en direct des badges
            </p>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <SlotStatusBadge status="Maintenu" />
              <SlotStatusBadge status="Salle modifiée" />
              <SlotStatusBadge status="Reporté" />
              <SlotStatusBadge status="Annulé" />
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <SlotTypeBadge type="CM" />
              <SlotTypeBadge type="TD" />
              <SlotTypeBadge type="TP" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Données locales
          </p>
          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Toutes vos modifications sont sauvegardées dans le navigateur. Vous pouvez restaurer les données initiales à tout moment.
          </p>
          <button
            type="button"
            onClick={onResetDemoData}
            className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-label text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container cursor-pointer"
          >
            <Icon name="restart_alt" size={18} />
            <span>Réinitialiser les données</span>
          </button>
        </div>
      </section>
    </div>
  );
}
