import React, { useState } from 'react';
import {
  ExternalLink,
  FolderOpen,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { ArchiveEntry } from '../types';
import { sanitizeExternalUrl } from '../utils/storage';

interface ArchivePanelProps {
  archiveUrl: string;
  onUpdateArchiveUrl: (url: string) => void;
  entries: ArchiveEntry[];
  onAddEntry: (title: string, url: string, folder: string) => void;
  onDeleteEntry: (id: string) => void;
}

export const ArchivePanel: React.FC<ArchivePanelProps> = ({
  archiveUrl,
  onUpdateArchiveUrl,
  entries,
  onAddEntry,
  onDeleteEntry,
}) => {
  const [isEditingMainUrl, setIsEditingMainUrl] = useState(false);
  const [mainUrlInput, setMainUrlInput] = useState(archiveUrl);
  const [mainUrlError, setMainUrlError] = useState<string | null>(null);

  const [isAddingEntry, setIsAddingEntry] = useState(false);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryUrl, setEntryUrl] = useState('');
  const [entryFolder, setEntryFolder] = useState('Yapay Zeka Görselleri');
  const [entryError, setEntryError] = useState<string | null>(null);

  const sanitizedMainUrl = sanitizeExternalUrl(archiveUrl);

  const handleSaveMainUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mainUrlInput.trim()) {
      onUpdateArchiveUrl('');
      setMainUrlError(null);
      setIsEditingMainUrl(false);
      return;
    }
    const valid = sanitizeExternalUrl(mainUrlInput);
    if (!valid) {
      setMainUrlError('Geçerli bir dosya veya klasör bağlantısı girin (https://...).');
      return;
    }
    onUpdateArchiveUrl(valid);
    setMainUrlInput(valid);
    setMainUrlError(null);
    setIsEditingMainUrl(false);
  };

  const handleAddEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = entryTitle.trim();
    const validUrl = sanitizeExternalUrl(entryUrl);
    if (!title) {
      setEntryError('Lütfen bir başlık girin.');
      return;
    }
    if (!validUrl) {
      setEntryError('Lütfen geçerli bir bağlantı girin.');
      return;
    }
    onAddEntry(title, validUrl, entryFolder.trim() || 'Genel Arşiv');
    setEntryTitle('');
    setEntryUrl('');
    setEntryFolder('Yapay Zeka Görselleri');
    setEntryError(null);
    setIsAddingEntry(false);
  };

  return (
    <section
      aria-label="Arşivim"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Arşivim</h2>
            <p className="mt-1 text-xs text-slate-500">
              Yapay Zeka Paylaşımlarım · Görsel Arşiv Klasörü
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsAddingEntry((prev) => !prev);
              setEntryError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kayıt Ekle</span>
          </button>
        </div>

        {/* Main Archive Link Launcher */}
        <div className="mt-4 flex items-center gap-2">
          {sanitizedMainUrl ? (
            <a
              href={sanitizedMainUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900"
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span>Arşivim Bağlantısını Aç</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMainUrlInput(archiveUrl);
                setIsEditingMainUrl(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900"
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span>Arşivim Bağlantısını Aç</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMainUrlInput(archiveUrl);
              setMainUrlError(null);
              setIsEditingMainUrl((prev) => !prev);
            }}
            aria-label="Arşivim bağlantısını düzenle"
            title="Arşiv bağlantısını düzenle"
            className="h-10 w-10 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>

        {sanitizedMainUrl && !isEditingMainUrl && (
          <p className="mt-2 text-xs text-slate-500 truncate" title={sanitizedMainUrl}>
            Klasör: {sanitizedMainUrl}
          </p>
        )}

        {isEditingMainUrl && (
          <form onSubmit={handleSaveMainUrl} className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
            <label htmlFor="archive-main-url" className="block text-xs font-medium text-slate-700">
              Resim Arşivi Klasör / Dosya Linki
            </label>
            <p className="text-xs text-slate-500 leading-relaxed">
              Yüklenen dosya boş metin içerdiği için Google Drive, Google Fotoğraflar veya arşiv klasörü bağlantınızı buraya kaydedebilirsiniz.
            </p>
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="archive-main-url"
                type="url"
                value={mainUrlInput}
                onChange={(e) => {
                  setMainUrlInput(e.target.value);
                  if (mainUrlError) setMainUrlError(null);
                }}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            {mainUrlError && <p className="text-xs text-red-600">{mainUrlError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditingMainUrl(false);
                  setMainUrlError(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Kaydet</span>
              </button>
            </div>
          </form>
        )}

        {isAddingEntry && (
          <form onSubmit={handleAddEntrySubmit} className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-800">Yeni Arşiv Bağlantısı</span>
              <button
                type="button"
                onClick={() => setIsAddingEntry(false)}
                aria-label="Formu kapat"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              placeholder="Başlık (ör. Fen Bilgisi Afişleri)"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="url"
              value={entryUrl}
              onChange={(e) => setEntryUrl(e.target.value)}
              placeholder="Bağlantı (https://...)"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              value={entryFolder}
              onChange={(e) => setEntryFolder(e.target.value)}
              placeholder="Klasör / Konu"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {entryError && <p className="text-xs text-red-600">{entryError}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                Arşive Ekle
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Saved Archive Bookmarks */}
      <div className="mt-5 pt-4 border-t border-slate-200">
        {entries.length === 0 ? (
          <p className="text-xs text-slate-500">
            Hızlı erişmek istediğiniz görsel klasörlerini veya sunum bağlantılarını "Kayıt Ekle" ile burada listeleyebilirsiniz.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {entries.map((item) => (
              <li
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-slate-800 hover:text-blue-700 inline-flex items-center gap-1.5 truncate max-w-full"
                  >
                    <span className="truncate">{item.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                  </a>
                  <p className="text-xs text-slate-500 truncate">
                    {item.folder} · {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(item.id)}
                  aria-label={`${item.title} kaydını sil`}
                  className="p-1.5 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity rounded shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
