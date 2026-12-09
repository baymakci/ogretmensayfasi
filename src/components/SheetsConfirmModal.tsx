import React from 'react';
import { AlertCircle, Check, FileSpreadsheet, Loader2, X } from 'lucide-react';
import { SheetCellTarget } from '../utils/googleSheets';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  AuthDomainHelpInfo,
  UnauthorizedDomainNotice,
} from './UnauthorizedDomainNotice';

export interface PendingSheetsMinusSync {
  studentId: string;
  studentName: string;
  colIndex: number;
}

interface SheetsConfirmModalProps {
  pending: PendingSheetsMinusSync | null;
  isGoogleConnected: boolean;
  isSigningIn: boolean;
  isResolving: boolean;
  isWriting: boolean;
  target: SheetCellTarget | null;
  error: string | null;
  authDomainHelp: AuthDomainHelpInfo | null;
  needsReauth: boolean;
  onGoogleSignIn: () => void;
  onRetryResolve: () => void;
  onConfirmWrite: () => void;
  onCancel: () => void;
}

export const SheetsConfirmModal: React.FC<SheetsConfirmModalProps> = ({
  pending,
  isGoogleConnected,
  isSigningIn,
  isResolving,
  isWriting,
  target,
  error,
  authDomainHelp,
  needsReauth,
  onGoogleSignIn,
  onRetryResolve,
  onConfirmWrite,
  onCancel,
}) => {
  if (!pending) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheets-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <h3
              id="sheets-confirm-title"
              className="text-base font-semibold text-slate-900 truncate"
            >
              Google E-Tabloya İşle
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isWriting}
            aria-label="Kapat"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!isGoogleConnected || needsReauth ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">{pending.studentName}</span>{' '}
                öğrencisinin{' '}
                <span className="font-semibold text-slate-900">{pending.colIndex + 1}. sütununa</span>{' '}
                <span className="font-mono font-semibold text-red-700">-</span> işareti yazıldı.
                Bunu bağlı Google E-Tablo dosyasına işlemek için Google hesabınızla oturum açın.
              </p>
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{error}</span>
                  </div>
                  {authDomainHelp && <UnauthorizedDomainNotice info={authDomainHelp} />}
                </div>
              )}
              <div className="pt-1 flex items-center justify-between gap-3">
                <GoogleSignInButton
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  label={isSigningIn ? 'Bağlanılıyor...' : 'Google ile Giriş Yap'}
                />
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  Yalnızca Yerelde Tut
                </button>
              </div>
            </div>
          ) : isResolving ? (
            <div className="py-6 flex flex-col items-center justify-center gap-2 text-center">
              <Loader2 className="w-5 h-5 text-blue-700 animate-spin" />
              <p className="text-sm font-medium text-slate-800">
                Google E-Tablo hücresi kontrol ediliyor...
              </p>
              <p className="text-xs text-slate-500">
                {pending.studentName} · {pending.colIndex + 1}. sütun
              </p>
            </div>
          ) : error ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Kapat
                </button>
                <button
                  type="button"
                  onClick={onRetryResolve}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  Tekrar Dene
                </button>
              </div>
            </div>
          ) : target ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                Aşağıdaki hücre Google E-Tablo dosyasında{' '}
                <span className="font-mono font-semibold text-red-700">-</span> olarak güncellensin mi?
              </p>

              <dl className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">E-Tablo</dt>
                  <dd className="font-medium text-slate-900 truncate text-right">
                    {target.spreadsheetTitle}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Öğrenci</dt>
                  <dd className="font-medium text-slate-900">
                    {target.studentName}
                    {target.isNewStudentRow ? ' (yeni satır)' : ''}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Hedef Hücre</dt>
                  <dd className="font-mono font-semibold text-blue-800 tabular-nums">
                    {target.displayRange} ({target.columnLabel}. sütun)
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-200">
                  <dt className="text-slate-500">Değer Değişimi</dt>
                  <dd className="font-mono tabular-nums">
                    <span className="text-slate-500">
                      {target.currentValue ? target.currentValue : 'Boş'}
                    </span>
                    <span className="mx-1.5 text-slate-400">→</span>
                    <span className="inline-block px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 font-semibold">
                      -
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isWriting}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={onConfirmWrite}
                  disabled={isWriting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {isWriting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>İşleniyor...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Onayla ve İşle</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
