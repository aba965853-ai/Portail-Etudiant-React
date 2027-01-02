import { useState } from 'react';
import { THEME_CITY_PRESETS } from '../../data/seed';
import type {
  RoomChangeNotificationPrefs,
  ThemeMode,
  ThemeSchedule,
} from '../../data/types';
import type { EvaluatedThemeSchedule } from '../../utils/sunSchedule';
import { SlotStatusBadge, SlotTypeBadge } from '../Badges';
import { Icon } from '../Icon';
import { StudentBadgeCard } from '../StudentBadgeCard';

interface ProfilViewProps {
  themeMode: ThemeMode;
  themeSchedule: ThemeSchedule;
  evaluatedThemeSchedule: EvaluatedThemeSchedule;
  systemPrefersDark: boolean;
  highContrast: boolean;
  statusPatterns: boolean;
  notificationPrefs: RoomChangeNotificationPrefs;
  notificationHistoryCount: number;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onUpdateThemeSchedule: (patch: Partial<ThemeSchedule>) => void;
  onToggleHighContrast: () => void;
  onToggleStatusPatterns: () => void;
  onTogglePushEnabled: () => void;
  onOpenPushSettings: () => void;
  onResetDemoData: () => void;
  onNotify?: (title: string, description?: string, tone?: 'info' | 'warning' | 'success') => void;
}

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: string }> = [
  { id: 'system', label: 'Système', icon: 'contrast' },
  { id: 'light', label: 'Clair', icon: 'light_mode' },
  { id: 'dark', label: 'Sombre', icon: 'dark_mode' },
  { id: 'schedule', label: 'Horaire', icon: 'wb_twilight' },
];

export function ProfilView({
  themeMode,
  themeSchedule,
  evaluatedThemeSchedule,
  systemPrefersDark,
  highContrast,
  statusPatterns,
  notificationPrefs,
  notificationHistoryCount,
  onChangeThemeMode,
  onUpdateThemeSchedule,
  onToggleHighContrast,
  onToggleStatusPatterns,
  onTogglePushEnabled,
  onOpenPushSettings,
  onResetDemoData,
  onNotify,
}: ProfilViewProps) {
  const [locating, setLocating] = useState(false);

  const selectedCityId =
    THEME_CITY_PRESETS.find(
      (c) =>
        Math.abs(c.latitude - themeSchedule.latitude) < 0.01 &&
        Math.abs(c.longitude - themeSchedule.longitude) < 0.01,
    )?.id ?? 'custom';

  const handleUseGeolocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.(
        'Géolocalisation indisponible',
        'Utilisez la liste des villes ou les horaires fixes.',
        'warning',
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 10000) / 10000;
        const lng = Math.round(pos.coords.longitude * 10000) / 10000;
        onUpdateThemeSchedule({
          source: 'sunset',
          cityLabel: `Position actuelle (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
          latitude: lat,
          longitude: lng,
        });
        setLocating(false);
        onNotify?.(
          'Heures solaires actualisées',
          `Lever et coucher calculés pour ${lat.toFixed(2)}°, ${lng.toFixed(2)}°.`,
          'success',
        );
      },
      () => {
        setLocating(false);
        onNotify?.(
          'Position refusée ou indisponible',
          'Sélectionnez une ville dans la liste pour calculer le coucher du soleil.',
          'warning',
        );
      },
      { timeout: 6000 },
    );
  };

  const lightPct = (evaluatedThemeSchedule.lightStartMinutes / 1440) * 100;
  const darkPct = (evaluatedThemeSchedule.darkStartMinutes / 1440) * 100;
  const dayBarLeft = Math.min(lightPct, darkPct);
  const dayBarWidth = Math.abs(darkPct - lightPct);
  const isNormalDayOrder =
    evaluatedThemeSchedule.lightStartMinutes < evaluatedThemeSchedule.darkStartMinutes;
  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      <StudentBadgeCard onNotify={onNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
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

        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex items-start gap-gutter-sm min-w-0">
              <div className="w-10 h-10 rounded-md bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
                <Icon
                  name={
                    notificationPrefs.enabled
                      ? 'notifications_active'
                      : 'notifications_off'
                  }
                  size={20}
                />
              </div>
              <div className="min-w-0">
                <h2
                  id="label-push-profil"
                  className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
                >
                  Notifications push (changements de salles)
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Configurez les canaux, cours suivis, heures calmes et envoyez une alerte de test.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationPrefs.enabled}
              aria-labelledby="label-push-profil"
              onClick={onTogglePushEnabled}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                notificationPrefs.enabled
                  ? 'bg-light-primary border-light-primary dark:bg-dark-primary dark:border-dark-primary'
                  : 'bg-light-surface-container-highest border-light-outline dark:bg-dark-surface-container-highest dark:border-dark-outline'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full transition-transform ${
                  notificationPrefs.enabled
                    ? 'translate-x-5 bg-light-on-primary dark:bg-dark-on-primary'
                    : 'translate-x-1 bg-light-on-surface-variant dark:bg-dark-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-xs">
            <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Périmètre
              </p>
              <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {notificationPrefs.scope === 'all'
                  ? 'Tous les cours L2'
                  : `${notificationPrefs.selectedCourses.length} cours ciblés`}
              </p>
            </div>
            <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Heures calmes
              </p>
              <p className="font-mono text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                {notificationPrefs.quietHours.enabled
                  ? `${notificationPrefs.quietHours.start} – ${notificationPrefs.quietHours.end}`
                  : 'Désactivées'}
              </p>
            </div>
            <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Historique
              </p>
              <p className="font-mono text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                {notificationHistoryCount} alertes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPushSettings}
            className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-md py-gutter-sm font-label text-label-md hover:bg-light-on-primary-container dark:hover:bg-[#ffcbc6] cursor-pointer"
          >
            <Icon name="tune" size={18} />
            <span>Configurer les notifications push</span>
          </button>
        </section>
      </div>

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
              {themeMode === 'schedule'
                ? `Mode actif : ${evaluatedThemeSchedule.isDark ? 'Sombre' : 'Clair'} • Prochaine bascule (${evaluatedThemeSchedule.nextSwitchMode === 'dark' ? 'sombre' : 'clair'}) à ${evaluatedThemeSchedule.nextSwitchLabel}.`
                : `Système détecté : ${systemPrefersDark ? 'Sombre' : 'Clair'}. Choisissez Horaire pour suivre le coucher du soleil.`}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Sélection du thème"
            className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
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
                  className={`inline-flex items-center justify-center gap-1 px-gutter-xs py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-light-primary ${
                    active
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <Icon name={opt.icon} size={15} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {themeMode === 'schedule' && (
            <div className="animate-surface-enter mt-gutter-xs rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-md">
              {/* Source switcher */}
              <div className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => onUpdateThemeSchedule({ source: 'sunset' })}
                  className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap ${
                    themeSchedule.source === 'sunset'
                      ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <Icon name="wb_twilight" size={14} />
                  <span>Coucher du soleil</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateThemeSchedule({ source: 'custom' })}
                  className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer whitespace-nowrap ${
                    themeSchedule.source === 'custom'
                      ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <Icon name="schedule" size={14} />
                  <span>Horaires fixes</span>
                </button>
              </div>

              {/* 24h Day / Night Visual Bar */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-label-sm font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="inline-flex items-center gap-1">
                    <Icon name="wb_sunny" size={13} className="text-ugb-or" />
                    <span>{evaluatedThemeSchedule.lightStartLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Icon name="dark_mode" size={13} />
                    <span>{evaluatedThemeSchedule.darkStartLabel}</span>
                  </span>
                </div>
                <div
                  className={`relative h-2.5 w-full rounded-full overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant ${
                    isNormalDayOrder
                      ? 'bg-[#2B2424] dark:bg-[#0B0909]'
                      : 'bg-light-secondary-container dark:bg-[#C9972C]/40'
                  }`}
                  aria-label="Cycle jour et nuit sur 24 heures"
                >
                  <div
                    className={`absolute top-0 bottom-0 ${
                      isNormalDayOrder
                        ? 'bg-[#F5BE50] dark:bg-[#E0A93E]'
                        : 'bg-[#2B2424] dark:bg-[#0B0909]'
                    }`}
                    style={{
                      left: `${dayBarLeft}%`,
                      width: `${dayBarWidth}%`,
                    }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-light-primary border-2 border-white dark:bg-dark-primary dark:border-[#121010]"
                    style={{ left: `${evaluatedThemeSchedule.daylightProgress}%` }}
                    title={`Heure actuelle`}
                  />
                </div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Prochaine bascule : mode{' '}
                  <strong>
                    {evaluatedThemeSchedule.nextSwitchMode === 'dark' ? 'sombre' : 'clair'}
                  </strong>{' '}
                  à{' '}
                  <span className="font-mono tabular-nums">
                    {evaluatedThemeSchedule.nextSwitchLabel}
                  </span>
                </p>
              </div>

              {themeSchedule.source === 'sunset' ? (
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="theme-sun-city"
                    className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Localisation solaire ({themeSchedule.cityLabel})
                  </label>
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <select
                      id="theme-sun-city"
                      value={selectedCityId}
                      onChange={(e) => {
                        const preset = THEME_CITY_PRESETS.find(
                          (p) => p.id === e.target.value,
                        );
                        if (preset) {
                          onUpdateThemeSchedule({
                            cityLabel: preset.label,
                            latitude: preset.latitude,
                            longitude: preset.longitude,
                          });
                        }
                      }}
                      className="flex-1 min-w-[160px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs font-body text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                    >
                      {THEME_CITY_PRESETS.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.label}
                        </option>
                      ))}
                      {selectedCityId === 'custom' && (
                        <option value="custom">{themeSchedule.cityLabel}</option>
                      )}
                    </select>
                    <button
                      type="button"
                      disabled={locating}
                      onClick={handleUseGeolocation}
                      className="inline-flex items-center gap-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <Icon name="my_location" size={14} />
                      <span>{locating ? 'Localisation...' : 'Ma position'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Mode clair à
                    </span>
                    <input
                      type="time"
                      value={themeSchedule.customLightTime}
                      onChange={(e) =>
                        onUpdateThemeSchedule({ customLightTime: e.target.value })
                      }
                      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Mode sombre à
                    </span>
                    <input
                      type="time"
                      value={themeSchedule.customDarkTime}
                      onChange={(e) =>
                        onUpdateThemeSchedule({ customDarkTime: e.target.value })
                      }
                      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                    />
                  </label>
                </div>
              )}
            </div>
          )}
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
    </div>
  );
}
