import { ArchiveEntry, ExternalLinksConfig, GameItem, NoteItem, StudentRow } from '../types';

export const STORAGE_KEYS = {
  AUTH: 'ogretmen_masasi_auth_v1',
  LINKS: 'ogretmen_masasi_links_v1',
  STUDENTS: 'ogretmen_masasi_students_v1',
  GAMES: 'ogretmen_masasi_games_v1',
  ARCHIVE: 'ogretmen_masasi_archive_v1',
  NOTES: 'ogretmen_masasi_notes_v1',
} as const;

export const DEFAULT_CSV_FALLBACK = `ad soyad,1,2,3,4,5
ahmet,,,,,
mehmet,,,,,
ayşe,,,,,
veli,,,,,
murat,,,,,`;

export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeGameUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  if (
    trimmed.startsWith('./') ||
    trimmed.startsWith('/') ||
    /^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*\.html?([?#].*)?$/i.test(trimmed)
  ) {
    return trimmed.startsWith('/') || trimmed.startsWith('./')
      ? trimmed
      : `./${trimmed}`;
  }
  return sanitizeExternalUrl(trimmed);
}

export function parseStudentCsv(csvText: string): StudentRow[] {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  const lines = cleanText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const dataLines = lines[0].toLowerCase().startsWith('ad soyad') ? lines.slice(1) : lines;

  return dataLines.map((line, index) => {
    const parts = line.split(',').map((cell) => cell.trim());
    const rawName = parts[0] || `Öğrenci ${index + 1}`;
    const formattedName = rawName.charAt(0).toLocaleUpperCase('tr-TR') + rawName.slice(1);

    return {
      id: `student-${index + 1}-${rawName.toLowerCase().replace(/\s+/g, '-')}`,
      name: formattedName,
      columns: [
        parts[1] ?? '',
        parts[2] ?? '',
        parts[3] ?? '',
        parts[4] ?? '',
        parts[5] ?? '',
      ],
    };
  });
}

export function exportStudentsToCsv(students: StudentRow[]): string {
  const header = 'ad soyad,1,2,3,4,5';
  const rows = students.map((student) => {
    const safeName = student.name.replace(/,/g, ' ');
    const cols = student.columns.map((c) => c.replace(/,/g, ' '));
    return [safeName, ...cols].join(',');
  });
  return '\uFEFF' + [header, ...rows].join('\r\n');
}

export function loadStoredAuth(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.AUTH) === 'authenticated:bayram';
  } catch {
    return false;
  }
}

export function saveStoredAuth(isAuthenticated: boolean): void {
  try {
    if (isAuthenticated) {
      localStorage.setItem(STORAGE_KEYS.AUTH, 'authenticated:bayram');
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadLinksConfig(): ExternalLinksConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LINKS);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ExternalLinksConfig>;
      return {
        studentTrackingUrl: typeof parsed.studentTrackingUrl === 'string' ? parsed.studentTrackingUrl : '',
        archiveUrl: typeof parsed.archiveUrl === 'string' ? parsed.archiveUrl : '',
      };
    }
  } catch {
    // Fallback below
  }
  return {
    studentTrackingUrl: '',
    archiveUrl: '',
  };
}

export function saveLinksConfig(config: ExternalLinksConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function loadStudents(): StudentRow[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (raw) {
      return JSON.parse(raw) as StudentRow[];
    }
  } catch {
    // Ignore
  }
  return null;
}

export function saveStudents(students: StudentRow[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
  } catch {
    // Ignore
  }
}

export function loadArchiveEntries(): ArchiveEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ARCHIVE);
    if (raw) {
      return JSON.parse(raw) as ArchiveEntry[];
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveArchiveEntries(entries: ArchiveEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ARCHIVE, JSON.stringify(entries));
  } catch {
    // Ignore
  }
}

const DONANIM_YAZILIM_URL =
  'https://baymakci.my.canva.site/5-s-n-f-donan-m-yaz-l-m-oyunu';
const HARITADA_BUL_URL =
  'https://baymakci.my.canva.site/t-rkiye-iller-oyun-haritas';
const RENK_OYUNU_URL = './renkoyun.html';
const YUZ_ALGILAMA_URL = './yuzalgilama.html';
const LANDMARK_ORNEGI_URL = './landmark.html';
const SANAL_PAINT_URL = './sanalpaint.html';

export const DEFAULT_GAMES: GameItem[] = [
  {
    id: 'game-donanim-yazilim',
    title: 'Donanım Yazılım',
    url: DONANIM_YAZILIM_URL,
    gradeOrTopic: '5. Sınıf · Etkileşimli Oyun',
    createdAt: '2026-12-07T06:27:36.000Z',
  },
  {
    id: 'game-onluga-yuvarla',
    title: 'Onluğa Yuvarla',
    url: 'https://baymakci.my.canva.site/',
    gradeOrTopic: 'Matematik · Etkileşimli Oyun',
    createdAt: '2026-12-07T10:06:31.000Z',
  },
  {
    id: 'game-haritada-bul',
    title: 'Haritada Bul',
    url: HARITADA_BUL_URL,
    gradeOrTopic: 'Türkiye İller Oyunu · Etkileşimli Harita',
    createdAt: '2026-12-07T12:49:40.000Z',
  },
  {
    id: 'game-renk-oyunu',
    title: 'Renk Oyunu',
    url: RENK_OYUNU_URL,
    gradeOrTopic: 'İşaret Parmağı Takibi · renkoyun.html',
    createdAt: '2026-12-08T05:25:36.000Z',
  },
  {
    id: 'game-yuz-algilama',
    title: 'Yüz Algılama',
    url: YUZ_ALGILAMA_URL,
    gradeOrTopic: 'Kamera Yüz Takibi · yuzalgilama.html',
    createdAt: '2026-12-08T09:04:55.000Z',
  },
  {
    id: 'game-landmark-ornegi',
    title: 'Landmark Örneği',
    url: LANDMARK_ORNEGI_URL,
    gradeOrTopic: 'Landmark Uygulaması · landmark.html',
    createdAt: '2026-12-08T09:11:25.000Z',
  },
  {
    id: 'game-sanal-paint',
    title: 'Sanal Paint',
    url: SANAL_PAINT_URL,
    gradeOrTopic: 'Çizim Uygulaması · sanalpaint.html',
    createdAt: '2026-12-08T09:35:07.000Z',
  },
];

const GAMES_SEED_V9_KEY = 'ogretmen_masasi_games_seeded_v9';

export function loadGames(): GameItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GAMES);
    if (raw) {
      const parsed = JSON.parse(raw) as GameItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const alreadySeededV9 = localStorage.getItem(GAMES_SEED_V9_KEY) === '1';
        if (!alreadySeededV9) {
          let updated = parsed.map((game) => {
            if (game.id === 'game-donanim-yazilim') {
              return { ...game, url: DONANIM_YAZILIM_URL };
            }
            if (game.id === 'game-renk-oyunu') {
              return {
                ...game,
                url: RENK_OYUNU_URL,
                gradeOrTopic: 'İşaret Parmağı Takibi · renkoyun.html',
              };
            }
            return game;
          });
          const hasOnlugaYuvarla = updated.some(
            (g) =>
              g.id === 'game-onluga-yuvarla' ||
              g.url === 'https://baymakci.my.canva.site/'
          );
          if (!hasOnlugaYuvarla) {
            updated = [...updated, DEFAULT_GAMES[1]];
          }
          const hasHaritadaBul = updated.some(
            (g) =>
              g.id === 'game-haritada-bul' || g.url === HARITADA_BUL_URL
          );
          if (!hasHaritadaBul) {
            updated = [...updated, DEFAULT_GAMES[2]];
          }
          const hasRenkOyunu = updated.some(
            (g) =>
              g.id === 'game-renk-oyunu' || g.url === RENK_OYUNU_URL
          );
          if (!hasRenkOyunu) {
            updated = [...updated, DEFAULT_GAMES[3]];
          }
          const hasYuzAlgilama = updated.some(
            (g) =>
              g.id === 'game-yuz-algilama' || g.url === YUZ_ALGILAMA_URL
          );
          if (!hasYuzAlgilama) {
            updated = [...updated, DEFAULT_GAMES[4]];
          }
          const hasLandmark = updated.some(
            (g) =>
              g.id === 'game-landmark-ornegi' || g.url === LANDMARK_ORNEGI_URL
          );
          if (!hasLandmark) {
            updated = [...updated, DEFAULT_GAMES[5]];
          }
          const hasSanalPaint = updated.some(
            (g) =>
              g.id === 'game-sanal-paint' || g.url === SANAL_PAINT_URL
          );
          if (!hasSanalPaint) {
            updated = [...updated, DEFAULT_GAMES[6]];
          }
          localStorage.setItem(STORAGE_KEYS.GAMES, JSON.stringify(updated));
          localStorage.setItem(GAMES_SEED_V9_KEY, '1');
          return updated;
        }
        return parsed;
      }
    }
    localStorage.setItem(GAMES_SEED_V9_KEY, '1');
  } catch {
    // Ignore
  }
  return DEFAULT_GAMES;
}

export function saveGames(games: GameItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GAMES, JSON.stringify(games));
    localStorage.setItem(GAMES_SEED_V9_KEY, '1');
  } catch {
    // Ignore
  }
}

export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTurkishDateFromKey(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) return dateKey;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function loadNotes(): NoteItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTES);
    if (raw) {
      return JSON.parse(raw) as NoteItem[];
    }
  } catch {
    // Ignore
  }
  const todayKey = getTodayDateKey();
  return [
    {
      id: 'note-initial-1',
      title: 'Haftalık Öğrenci Değerlendirme Kontrolü',
      content: 'Ahmet, Mehmet, Ayşe, Veli ve Murat için 1-5 arası etkinlik sütunlarını güncelle.',
      category: 'Ders Notu',
      dateKey: todayKey,
      pinned: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'note-initial-2',
      title: 'Yapay Zeka Görsel Arşivi',
      content: 'Yeni üretilen ders materyali görsellerini Arşivim klasörüne ekle ve kategorize et.',
      category: 'Hatırlatma',
      dateKey: todayKey,
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function saveNotes(notes: NoteItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  } catch {
    // Ignore
  }
}
