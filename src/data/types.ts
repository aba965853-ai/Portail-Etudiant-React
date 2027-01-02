export type NavSection =
  | 'accueil'
  | 'emploi'
  | 'examens'
  | 'annonces'
  | 'notes'
  | 'annuaire'
  | 'delegue'
  | 'admin'
  | 'profil';

export type AdminTab = 'delegues' | 'annonces' | 'notes' | 'creneaux';

export type DayOfWeek = 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi';

export type SlotType = 'CM' | 'TD' | 'TP';

export type SlotStatus = 'Maintenu' | 'Salle modifiée' | 'Reporté' | 'Annulé';

export interface CourseOption {
  code: string;
  label: string;
  fullTitle: string;
  professor: string;
  ue: string;
  credits: number;
}

export interface ScheduleSlot {
  id: string;
  day: DayOfWeek;
  timeRange: string;
  type: SlotType;
  group?: string;
  courseCode: string;
  courseTitle: string;
  room: string;
  previousRoom?: string;
  professor: string;
  status: SlotStatus;
  note?: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'Horaire' | 'Examen' | 'Bourse' | 'Campus';
  author: string;
  date: string;
  status: 'published' | 'pending' | 'rejected';
  unread: boolean;
  priority?: 'normal' | 'urgent';
  sourceSlotId?: string;
}

export type DelegateRequestStatus = 'En attente' | 'Validé' | 'Refusé';

export interface DelegateRequest {
  id: string;
  studentName: string;
  matricule: string;
  program: string;
  group: string;
  email: string;
  submittedAt: string;
  motivation: string;
  status: DelegateRequestStatus;
}

export interface StudentGrade {
  id: string;
  matricule: string;
  studentName: string;
  courseCode: string;
  cc: number;
  exam: number;
  published: boolean;
}

export type ThemeMode = 'system' | 'light' | 'dark' | 'schedule';

export type ThemeScheduleSource = 'sunset' | 'custom';

export interface ThemeSchedule {
  source: ThemeScheduleSource;
  cityLabel: string;
  latitude: number;
  longitude: number;
  customLightTime: string;
  customDarkTime: string;
}

export type BrowserNotificationPermission =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export interface RoomChangeNotificationPrefs {
  enabled: boolean;
  channels: {
    browserPush: boolean;
    inAppBanner: boolean;
    sound: boolean;
    vibration: boolean;
  };
  eventTypes: {
    roomChange: boolean;
    postponed: boolean;
    cancelled: boolean;
    maintained: boolean;
  };
  scope: 'all' | 'custom';
  selectedCourses: string[];
  selectedGroups: string[];
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
  leadTimeMinutes: 0 | 15 | 30 | 60;
}

export interface DispatchedNotification {
  id: string;
  slotId?: string;
  announcementId?: string;
  kind?: 'schedule' | 'announcement' | 'test';
  courseCode: string;
  title: string;
  body: string;
  status: SlotStatus;
  urgent?: boolean;
  read?: boolean;
  channel: 'Navigateur + App' | 'App en direct' | 'Différée (heures calmes)' | 'Test';
  sentAt: string;
}

export type DirectoryRole = 'Enseignant' | 'Administration' | 'Étudiant';

export interface DirectoryMember {
  id: string;
  fullName: string;
  role: DirectoryRole;
  title: string;
  department: string;
  email: string;
  phone: string;
  officeOrGroup: string;
  matriculeOrId: string;
  availability: string;
  courses?: string[];
}

export interface FinalExam {
  id: string;
  courseCode: string;
  title: string;
  ue: string;
  credits: number;
  dateIso: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationLabel: string;
  room: string;
  previousRoom?: string;
  building: string;
  seatZone: string;
  professor: string;
  examType: 'Écrit' | 'Pratique';
  status: 'Confirmé' | 'Salle modifiée';
  instructions: string;
}

export interface PortalState {
  slots: ScheduleSlot[];
  announcements: Announcement[];
  delegates: DelegateRequest[];
  grades: StudentGrade[];
  themeMode: ThemeMode;
  themeSchedule: ThemeSchedule;
  highContrast: boolean;
  statusPatterns: boolean;
  notificationPrefs: RoomChangeNotificationPrefs;
  notificationHistory: DispatchedNotification[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}
