import { useState } from 'react';
import { AdminAnnoncesTab } from './components/admin/AdminAnnoncesTab';
import { AdminCreneauxTab } from './components/admin/AdminCreneauxTab';
import { AdminDeleguesTab } from './components/admin/AdminDeleguesTab';
import { AdminNotesTab } from './components/admin/AdminNotesTab';
import { GlobalSearch } from './components/GlobalSearch';
import { Icon } from './components/Icon';
import { PushNotificationsPanel } from './components/PushNotificationsPanel';
import { Sidebar } from './components/Sidebar';
import { SyncIndicator, formatSyncDateTime } from './components/SyncIndicator';
import { ToastContainer } from './components/ToastContainer';
import { AccueilView } from './components/views/AccueilView';
import { AnnoncesView } from './components/views/AnnoncesView';
import { AnnuaireView } from './components/views/AnnuaireView';
import { DelegueView } from './components/views/DelegueView';
import { EmploiView } from './components/views/EmploiView';
import { ExamensView } from './components/views/ExamensView';
import { NotesView, type NotesTab } from './components/views/NotesView';
import { ProfilView } from './components/views/ProfilView';
import { INITIAL_DIRECTORY, INITIAL_FINAL_EXAMS } from './data/seed';
import type { AdminTab, NavSection } from './data/types';
import { usePortalStore } from './store/usePortalStore';

const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'delegues', label: 'Validation des délégués' },
  { id: 'annonces', label: 'Modération des annonces' },
  { id: 'notes', label: 'Saisie des notes' },
  { id: 'creneaux', label: 'Gestion des créneaux' },
];

const HEADER_META: Record<NavSection, { title: string; subtitle: string; badge: string }> = {
  accueil: {
    title: 'Accueil — Tableau de bord UGB',
    subtitle: 'Aperçu de la semaine, alertes d’horaire et communiqués officiels UFR SAT',
    badge: 'Semestre 4 • 2026',
  },
  emploi: {
    title: 'Emploi du temps — L2 Informatique',
    subtitle: 'Planning hebdomadaire synchronisé en temps réel avec les modifications de salles',
    badge: 'Semaine en cours',
  },
  examens: {
    title: 'Calendrier des examens finaux — S4',
    subtitle: 'Épreuves officielles, compte à rebours en direct et salles assignées • UFR SAT',
    badge: 'Session Janvier 2027',
  },
  annonces: {
    title: 'Annonces officielles UGB',
    subtitle: 'Informations de la Scolarité, changements de créneaux et actualités du campus',
    badge: 'Canal officiel',
  },
  notes: {
    title: 'Notes & Moyennes',
    subtitle: 'Relevé provisoire du Semestre 4 • Pondération 40 % CC / 60 % Examen',
    badge: 'Dossier P32-1048',
  },
  annuaire: {
    title: 'Annuaire UGB — Étudiants & Enseignants',
    subtitle: 'Contacts officiels, bureaux, permanences et délégués de l’UFR SAT',
    badge: 'Répertoire Sanar',
  },
  delegue: {
    title: 'Espace Délégué',
    subtitle: 'Suivi des mandats de promotion et soumission d’annonces à modérer',
    badge: 'Accès Délégué',
  },
  admin: {
    title: 'Gestion des créneaux & salles',
    subtitle:
      'Planification officielle des CM, TD et TP et notification en temps réel des modifications',
    badge: 'Rôle Admin / Professeur',
  },
  profil: {
    title: 'Profil et paramètres',
    subtitle: 'Compte administrateur Scolarité UGB et préférences d’affichage',
    badge: 'Administrateur',
  },
};

const ADMIN_TAB_HEADERS: Record<AdminTab, { title: string; subtitle: string }> = {
  delegues: {
    title: 'Validation des délégués',
    subtitle: 'Examen des demandes de mandat et accréditation des représentants étudiants',
  },
  annonces: {
    title: 'Modération des annonces',
    subtitle: 'Validation des messages soumis par les délégués et diffusion officielle',
  },
  notes: {
    title: 'Saisie des notes & résultats',
    subtitle: 'Enregistrement des contrôles continus et examens avec publication immédiate',
  },
  creneaux: {
    title: 'Gestion des créneaux & salles',
    subtitle:
      'Planification officielle des CM, TD et TP et notification en temps réel des modifications',
  },
};

export default function App() {
  const {
    state,
    toasts,
    unreadCount,
    urgentUnreadCount,
    systemPrefersDark,
    syncStatus,
    syncNow,
    toggleSimulatedOffline,
    dismissToast,
    pushToast,
    upsertSlotAndNotify,
    deleteSlot,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    markNotificationRead,
    markAllNotificationsRead,
    submitAnnouncement,
    moderateAnnouncement,
    updateDelegateStatus,
    updateGrade,
    setThemeMode,
    updateThemeSchedule,
    evaluatedThemeSchedule,
    toggleHighContrast,
    toggleStatusPatterns,
    notificationPermission,
    updateNotificationPrefs,
    requestNotificationPermission,
    sendTestRoomNotification,
    clearNotificationHistory,
    resetDemoData,
  } = usePortalStore();

  const [activeSection, setActiveSection] = useState<NavSection>('admin');
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>('creneaux');
  const [notesInitialTab, setNotesInitialTab] = useState<NotesTab>('releve');
  const [timetableSearch, setTimetableSearch] = useState<string>('');
  const [announcementSearch, setAnnouncementSearch] = useState<string>('');
  const [directorySearch, setDirectorySearch] = useState<string>('');
  const [examSearch, setExamSearch] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pushPanelOpen, setPushPanelOpen] = useState(false);

  const handleNavigate = (section: NavSection, adminTab?: AdminTab) => {
    setActiveSection(section);
    if (adminTab) {
      setActiveAdminTab(adminTab);
    }
    if (section === 'notes') {
      setNotesInitialTab('releve');
    }
    if (section === 'emploi') {
      setTimetableSearch('');
    }
    if (section === 'annonces') {
      setAnnouncementSearch('');
    }
    if (section === 'annuaire') {
      setDirectorySearch('');
    }
    if (section === 'examens') {
      setExamSearch('');
    }
  };

  const handleOpenSimulator = () => {
    setNotesInitialTab('simulateur');
    setActiveSection('notes');
  };

  const handleSelectCourseFromSearch = (query: string) => {
    setTimetableSearch(query);
    setActiveSection('emploi');
  };

  const handleSelectAnnouncementFromSearch = (query: string) => {
    setAnnouncementSearch(query);
    setActiveSection('annonces');
  };

  const handleSelectMemberFromSearch = (query: string) => {
    setDirectorySearch(query);
    setActiveSection('annuaire');
  };

  const handleSelectExamFromSearch = (query: string) => {
    setExamSearch(query);
    setActiveSection('examens');
  };

  const handleNavigateFromAlert = (section: 'emploi' | 'annonces', query?: string) => {
    if (section === 'emploi') {
      setTimetableSearch(query ?? '');
    } else {
      setAnnouncementSearch(query ?? '');
    }
    setActiveSection(section);
  };

  const baseHeader = HEADER_META[activeSection];
  const headerTitle =
    activeSection === 'admin' ? ADMIN_TAB_HEADERS[activeAdminTab].title : baseHeader.title;
  const headerSubtitle =
    activeSection === 'admin'
      ? ADMIN_TAB_HEADERS[activeAdminTab].subtitle
      : baseHeader.subtitle;

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      <Sidebar
        activeSection={activeSection}
        unreadAnnouncements={unreadCount}
        onSelectSection={(sec) => handleNavigate(sec)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 print:hidden bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md lg:gap-gutter-lg">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shrink-0 cursor-pointer"
            >
              <Icon name="menu" size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-headline-md lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface truncate">
                {headerTitle}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate hidden sm:block">
                {headerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <div className="hidden xl:block w-[280px]">
              <GlobalSearch
                slots={state.slots}
                announcements={state.announcements}
                directory={INITIAL_DIRECTORY}
                exams={INITIAL_FINAL_EXAMS}
                onSelectCourse={handleSelectCourseFromSearch}
                onSelectAnnouncement={handleSelectAnnouncementFromSearch}
                onSelectMember={handleSelectMemberFromSearch}
                onSelectExam={handleSelectExamFromSearch}
              />
            </div>
            <SyncIndicator
              syncStatus={syncStatus}
              onSyncNow={syncNow}
              onToggleSimulatedOffline={toggleSimulatedOffline}
            />
            <button
              type="button"
              onClick={() => setPushPanelOpen(true)}
              aria-label={
                urgentUnreadCount > 0
                  ? `Notifications et alertes urgentes (${urgentUnreadCount} non lue${urgentUnreadCount > 1 ? 's' : ''})`
                  : 'Configurer les notifications push des changements de salles'
              }
              title={
                urgentUnreadCount > 0
                  ? `${urgentUnreadCount} alerte${urgentUnreadCount > 1 ? 's' : ''} urgente${urgentUnreadCount > 1 ? 's' : ''} non lue${urgentUnreadCount > 1 ? 's' : ''}`
                  : 'Notifications push — Changements de salles'
              }
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <Icon
                name={
                  state.notificationPrefs.enabled || urgentUnreadCount > 0
                    ? 'notifications_active'
                    : 'notifications_off'
                }
                size={18}
                className={
                  urgentUnreadCount > 0
                    ? 'text-light-error dark:text-dark-error'
                    : state.notificationPrefs.enabled
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }
              />
              {urgentUnreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-light-error text-white dark:bg-dark-error dark:text-dark-on-error border-2 border-light-surface dark:border-dark-surface font-label text-[10px] leading-none font-bold tabular-nums"
                >
                  {urgentUnreadCount > 9 ? '9+' : urgentUnreadCount}
                </span>
              )}
            </button>
            <span
              role="status"
              className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm shrink-0 whitespace-nowrap"
            >
              {baseHeader.badge}
            </span>
          </div>
        </header>

        <main className="flex-1 p-gutter-lg lg:p-gutter-xl max-w-[1200px] w-full mx-auto flex flex-col gap-gutter-xl">
          {/* Official UGB Institutional Print Letterhead */}
          <div className="hidden print:flex items-end justify-between gap-4 pb-3 border-b-2 border-[#8B1E1E]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-md bg-[#8B1E1E] text-white flex items-center justify-center font-headline font-bold text-sm border-b-2 border-[#C9972C]">
                UGB
              </div>
              <div>
                <p className="font-headline font-bold text-base text-[#1F1F1F] leading-tight">
                  Université Gaston Berger de Saint-Louis
                </p>
                <p className="font-body text-xs text-[#5C5C5C]">
                  UFR Sciences Appliquées &amp; Technologie • Campus de Sanar
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-headline font-bold text-sm text-[#8B1E1E]">
                {headerTitle}
              </p>
              <p className="font-mono text-[10px] text-[#5C5C5C]">
                2025 - 2026 • Semestre 4 • Imprimé le{' '}
                {new Date().toLocaleDateString('fr-FR')}
              </p>
            </div>
          </div>

          <div className="xl:hidden print:hidden w-full">
            <GlobalSearch
              slots={state.slots}
              announcements={state.announcements}
              directory={INITIAL_DIRECTORY}
              exams={INITIAL_FINAL_EXAMS}
              onSelectCourse={handleSelectCourseFromSearch}
              onSelectAnnouncement={handleSelectAnnouncementFromSearch}
              onSelectMember={handleSelectMemberFromSearch}
              onSelectExam={handleSelectExamFromSearch}
            />
          </div>
          {!syncStatus.isOnline && (
            <div
              role="status"
              className="animate-surface-enter print:hidden flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-[#E9C98E] dark:border-dark-secondary bg-warning-container dark:bg-dark-secondary-container text-on-warning-container dark:text-dark-on-secondary-container px-gutter-lg py-gutter-sm"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <Icon name="cloud_off" size={18} />
                <p className="font-body text-body-md">
                  <strong>Mode hors ligne</strong> — L&apos;emploi du temps et les notes sont consultables depuis le cache local (synchro : {formatSyncDateTime(syncStatus.lastSyncedAt)}).
                  {syncStatus.simulatedOffline ? ' (Simulation active)' : ''}
                </p>
              </div>
              {syncStatus.simulatedOffline && syncStatus.browserOnline && (
                <button
                  type="button"
                  onClick={toggleSimulatedOffline}
                  className="font-label text-label-md underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Repasser en ligne
                </button>
              )}
            </div>
          )}
          {activeSection === 'admin' && (
            <>
              <div className="flex items-center justify-between gap-gutter-md flex-wrap">
                <div
                  role="tablist"
                  aria-label="Sections d'administration"
                  className="inline-flex flex-wrap p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
                >
                  {ADMIN_TABS.map((tab) => {
                    const isSelected = activeAdminTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        id={`tab-${tab.id}`}
                        aria-selected={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        type="button"
                        onClick={() => setActiveAdminTab(tab.id)}
                        className={`px-gutter-md py-gutter-sm rounded-sm font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary ${
                          isSelected
                            ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeAdminTab === 'creneaux' && (
                <AdminCreneauxTab
                  slots={state.slots}
                  onSaveSlot={upsertSlotAndNotify}
                  onDeleteSlot={deleteSlot}
                  pushEnabled={state.notificationPrefs.enabled}
                  onOpenPushSettings={() => setPushPanelOpen(true)}
                />
              )}
              {activeAdminTab === 'delegues' && (
                <AdminDeleguesTab
                  delegates={state.delegates}
                  onUpdateStatus={updateDelegateStatus}
                />
              )}
              {activeAdminTab === 'annonces' && (
                <AdminAnnoncesTab
                  announcements={state.announcements}
                  onModerate={moderateAnnouncement}
                  onCreateOfficial={submitAnnouncement}
                />
              )}
              {activeAdminTab === 'notes' && (
                <AdminNotesTab
                  grades={state.grades}
                  onUpdateGrade={updateGrade}
                  onExport={(format, filename) =>
                    pushToast({
                      title: `Export ${format} réussi`,
                      description: filename,
                      tone: 'success',
                    })
                  }
                />
              )}
            </>
          )}

          {activeSection === 'accueil' && (
            <AccueilView
              slots={state.slots}
              announcements={state.announcements}
              grades={state.grades}
              unreadCount={unreadCount}
              onNavigate={handleNavigate}
              onOpenSimulator={handleOpenSimulator}
              onMarkRead={markAnnouncementRead}
              onExport={(format, filename) =>
                pushToast({
                  title: `Relevé exporté en ${format}`,
                  description: filename,
                  tone: 'success',
                })
              }
            />
          )}

          {activeSection === 'emploi' && (
            <EmploiView
              slots={state.slots}
              isOnline={syncStatus.isOnline}
              lastSyncedAt={syncStatus.lastSyncedAt}
              initialSearch={timetableSearch}
              onManageSlots={() => handleNavigate('admin', 'creneaux')}
              onExport={(format, filename) =>
                pushToast({
                  title: `Emploi du temps exporté (${format})`,
                  description: filename,
                  tone: 'success',
                })
              }
              onError={(message) =>
                pushToast({
                  title: 'Erreur d’export',
                  description: message,
                  tone: 'error',
                })
              }
            />
          )}

          {activeSection === 'examens' && (
            <ExamensView
              exams={INITIAL_FINAL_EXAMS}
              initialSearch={examSearch}
              onNotify={(title, description) =>
                pushToast({ title, description, tone: 'success' })
              }
            />
          )}

          {activeSection === 'annonces' && (
            <AnnoncesView
              announcements={state.announcements}
              initialSearch={announcementSearch}
              onMarkRead={markAnnouncementRead}
              onMarkAllRead={markAllAnnouncementsRead}
            />
          )}

          {activeSection === 'notes' && (
            <NotesView
              grades={state.grades}
              initialTab={notesInitialTab}
              isOnline={syncStatus.isOnline}
              lastSyncedAt={syncStatus.lastSyncedAt}
              onExport={(format, filename) =>
                pushToast({
                  title: `Relevé exporté en ${format}`,
                  description: filename,
                  tone: 'success',
                })
              }
              onNotify={(title, description) =>
                pushToast({ title, description, tone: 'info' })
              }
            />
          )}

          {activeSection === 'annuaire' && (
            <AnnuaireView
              initialSearch={directorySearch}
              onNotify={(title, description) =>
                pushToast({ title, description, tone: 'success' })
              }
            />
          )}

          {activeSection === 'delegue' && (
            <DelegueView
              delegates={state.delegates}
              onSubmitAnnouncement={submitAnnouncement}
            />
          )}

          {activeSection === 'profil' && (
            <ProfilView
              themeMode={state.themeMode}
              themeSchedule={state.themeSchedule}
              evaluatedThemeSchedule={evaluatedThemeSchedule}
              systemPrefersDark={systemPrefersDark}
              highContrast={state.highContrast}
              statusPatterns={state.statusPatterns}
              notificationPrefs={state.notificationPrefs}
              notificationHistoryCount={state.notificationHistory.length}
              onChangeThemeMode={setThemeMode}
              onUpdateThemeSchedule={updateThemeSchedule}
              onToggleHighContrast={toggleHighContrast}
              onToggleStatusPatterns={toggleStatusPatterns}
              onTogglePushEnabled={() =>
                updateNotificationPrefs({
                  enabled: !state.notificationPrefs.enabled,
                })
              }
              onOpenPushSettings={() => setPushPanelOpen(true)}
              onResetDemoData={resetDemoData}
              onNotify={(title, description, tone = 'info') =>
                pushToast({ title, description, tone })
              }
            />
          )}
          <footer className="hidden print:flex items-center justify-between pt-3 mt-4 border-t border-[#DDD8D2] text-[10px] text-[#5C5C5C]">
            <span>
              Document provisoire généré depuis le Portail Étudiant UGB — Saint-Louis, Sénégal
            </span>
            <span className="font-mono">UFR SAT • L2 Informatique</span>
          </footer>
        </main>
      </div>

      <PushNotificationsPanel
        open={pushPanelOpen}
        onClose={() => setPushPanelOpen(false)}
        prefs={state.notificationPrefs}
        history={state.notificationHistory}
        announcements={state.announcements}
        urgentUnreadCount={urgentUnreadCount}
        permission={notificationPermission}
        onUpdatePrefs={updateNotificationPrefs}
        onRequestPermission={requestNotificationPermission}
        onSendTest={sendTestRoomNotification}
        onClearHistory={clearNotificationHistory}
        onMarkNotificationRead={markNotificationRead}
        onMarkAnnouncementRead={markAnnouncementRead}
        onMarkAllNotificationsRead={markAllNotificationsRead}
        onNavigateToAlert={handleNavigateFromAlert}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
