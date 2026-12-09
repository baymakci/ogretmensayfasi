import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Link2,
  Plus,
  Search,
  Trash2,
  Download,
  Check,
  X,
  Pencil,
  FileSpreadsheet,
} from 'lucide-react';
import { StudentRow } from '../types';
import { exportStudentsToCsv, sanitizeExternalUrl } from '../utils/storage';
import { parseGoogleSpreadsheetUrl } from '../utils/googleSheets';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  AuthDomainHelpInfo,
  UnauthorizedDomainNotice,
} from './UnauthorizedDomainNotice';

export interface SheetsSyncStatus {
  type: 'success' | 'error' | 'info';
  message: string;
  domainHelp?: AuthDomainHelpInfo | null;
}

interface StudentTrackingPanelProps {
  students: StudentRow[];
  externalUrl: string;
  onUpdateExternalUrl: (url: string) => void;
  onUpdateCell: (studentId: string, colIndex: number, value: string) => void;
  onAddStudent: (name: string) => void;
  onDeleteStudent: (studentId: string) => void;
  isGoogleConnected: boolean;
  isGoogleSigningIn: boolean;
  googleUserEmail: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  sheetsStatus: SheetsSyncStatus | null;
  onDismissSheetsStatus: () => void;
}

export const StudentTrackingPanel: React.FC<StudentTrackingPanelProps> = ({
  students,
  externalUrl,
  onUpdateExternalUrl,
  onUpdateCell,
  onAddStudent,
  onDeleteStudent,
  isGoogleConnected,
  isGoogleSigningIn,
  googleUserEmail,
  onGoogleSignIn,
  onGoogleSignOut,
  sheetsStatus,
  onDismissSheetsStatus,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const [urlInput, setUrlInput] = useState(externalUrl);
  const [urlError, setUrlError] = useState<string | null>(null);

  const parsedSheetLink = parseGoogleSpreadsheetUrl(externalUrl);

  const sanitizedUrl = sanitizeExternalUrl(externalUrl);

  const filteredStudents = students.filter((s) =>
    s.name.toLocaleLowerCase('tr-TR').includes(searchTerm.trim().toLocaleLowerCase('tr-TR'))
  );

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      onUpdateExternalUrl('');
      setUrlError(null);
      setIsEditingUrl(false);
      return;
    }
    const valid = sanitizeExternalUrl(urlInput);
    if (!valid) {
      setUrlError('Geçerli bir web bağlantısı girin (ör. https://docs.google.com/...).');
      return;
    }
    onUpdateExternalUrl(valid);
    setUrlInput(valid);
    setUrlError(null);
    setIsEditingUrl(false);
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newStudentName.trim();
    if (!cleaned) return;
    onAddStudent(cleaned);
    setNewStudentName('');
    setIsAddingStudent(false);
  };

  const handleDownloadCsv = () => {
    const csvContent = exportStudentsToCsv(students);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'ogrenci-takip.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const cycleQuickValue = (current: string): string => {
    if (current === '') return '✓';
    if (current === '✓') return '+';
    if (current === '+') return '-';
    if (current === '-') return '';
    return current;
  };

  return (
    <section
      aria-label="Öğrenci Takip"
      className="bg-white border border-slate-200 rounded-xl flex flex-col h-full"
    >
      {/* Header & Link Launcher */}
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Öğrenci Takip
            </h2>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {students.length} öğrenci · 5 takip sütunu
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            title="Çizelgeyi CSV olarak indir"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV İndir</span>
          </button>
        </div>

        {/* Primary Button to Open User's Student Tracking Link */}
        <div className="mt-4 flex items-center gap-2">
          {sanitizedUrl ? (
            <a
              href={sanitizedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
            >
              <span>Takip Bağlantısını Aç</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setUrlInput(externalUrl);
                setIsEditingUrl(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
            >
              <span>Takip Bağlantısını Aç</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setUrlInput(externalUrl);
              setUrlError(null);
              setIsEditingUrl((prev) => !prev);
            }}
            aria-label="Öğrenci takip bağlantısını düzenle"
            title="Bağlantıyı düzenle"
            className="h-10 w-10 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>

        {sanitizedUrl && !isEditingUrl && (
          <p className="mt-2 text-xs text-slate-500 truncate" title={sanitizedUrl}>
            Bağlı: {sanitizedUrl}
          </p>
        )}

        {isEditingUrl && (
          <form onSubmit={handleSaveUrl} className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
            <label htmlFor="student-link-input" className="block text-xs font-medium text-slate-700">
              Öğrenci Takip Dosyası veya Sayfa Linki
            </label>
            <p className="text-xs text-slate-500 leading-relaxed">
              Yüklenen dosya yalnızca tablo verisi içerdiği için harici Google Sheets / Drive bağlantınızı buraya kaydedebilirsiniz.
            </p>
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="student-link-input"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://docs.google.com/spreadsheets/..."
                className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            {urlError && <p className="text-xs text-red-600">{urlError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditingUrl(false);
                  setUrlError(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Bağlantıyı Kaydet</span>
              </button>
            </div>
          </form>
        )}

        {/* Google Sheets Sync Controls */}
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileSpreadsheet className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="text-xs font-medium text-slate-700 truncate">
                {isGoogleConnected
                  ? googleUserEmail
                    ? `Google bağlı: ${googleUserEmail}`
                    : 'Google E-Tablo bağlı'
                  : 'Google E-Tablo Senkronizasyonu'}
              </span>
            </div>

            {isGoogleConnected ? (
              <button
                type="button"
                onClick={onGoogleSignOut}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Bağlantıyı Kes
              </button>
            ) : (
              <GoogleSignInButton
                onClick={onGoogleSignIn}
                disabled={isGoogleSigningIn}
                label={isGoogleSigningIn ? 'Bağlanılıyor...' : 'Google ile Giriş Yap'}
              />
            )}
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            {!sanitizedUrl
              ? 'Hücreye "-" yazıldığında otomatik işlemek için yukarıdan Google E-Tablo linkinizi ekleyin.'
              : !parsedSheetLink
              ? 'Kayıtlı bağlantı bir Google E-Tablo adresi değil; "-" girişleri yalnızca burada saklanır.'
              : isGoogleConnected
              ? 'Hücreye "-" yazıldığında onayınızla bağlı Google E-Tablo hücresine işlenir.'
              : 'Hücreye "-" yazıldığında bağlı Google E-Tabloya işlemek için Google ile giriş yapın.'}
          </p>

          {sheetsStatus && (
            <div
              role="status"
              className={`p-2.5 rounded-lg border flex items-start justify-between gap-2 text-xs ${
                sheetsStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : sheetsStatus.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                {sheetsStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="leading-relaxed block">{sheetsStatus.message}</span>
                  {sheetsStatus.domainHelp && (
                    <UnauthorizedDomainNotice info={sheetsStatus.domainHelp} />
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissSheetsStatus}
                aria-label="Bildirimi kapat"
                className="p-0.5 opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Search & Add Student Controls */}
      <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2 bg-slate-50/70">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Öğrenci ara..."
            aria-label="Öğrenci ara"
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <button
          type="button"
          onClick={() => setIsAddingStudent((prev) => !prev)}
          className="h-9 inline-flex items-center gap-1 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ekle</span>
        </button>
      </div>

      {isAddingStudent && (
        <form
          onSubmit={handleAddStudentSubmit}
          className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2"
        >
          <input
            type="text"
            value={newStudentName}
            onChange={(e) => setNewStudentName(e.target.value)}
            placeholder="Ad Soyad"
            aria-label="Yeni öğrenci ad soyad"
            className="flex-1 h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            autoFocus
          />
          <button
            type="submit"
            className="h-9 px-3 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
          >
            Kaydet
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAddingStudent(false);
              setNewStudentName('');
            }}
            aria-label="İptal"
            className="h-9 w-9 inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* High-Density Student Grid */}
      <div className="flex-1 overflow-x-auto">
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">Öğrenci bulunamadı</p>
            <p className="mt-1 text-xs text-slate-500">
              Arama terimini temizleyin veya yeni bir öğrenci ekleyin.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-2 font-medium">Ad Soyad</th>
                {['1', '2', '3', '4', '5'].map((col) => (
                  <th
                    key={col}
                    className="py-2.5 px-1 text-center font-mono tabular-nums w-10 font-medium"
                  >
                    {col}
                  </th>
                ))}
                <th className="py-2.5 pr-4 pl-1 w-8" aria-label="İşlem" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <tr
                  key={student.id}
                  className="hover:bg-slate-50 transition-colors group"
                >
                  <td className="py-2 pl-5 pr-2 text-sm font-medium text-slate-800 truncate max-w-[120px]">
                    {student.name}
                  </td>
                  {student.columns.map((cellValue, colIndex) => {
                    const isPositive = cellValue === '✓' || cellValue === '+';
                    const isNegative = cellValue === '-';
                    return (
                      <td key={colIndex} className="py-1.5 px-0.5 text-center">
                        <input
                          type="text"
                          value={cellValue}
                          maxLength={4}
                          aria-label={`${student.name} ${colIndex + 1}. sütun`}
                          placeholder="·"
                          onDoubleClick={() =>
                            onUpdateCell(student.id, colIndex, cycleQuickValue(cellValue))
                          }
                          onChange={(e) =>
                            onUpdateCell(student.id, colIndex, e.target.value)
                          }
                          className={`w-9 h-8 text-center text-xs font-mono tabular-nums rounded border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                            isPositive
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold'
                              : isNegative
                              ? 'bg-red-50 border-red-200 text-red-700 font-semibold'
                              : cellValue
                              ? 'bg-blue-50/60 border-blue-200 text-blue-800 font-medium'
                              : 'bg-transparent border-transparent hover:border-slate-200 text-slate-700 placeholder:text-slate-300'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="py-2 pr-3 pl-1 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteStudent(student.id)}
                      aria-label={`${student.name} kaydını sil`}
                      className="p-1 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Subtle instructional footer inside panel */}
      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500">
        Hücreye not/puan yazabilir veya çift tıklayarak ✓ / + / - işaretleyebilirsiniz. &quot;-&quot; yazıldığında onayınızla bağlı Google E-Tabloya da işlenir.
      </div>
    </section>
  );
};
