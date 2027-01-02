import type { NavSection } from '../data/types';
import { Icon } from './Icon';

interface SidebarProps {
  activeSection: NavSection;
  unreadAnnouncements: number;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: string;
  badge?: number;
}

export function Sidebar({
  activeSection,
  unreadAnnouncements,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const mainItems: NavItemConfig[] = [
    { id: 'accueil', label: 'Accueil', icon: 'home' },
    { id: 'emploi', label: 'Emploi du temps', icon: 'calendar_today' },
    { id: 'examens', label: 'Examens S4', icon: 'event_upcoming' },
    {
      id: 'annonces',
      label: 'Annonces',
      icon: 'campaign',
      badge: unreadAnnouncements > 0 ? unreadAnnouncements : undefined,
    },
    { id: 'notes', label: 'Notes & Moyennes', icon: 'school' },
    { id: 'annuaire', label: 'Annuaire UGB', icon: 'contacts' },
  ];

  const managementItems: NavItemConfig[] = [
    { id: 'delegue', label: 'Espace Délégué', icon: 'admin_panel_settings' },
    { id: 'admin', label: 'Administration', icon: 'verified_user' },
  ];

  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const renderNavLink = (item: NavItemConfig) => {
    const isActive = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelect(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
          isActive
            ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface'
        }`}
      >
        <span className="flex items-center gap-gutter-md min-w-0">
          <Icon name={item.icon} size={20} filled={isActive} />
          <span className="truncate whitespace-nowrap">{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <span
            role="status"
            aria-label={`${item.badge} nouvelles annonces`}
            className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-sm tabular-nums shrink-0"
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-gutter-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-r border-light-outline-variant dark:border-dark-outline-variant">
      <div className="flex flex-col gap-gutter-xl">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleSelect('admin')}
            className="flex items-center gap-gutter-md min-w-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-md"
          >
            <div
              className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 border-b-2 border-ugb-or"
              aria-hidden="true"
            >
              <span className="font-headline text-title-md tracking-tight">UGB</span>
            </div>
            <div className="min-w-0">
              <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                Portail Étudiant
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Saint-Louis • Scolarité
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fermer le menu"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav aria-label="Navigation principale" className="flex flex-col gap-gutter-xs">
          {mainItems.map(renderNavLink)}
          <div className="my-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant" />
          {managementItems.map(renderNavLink)}
        </nav>
      </div>

      <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div
            className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 font-label text-label-md"
            aria-hidden="true"
          >
            SC
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
              Scolarité UGB
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              Administrateur
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => handleSelect('profil')}
          aria-label="Profil et paramètres"
          aria-current={activeSection === 'profil' ? 'page' : undefined}
          className={`inline-flex items-center justify-center w-9 h-9 rounded-full border shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
            activeSection === 'profil'
              ? 'bg-light-primary-container border-light-primary text-light-on-primary-container dark:bg-dark-primary-container dark:border-dark-primary dark:text-dark-on-primary-container'
              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
          }`}
        >
          <Icon name="settings" size={18} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block print:hidden w-64 shrink-0 min-h-screen sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden print:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
