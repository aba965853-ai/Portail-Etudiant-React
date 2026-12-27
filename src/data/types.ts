export type NavSection =
  | 'accueil'
  | 'emploi'
  | 'annonces'
  | 'notes'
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

export type ThemeMode = 'system' | 'light' | 'dark';

export interface PortalState {
  slots: ScheduleSlot[];
  announcements: Announcement[];
  delegates: DelegateRequest[];
  grades: StudentGrade[];
  themeMode: ThemeMode;
  highContrast: boolean;
  statusPatterns: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}
