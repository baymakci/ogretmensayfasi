export type NoteCategory = 'Ders Notu' | 'Öğrenci Gözlemi' | 'Hatırlatma' | 'Genel';

export interface StudentRow {
  id: string;
  name: string;
  columns: [string, string, string, string, string];
}

export interface ArchiveEntry {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  dateKey: string | null; // YYYY-MM-DD
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalLinksConfig {
  studentTrackingUrl: string;
  archiveUrl: string;
}

export interface GameItem {
  id: string;
  title: string;
  url: string;
  gradeOrTopic: string;
  createdAt: string;
}

export type LeftPanelTab = 'students' | 'games';

export type WorkspaceTab = 'overview' | 'students' | 'games' | 'archive' | 'notes' | 'exams';
