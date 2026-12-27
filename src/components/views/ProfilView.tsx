import { Icon } from '../Icon';

interface ProfilViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetDemoData: () => void;
}

export function ProfilView({
  darkMode,
  onToggleDarkMode,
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

        <div className="flex items-center justify-between gap-gutter-md py-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Thème sombre
            </p>
            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Utilise la palette nuit UGB
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            onClick={onToggleDarkMode}
            className={`inline-flex items-center gap-gutter-xs rounded-md border px-gutter-md py-gutter-xs font-label text-label-md cursor-pointer whitespace-nowrap ${
              darkMode
                ? 'bg-dark-primary-container border-dark-primary text-dark-on-primary-container'
                : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
            }`}
          >
            <Icon name={darkMode ? 'dark_mode' : 'light_mode'} size={16} />
            <span>{darkMode ? 'Activé' : 'Désactivé'}</span>
          </button>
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
