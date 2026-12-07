import React, { useState } from 'react';
import { Pin, Plus, Search, Trash2, Pencil, Check, X } from 'lucide-react';
import { NoteCategory, NoteItem } from '../types';
import { formatTurkishDateFromKey } from '../utils/storage';

interface NotesPanelProps {
  notes: NoteItem[];
  selectedDateKey: string | null;
  onClearDateFilter: () => void;
  onAddNote: (
    title: string,
    content: string,
    category: NoteCategory,
    dateKey: string | null
  ) => void;
  onUpdateNote: (
    id: string,
    title: string,
    content: string,
    category: NoteCategory,
    dateKey: string | null
  ) => void;
  onTogglePin: (id: string) => void;
  onDeleteNote: (id: string) => void;
}

const CATEGORIES: NoteCategory[] = [
  'Ders Notu',
  'Öğrenci Gözlemi',
  'Hatırlatma',
  'Genel',
];

type FilterMode = 'all' | 'pinned' | NoteCategory;

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  selectedDateKey,
  onClearDateFilter,
  onAddNote,
  onUpdateNote,
  onTogglePin,
  onDeleteNote,
}) => {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('Ders Notu');
  const [noteDateKey, setNoteDateKey] = useState<string>('');
  const [useSelectedCalendarDate, setUseSelectedCalendarDate] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<NoteCategory>('Ders Notu');
  const [editDateKey, setEditDateKey] = useState<string>('');

  const effectiveComposerDate =
    noteDateKey || (useSelectedCalendarDate && selectedDateKey ? selectedDateKey : '');

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanTitle && !cleanContent) {
      setFormError('Lütfen not başlığı veya içeriği yazın.');
      return;
    }

    onAddNote(
      cleanTitle || 'Başlıksız Not',
      cleanContent,
      category,
      effectiveComposerDate || null
    );
    setTitle('');
    setContent('');
    setNoteDateKey('');
    setFormError(null);
  };

  const startEditing = (note: NoteItem) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditCategory(note.category);
    setEditDateKey(note.dateKey ?? '');
  };

  const handleSaveEdit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!editTitle.trim() && !editContent.trim()) return;
    onUpdateNote(
      id,
      editTitle.trim() || 'Başlıksız Not',
      editContent.trim(),
      editCategory,
      editDateKey || null
    );
    setEditingId(null);
  };

  const filteredNotes = notes
    .filter((note) => {
      if (selectedDateKey && note.dateKey !== selectedDateKey) {
        return false;
      }
      if (filterMode === 'pinned' && !note.pinned) return false;
      if (
        filterMode !== 'all' &&
        filterMode !== 'pinned' &&
        note.category !== filterMode
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
        const matchesTitle = note.title.toLocaleLowerCase('tr-TR').includes(q);
        const matchesContent = note.content.toLocaleLowerCase('tr-TR').includes(q);
        return matchesTitle || matchesContent;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  return (
    <section
      aria-label="Öğretmen Notları"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Notlar</h2>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {notes.length} kayıtlı not
            {selectedDateKey
              ? ` · Takvim filtresi: ${formatTurkishDateFromKey(selectedDateKey)}`
              : ''}
          </p>
        </div>

        {selectedDateKey && (
          <button
            type="button"
            onClick={onClearDateFilter}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
          >
            Tüm tarihleri göster
          </button>
        )}
      </div>

      {/* Note Composer */}
      <form onSubmit={handleSubmitNote} className="mt-5 pb-6 border-b border-slate-200 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Not başlığı..."
            aria-label="Not başlığı"
            className="sm:col-span-6 h-10 px-3.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as NoteCategory)}
            aria-label="Not kategorisi"
            className="sm:col-span-3 h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={effectiveComposerDate}
            onChange={(e) => {
              setNoteDateKey(e.target.value);
              setUseSelectedCalendarDate(false);
            }}
            aria-label="Not tarihi"
            className="sm:col-span-3 h-10 px-3 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <textarea
          rows={3}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (formError) setFormError(null);
          }}
          placeholder="Ders planı, öğrenci gözlemi veya hatırlatmanızı yazın..."
          aria-label="Not içeriği"
          className="w-full p-3.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
        />

        {formError && <p className="text-xs text-red-600">{formError}</p>}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>Not Ekle</span>
          </button>
        </div>
      </form>

      {/* Filters & Search */}
      <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Not filtreleri"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
        >
          {(
            [
              { id: 'all', label: 'Tümü' },
              { id: 'pinned', label: 'Sabitlenenler' },
              { id: 'Ders Notu', label: 'Ders Notu' },
              { id: 'Öğrenci Gözlemi', label: 'Gözlem' },
              { id: 'Hatırlatma', label: 'Hatırlatma' },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Notlarda ara..."
            aria-label="Notlarda ara"
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Notes List */}
      <div className="mt-5">
        {filteredNotes.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">
              Görüntülenecek not bulunamadı
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Yukarıdaki alandan yeni bir not ekleyebilir veya filtreleri temizleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredNotes.map((note) => {
              const isEditing = editingId === note.id;

              if (isEditing) {
                return (
                  <form
                    key={note.id}
                    onSubmit={(e) => handleSaveEdit(e, note.id)}
                    className="py-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="sm:col-span-6 h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as NoteCategory)}
                        className="sm:col-span-3 h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={editDateKey}
                        onChange={(e) => setEditDateKey(e.target.value)}
                        className="sm:col-span-3 h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full p-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>İptal</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Güncelle</span>
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <article key={note.id} className="py-4 first:pt-2 last:pb-1">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {note.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{note.category}</span>
                        {note.dateKey && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {formatTurkishDateFromKey(note.dateKey)}
                            </span>
                          </>
                        )}
                        {note.pinned && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-700 font-medium">Sabitlendi</span>
                          </>
                        )}
                      </div>
                      {note.content && (
                        <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                          {note.content}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePin(note.id)}
                        aria-label={note.pinned ? 'Sabitlemeyi kaldır' : 'Notu sabitle'}
                        title={note.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}
                        className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          note.pinned
                            ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditing(note)}
                        aria-label={`${note.title} notunu düzenle`}
                        title="Düzenle"
                        className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label={`${note.title} notunu sil`}
                        title="Sil"
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
