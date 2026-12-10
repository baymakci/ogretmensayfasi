import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  FileText,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  StickyNote,
  Users,
} from 'lucide-react';
import { LoginScreen } from './components/LoginScreen';
import {
  SheetsSyncStatus,
  StudentTrackingPanel,
} from './components/StudentTrackingPanel';
import {
  PendingSheetsMinusSync,
  SheetsConfirmModal,
} from './components/SheetsConfirmModal';
import { GamesPanel } from './components/GamesPanel';
import { ClockCalendarPanel } from './components/ClockCalendarPanel';
import { ArchivePanel } from './components/ArchivePanel';
import { NotesPanel } from './components/NotesPanel';
import { ChatbotWidget } from './components/ChatbotWidget';
import {
  clearAccessToken,
  getAccessToken,
  GoogleAuthError,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from './utils/googleAuth';
import { AuthDomainHelpInfo } from './components/UnauthorizedDomainNotice';
import {
  parseGoogleSpreadsheetUrl,
  resolveStudentCellTarget,
  SheetCellTarget,
  SheetsApiError,
  writeMinusToGoogleSheet,
} from './utils/googleSheets';
import {
  ArchiveEntry,
  ExternalLinksConfig,
  GameItem,
  LeftPanelTab,
  NoteCategory,
  NoteItem,
  StudentRow,
  WorkspaceTab,
} from './types';
import {
  DEFAULT_CSV_FALLBACK,
  loadArchiveEntries,
  loadGames,
  loadLinksConfig,
  loadNotes,
  loadStoredAuth,
  loadStudents,
  parseStudentCsv,
  saveArchiveEntries,
  saveGames,
  saveLinksConfig,
  saveNotes,
  saveStoredAuth,
  saveStudents,
} from './utils/storage';

const NAV_ITEMS = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'students', label: 'Öğrenci Takip', icon: Users },
  { id: 'games', label: 'Oyunlarım', icon: Gamepad2 },
  { id: 'exams', label: '5. Sınıf Sınavlar', icon: FileText },
  { id: 'archive', label: 'Arşivim', icon: FolderOpen },
  { id: 'notes', label: 'Notlar', icon: StickyNote },
] as const;

const FIFTH_GRADE_EXAMS = [
  {
    id: 'math-exam-1',
    label: 'Matematik 1. Sınav',
    description: '1. Dönem 1. Yazılı (PDF)',
    url: './5_Sinif_Matematik_1_Donem_1_Yazili.pdf',
  },
  {
    id: 'math-exam-2',
    label: 'Matematik 2. Sınav',
    description: '1. Dönem 2. Yazılı (PDF)',
    url: './5_Sinif_Matematik_1_Donem_2_Yazili.pdf',
  },
] as const;

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    loadStoredAuth()
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('students');
  const [isExamsMenuOpen, setIsExamsMenuOpen] = useState<boolean>(true);
  const [linksConfig, setLinksConfig] = useState<ExternalLinksConfig>(() =>
    loadLinksConfig()
  );
  const [students, setStudents] = useState<StudentRow[]>(() => {
    const stored = loadStudents();
    return stored ?? parseStudentCsv(DEFAULT_CSV_FALLBACK);
  });
  const [games, setGames] = useState<GameItem[]>(() => loadGames());
  const [archiveEntries, setArchiveEntries] = useState<ArchiveEntry[]>(() =>
    loadArchiveEntries()
  );
  const [notes, setNotes] = useState<NoteItem[]>(() => loadNotes());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [sheetsStatus, setSheetsStatus] = useState<SheetsSyncStatus | null>(null);

  const [pendingSheetsSync, setPendingSheetsSync] =
    useState<PendingSheetsMinusSync | null>(null);
  const [sheetsTarget, setSheetsTarget] = useState<SheetCellTarget | null>(null);
  const [isResolvingSheet, setIsResolvingSheet] = useState(false);
  const [isWritingSheet, setIsWritingSheet] = useState(false);
  const [sheetsModalError, setSheetsModalError] = useState<string | null>(null);
  const [authDomainHelp, setAuthDomainHelp] = useState<AuthDomainHelpInfo | null>(null);
  const [sheetsNeedsReauth, setSheetsNeedsReauth] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setIsGoogleConnected(true);
        setGoogleUserEmail(user.email ?? user.displayName ?? null);
        setSheetsNeedsReauth(false);
      },
      () => {
        setIsGoogleConnected(false);
        setGoogleUserEmail(null);
      }
    );
    return unsubscribe;
  }, []);

  const resolvePendingSheetTarget = useCallback(
    async (
      pending: PendingSheetsMinusSync,
      spreadsheetUrl: string,
      accessToken: string
    ) => {
      setIsResolvingSheet(true);
      setSheetsModalError(null);
      setSheetsNeedsReauth(false);
      setSheetsTarget(null);
      try {
        const target = await resolveStudentCellTarget({
          spreadsheetUrl,
          studentName: pending.studentName,
          colIndex: pending.colIndex,
          accessToken,
        });
        setSheetsTarget(target);
      } catch (err) {
        if (err instanceof SheetsApiError && err.code === 'UNAUTHORIZED') {
          clearAccessToken();
          setIsGoogleConnected(false);
          setSheetsNeedsReauth(true);
        }
        setSheetsModalError(
          err instanceof Error
            ? err.message
            : 'Google E-Tablo bilgileri okunurken bir hata oluştu.'
        );
      } finally {
        setIsResolvingSheet(false);
      }
    },
    []
  );

  const handleGoogleSignIn = async () => {
    setIsGoogleSigningIn(true);
    setSheetsModalError(null);
    setAuthDomainHelp(null);
    try {
      const result = await googleSignIn();
      setIsGoogleConnected(true);
      setGoogleUserEmail(result.user.email ?? result.user.displayName ?? null);
      setSheetsNeedsReauth(false);
      setSheetsStatus({
        type: 'success',
        message: 'Google hesabı bağlandı. Artık "-" girişlerini Google E-Tabloya işleyebilirsiniz.',
      });
      if (pendingSheetsSync && linksConfig.studentTrackingUrl) {
        await resolvePendingSheetTarget(
          pendingSheetsSync,
          linksConfig.studentTrackingUrl,
          result.accessToken
        );
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.';
      const domainHelp: AuthDomainHelpInfo | null =
        err instanceof GoogleAuthError && err.hostname && err.settingsUrl
          ? { hostname: err.hostname, settingsUrl: err.settingsUrl }
          : null;
      setAuthDomainHelp(domainHelp);
      if (pendingSheetsSync) {
        setSheetsModalError(message);
      } else {
        setSheetsStatus({ type: 'error', message, domainHelp });
      }
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logoutGoogle();
    setIsGoogleConnected(false);
    setGoogleUserEmail(null);
    setSheetsStatus({
      type: 'info',
      message: 'Google E-Tablo bağlantısı kapatıldı.',
    });
  };

  const handleConfirmSheetsWrite = async () => {
    if (!sheetsTarget) return;
    const token = getAccessToken();
    if (!token) {
      setIsGoogleConnected(false);
      setSheetsNeedsReauth(true);
      setSheetsModalError(
        'Google oturumunuz bulunamadı. Lütfen yeniden Google ile giriş yapın.'
      );
      return;
    }

    setIsWritingSheet(true);
    setSheetsModalError(null);
    try {
      await writeMinusToGoogleSheet({
        target: sheetsTarget,
        accessToken: token,
      });
      setSheetsStatus({
        type: 'success',
        message: `${sheetsTarget.studentName} (${sheetsTarget.columnLabel}. sütun) · ${sheetsTarget.displayRange} hücresine "-" işlendi.`,
      });
      setPendingSheetsSync(null);
      setSheetsTarget(null);
    } catch (err) {
      if (err instanceof SheetsApiError && err.code === 'UNAUTHORIZED') {
        clearAccessToken();
        setIsGoogleConnected(false);
        setSheetsNeedsReauth(true);
      }
      setSheetsModalError(
        err instanceof Error
          ? err.message
          : 'Google E-Tabloya yazma sırasında bir hata oluştu.'
      );
    } finally {
      setIsWritingSheet(false);
    }
  };

  const handleCancelSheetsModal = () => {
    if (isWritingSheet) return;
    setPendingSheetsSync(null);
    setSheetsTarget(null);
    setSheetsModalError(null);
    setAuthDomainHelp(null);
    setSheetsNeedsReauth(false);
  };

  const handleLoginSuccess = () => {
    saveStoredAuth(true);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    saveStoredAuth(false);
    setIsAuthenticated(false);
  };

  const handleUpdateStudentTrackingUrl = (url: string) => {
    const updated = { ...linksConfig, studentTrackingUrl: url };
    setLinksConfig(updated);
    saveLinksConfig(updated);
    setSheetsStatus(null);
  };

  const handleUpdateArchiveUrl = (url: string) => {
    const updated = { ...linksConfig, archiveUrl: url };
    setLinksConfig(updated);
    saveLinksConfig(updated);
  };

  const handleUpdateStudentCell = (
    studentId: string,
    colIndex: number,
    value: string
  ) => {
    const targetStudent = students.find((s) => s.id === studentId);
    const prevValue = targetStudent?.columns[colIndex] ?? '';

    setStudents((prev) => {
      const next = prev.map((student) => {
        if (student.id !== studentId) return student;
        const nextCols = [...student.columns] as StudentRow['columns'];
        nextCols[colIndex] = value;
        return { ...student, columns: nextCols };
      });
      saveStudents(next);
      return next;
    });

    if (targetStudent && value.trim() === '-' && prevValue.trim() !== '-') {
      const parsedSheet = parseGoogleSpreadsheetUrl(linksConfig.studentTrackingUrl);
      if (!parsedSheet) {
        setSheetsStatus({
          type: 'info',
          message:
            '"-" işareti kaydedildi. Google E-Tabloya da işlemek için kalem simgesinden Google E-Tablo linkini kaydedin.',
        });
        return;
      }

      const pending: PendingSheetsMinusSync = {
        studentId,
        studentName: targetStudent.name,
        colIndex,
      };
      setPendingSheetsSync(pending);
      setSheetsModalError(null);
      setSheetsTarget(null);

      const token = getAccessToken();
      if (token) {
        void resolvePendingSheetTarget(
          pending,
          linksConfig.studentTrackingUrl,
          token
        );
      } else {
        setSheetsNeedsReauth(true);
      }
    }
  };

  const handleAddStudent = (name: string) => {
    const formattedName = name.charAt(0).toLocaleUpperCase('tr-TR') + name.slice(1);
    const newRow: StudentRow = {
      id: `student-${Date.now()}`,
      name: formattedName,
      columns: ['', '', '', '', ''],
    };
    setStudents((prev) => {
      const next = [...prev, newRow];
      saveStudents(next);
      return next;
    });
  };

  const handleDeleteStudent = (studentId: string) => {
    setStudents((prev) => {
      const next = prev.filter((s) => s.id !== studentId);
      saveStudents(next);
      return next;
    });
  };

  const handleAddArchiveEntry = (title: string, url: string, folder: string) => {
    const newEntry: ArchiveEntry = {
      id: `archive-${Date.now()}`,
      title,
      url,
      folder,
      createdAt: new Date().toISOString(),
    };
    setArchiveEntries((prev) => {
      const next = [newEntry, ...prev];
      saveArchiveEntries(next);
      return next;
    });
  };

  const handleDeleteArchiveEntry = (id: string) => {
    setArchiveEntries((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveArchiveEntries(next);
      return next;
    });
  };

  const handleAddGame = (title: string, url: string, gradeOrTopic: string) => {
    const newGame: GameItem = {
      id: `game-${Date.now()}`,
      title,
      url,
      gradeOrTopic,
      createdAt: new Date().toISOString(),
    };
    setGames((prev) => {
      const next = [...prev, newGame];
      saveGames(next);
      return next;
    });
  };

  const handleUpdateGameUrl = (id: string, url: string) => {
    setGames((prev) => {
      const next = prev.map((game) =>
        game.id === id ? { ...game, url } : game
      );
      saveGames(next);
      return next;
    });
  };

  const handleDeleteGame = (id: string) => {
    setGames((prev) => {
      const next = prev.filter((game) => game.id !== id);
      saveGames(next);
      return next;
    });
  };

  const handleAddNote = (
    title: string,
    content: string,
    category: NoteCategory,
    dateKey: string | null
  ) => {
    const nowIso = new Date().toISOString();
    const newNote: NoteItem = {
      id: `note-${Date.now()}`,
      title,
      content,
      category,
      dateKey,
      pinned: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setNotes((prev) => {
      const next = [newNote, ...prev];
      saveNotes(next);
      return next;
    });
  };

  const handleUpdateNote = (
    id: string,
    title: string,
    content: string,
    category: NoteCategory,
    dateKey: string | null
  ) => {
    setNotes((prev) => {
      const next = prev.map((note) =>
        note.id === id
          ? {
              ...note,
              title,
              content,
              category,
              dateKey,
              updatedAt: new Date().toISOString(),
            }
          : note
      );
      saveNotes(next);
      return next;
    });
  };

  const handleTogglePin = (id: string) => {
    setNotes((prev) => {
      const next = prev.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned } : note
      );
      saveNotes(next);
      return next;
    });
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((note) => note.id !== id);
      saveNotes(next);
      return next;
    });
  };

  const noteCountByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const note of notes) {
      if (note.dateKey) {
        counts[note.dateKey] = (counts[note.dateKey] ?? 0) + 1;
      }
    }
    return counts;
  }, [notes]);

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 md:sticky md:top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Öğretmen Masası
          </a>

          <nav
            aria-label="Ana gezinme"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xs ${
                    isActive
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Oturumu Kapat</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile View Switcher */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 overflow-x-auto">
        <div className="flex items-center gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace */}
      <main id="top" className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Hoş geldiniz, Bayram Öğretmen
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Öğrenci takip çizelgesi, görsel arşivi, takvim ve ders notları tek çalışma alanında.
            </p>
          </div>
        </div>

        {/* Haftalık Ders İçerikleri (12. Hafta) */}
        <section
          aria-label="Bu haftanın ders içerikleri"
          className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <a
                href="https://btydersnotlari.com/2026/12/06/1-donem-12-hafta-5-sinif-kelime-islemci-dosyasi-gelistirme/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
              >
                <span>5. Sınıflarda Bu Hafta</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <p className="mt-1 text-xs text-slate-500 truncate">
                12. Hafta · Kelime İşlemci Dosyası Geliştirme
              </p>
            </div>
            <a
              href="https://btydersnotlari.com/5-sinif-tymm-icerikleri/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Tüm İçerikler
            </a>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <a
                href="https://btydersnotlari.com/2026/12/06/1-donem-12-hafta-6-sinif-yapay-zekada-verinin-rolu/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
              >
                <span>6. Sınıflarda Bu Hafta</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <p className="mt-1 text-xs text-slate-500 truncate">
                12. Hafta · Yapay Zekâda Verinin Rolü
              </p>
            </div>
            <a
              href="https://btydersnotlari.com/6-sinif-icerikler/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Tüm İçerikler
            </a>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Side: Vertical Menu + Contextual Left Panel */}
          <div className="lg:col-span-4 space-y-4">
            <nav
              aria-label="Sol dikey menü"
              className="hidden md:flex flex-col gap-1 bg-white border border-slate-200 rounded-xl p-2"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const isExamsItem = item.id === 'exams';

                return (
                  <div key={item.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        if (isExamsItem) {
                          setIsExamsMenuOpen((prev) =>
                            activeTab === 'exams' ? !prev : true
                          );
                        }
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors text-left whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-blue-50 text-blue-800 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {isExamsItem && (
                        <ChevronDown
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
                            isExamsMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </button>

                    {isExamsItem && isExamsMenuOpen && (
                      <div
                        aria-label="5. Sınıf sınav bağlantıları"
                        className="pl-7 pr-1 pb-1 space-y-1"
                      >
                        {FIFTH_GRADE_EXAMS.map((exam) => (
                          <a
                            key={exam.id}
                            href={exam.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:text-blue-800 bg-slate-50 hover:bg-blue-50/70 border border-slate-200/80 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          >
                            <span className="truncate">{exam.label}</span>
                            <ExternalLink
                              aria-hidden="true"
                              className="w-3.5 h-3.5 shrink-0 text-slate-400"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {activeTab === 'overview' && (
              <div className="space-y-3">
                <div
                  role="tablist"
                  aria-label="Sol panel sekmeleri"
                  className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-xl"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'students'}
                    onClick={() => setLeftTab('students')}
                    className={`py-2 px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      leftTab === 'students'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Öğrenci Takip
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'games'}
                    onClick={() => setLeftTab('games')}
                    className={`py-2 px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      leftTab === 'games'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Oyunlarım
                  </button>
                </div>

                {leftTab === 'students' ? (
                  <StudentTrackingPanel
                    students={students}
                    externalUrl={linksConfig.studentTrackingUrl}
                    onUpdateExternalUrl={handleUpdateStudentTrackingUrl}
                    onUpdateCell={handleUpdateStudentCell}
                    onAddStudent={handleAddStudent}
                    onDeleteStudent={handleDeleteStudent}
                    isGoogleConnected={isGoogleConnected}
                    isGoogleSigningIn={isGoogleSigningIn}
                    googleUserEmail={googleUserEmail}
                    onGoogleSignIn={() => void handleGoogleSignIn()}
                    onGoogleSignOut={() => void handleGoogleSignOut()}
                    sheetsStatus={sheetsStatus}
                    onDismissSheetsStatus={() => setSheetsStatus(null)}
                  />
                ) : (
                  <GamesPanel
                    games={games}
                    onAddGame={handleAddGame}
                    onUpdateGameUrl={handleUpdateGameUrl}
                    onDeleteGame={handleDeleteGame}
                  />
                )}
              </div>
            )}

            {activeTab === 'notes' && (
              <ClockCalendarPanel
                selectedDateKey={selectedDateKey}
                onSelectDateKey={setSelectedDateKey}
                noteCountByDate={noteCountByDate}
              />
            )}

            {/* Bottom-Left Link Card: Sivrihisar Eğitim */}
            <section
              aria-label="Sivrihisar Eğitim"
              className="bg-white border border-slate-200 rounded-xl p-4"
            >
              <a
                href="https://share.gemini.google/fBpVUXTAmptf"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                    <GraduationCap aria-hidden="true" className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                      Sivrihisar Eğitim
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      Eğitim bağlantısını aç
                    </p>
                  </div>
                </div>
                <ExternalLink
                  aria-hidden="true"
                  className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 transition-colors"
                />
              </a>
            </section>
          </div>

          {/* Right Side Content */}
          <div className="lg:col-span-8 space-y-6">
            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  <ClockCalendarPanel
                    selectedDateKey={selectedDateKey}
                    onSelectDateKey={setSelectedDateKey}
                    noteCountByDate={noteCountByDate}
                  />
                  <ArchivePanel
                    archiveUrl={linksConfig.archiveUrl}
                    onUpdateArchiveUrl={handleUpdateArchiveUrl}
                    entries={archiveEntries}
                    onAddEntry={handleAddArchiveEntry}
                    onDeleteEntry={handleDeleteArchiveEntry}
                  />
                </div>

                <NotesPanel
                  notes={notes}
                  selectedDateKey={selectedDateKey}
                  onClearDateFilter={() => setSelectedDateKey(null)}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onTogglePin={handleTogglePin}
                  onDeleteNote={handleDeleteNote}
                />
              </>
            )}

            {activeTab === 'students' && (
              <StudentTrackingPanel
                students={students}
                externalUrl={linksConfig.studentTrackingUrl}
                onUpdateExternalUrl={handleUpdateStudentTrackingUrl}
                onUpdateCell={handleUpdateStudentCell}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
                isGoogleConnected={isGoogleConnected}
                isGoogleSigningIn={isGoogleSigningIn}
                googleUserEmail={googleUserEmail}
                onGoogleSignIn={() => void handleGoogleSignIn()}
                onGoogleSignOut={() => void handleGoogleSignOut()}
                sheetsStatus={sheetsStatus}
                onDismissSheetsStatus={() => setSheetsStatus(null)}
              />
            )}

            {activeTab === 'games' && (
              <GamesPanel
                games={games}
                onAddGame={handleAddGame}
                onUpdateGameUrl={handleUpdateGameUrl}
                onDeleteGame={handleDeleteGame}
              />
            )}

            {activeTab === 'exams' && (
              <section
                aria-label="5. Sınıf Sınavlar"
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="p-5 border-b border-slate-200">
                  <h2 className="text-lg font-semibold text-slate-900">
                    5. Sınıf Sınavlar
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Matematik dersi 1. dönem yazılı sınav PDF belgelerine hızlı erişim.
                  </p>
                </div>
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {FIFTH_GRADE_EXAMS.map((exam) => (
                    <a
                      key={exam.id}
                      href={exam.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-4 bg-slate-50 hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 rounded-xl flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-800 truncate">
                            {exam.label}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500 truncate">
                            {exam.description}
                          </p>
                        </div>
                      </div>
                      <ExternalLink
                        aria-hidden="true"
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {activeTab === 'archive' && (
              <ArchivePanel
                archiveUrl={linksConfig.archiveUrl}
                onUpdateArchiveUrl={handleUpdateArchiveUrl}
                entries={archiveEntries}
                onAddEntry={handleAddArchiveEntry}
                onDeleteEntry={handleDeleteArchiveEntry}
              />
            )}

            {activeTab === 'notes' && (
              <NotesPanel
                notes={notes}
                selectedDateKey={selectedDateKey}
                onClearDateFilter={() => setSelectedDateKey(null)}
                onAddNote={handleAddNote}
                onUpdateNote={handleUpdateNote}
                onTogglePin={handleTogglePin}
                onDeleteNote={handleDeleteNote}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Öğretmen Masası</span>
          <span>Veriler tarayıcınızda güvenle saklanır.</span>
        </div>
      </footer>

      <SheetsConfirmModal
        pending={pendingSheetsSync}
        isGoogleConnected={isGoogleConnected}
        isSigningIn={isGoogleSigningIn}
        isResolving={isResolvingSheet}
        isWriting={isWritingSheet}
        target={sheetsTarget}
        error={sheetsModalError}
        authDomainHelp={authDomainHelp}
        needsReauth={sheetsNeedsReauth}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onRetryResolve={() => {
          const token = getAccessToken();
          if (pendingSheetsSync && token) {
            void resolvePendingSheetTarget(
              pendingSheetsSync,
              linksConfig.studentTrackingUrl,
              token
            );
          }
        }}
        onConfirmWrite={() => void handleConfirmSheetsWrite()}
        onCancel={handleCancelSheetsModal}
      />

      <ChatbotWidget />
    </div>
  );
}
