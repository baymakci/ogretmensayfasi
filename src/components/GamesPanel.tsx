import React, { useState } from 'react';
import {
  ExternalLink,
  Gamepad2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { GameItem } from '../types';
import { sanitizeExternalUrl } from '../utils/storage';

interface GamesPanelProps {
  games: GameItem[];
  onAddGame: (title: string, url: string, gradeOrTopic: string) => void;
  onDeleteGame: (id: string) => void;
}

export const GamesPanel: React.FC<GamesPanelProps> = ({
  games,
  onAddGame,
  onDeleteGame,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [gradeOrTopic, setGradeOrTopic] = useState('5. Sınıf · Etkileşimli Oyun');
  const [error, setError] = useState<string | null>(null);

  const filteredGames = games.filter((game) => {
    const q = searchTerm.trim().toLocaleLowerCase('tr-TR');
    if (!q) return true;
    return (
      game.title.toLocaleLowerCase('tr-TR').includes(q) ||
      game.gradeOrTopic.toLocaleLowerCase('tr-TR').includes(q)
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const validUrl = sanitizeExternalUrl(url);

    if (!cleanTitle) {
      setError('Lütfen oyun adını yazın.');
      return;
    }
    if (!validUrl) {
      setError('Lütfen geçerli bir oyun bağlantısı girin (https://...).');
      return;
    }

    onAddGame(
      cleanTitle,
      validUrl,
      gradeOrTopic.trim() || 'Etkileşimli Ders Oyunu'
    );
    setTitle('');
    setUrl('');
    setGradeOrTopic('5. Sınıf · Etkileşimli Oyun');
    setError(null);
    setIsAdding(false);
  };

  return (
    <section
      aria-label="Oyunlarım"
      className="bg-white border border-slate-200 rounded-xl flex flex-col h-full"
    >
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Oyunlarım</h2>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {games.length} kayıtlı ders oyunu
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsAdding((prev) => !prev);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Oyun Ekle</span>
          </button>
        </div>

        {isAdding && (
          <form
            onSubmit={handleSubmit}
            className="mt-4 pt-4 border-t border-slate-200 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-800">
                Yeni Oyun Bağlantısı
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setError(null);
                }}
                aria-label="Formu kapat"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Oyun adı (ör. Donanım Yazılım)"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://..."
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              value={gradeOrTopic}
              onChange={(e) => setGradeOrTopic(e.target.value)}
              placeholder="Sınıf veya konu (ör. 5. Sınıf · Etkileşimli Oyun)"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
              >
                Oyunu Kaydet
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Search */}
      <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Oyunlarda ara..."
            aria-label="Oyunlarda ara"
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Games List */}
      <div className="flex-1 divide-y divide-slate-200">
        {filteredGames.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">Oyun bulunamadı</p>
            <p className="mt-1 text-xs text-slate-500">
              Aramayı temizleyin veya "Oyun Ekle" ile yeni bir oyun bağlantısı kaydedin.
            </p>
          </div>
        ) : (
          filteredGames.map((game) => (
            <div
              key={game.id}
              className="p-5 hover:bg-slate-50/70 transition-colors group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Gamepad2
                      aria-hidden="true"
                      className="w-4 h-4 text-blue-700 shrink-0"
                    />
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {game.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {game.gradeOrTopic}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteGame(game.id)}
                  aria-label={`${game.title} oyununu sil`}
                  title="Sil"
                  className="p-1.5 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity rounded shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-3.5">
                <a
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
                >
                  <span>Oyunu Aç</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500">
        Tıkladığınız oyun bağlantısı yeni sekmede açılır.
      </div>
    </section>
  );
};
