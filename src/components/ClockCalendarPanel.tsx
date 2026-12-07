import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatTurkishDateFromKey, getTodayDateKey } from '../utils/storage';

interface ClockCalendarPanelProps {
  selectedDateKey: string | null;
  onSelectDateKey: (dateKey: string | null) => void;
  noteCountByDate: Record<string, number>;
}

const WEEKDAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export const ClockCalendarPanel: React.FC<ClockCalendarPanelProps> = ({
  selectedDateKey,
  onSelectDateKey,
  noteCountByDate,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timeString = new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  const fullDateString = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(now);

  const monthTitle = new Intl.DateTimeFormat('tr-TR', {
    month: 'long',
    year: 'numeric',
  }).format(viewMonth);

  const todayKey = getTodayDateKey(now);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

  const calendarCells: Array<{ day: number | null; dateKey: string | null }> = [];
  for (let i = 0; i < startOffset; i++) {
    calendarCells.push({ day: null, dateKey: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarCells.push({ day, dateKey });
  }
  while (calendarCells.length % 7 !== 0) {
    calendarCells.push({ day: null, dateKey: null });
  }

  const goToPrevMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const current = new Date();
    setViewMonth(new Date(current.getFullYear(), current.getMonth(), 1));
    onSelectDateKey(getTodayDateKey(current));
  };

  return (
    <section
      aria-label="Saat ve Takvim"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
    >
      {/* Live Clock Header */}
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Canlı Saat</p>
          <div className="mt-1 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
            {timeString}
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-sm font-medium text-slate-800">{fullDateString}</p>
          {selectedDateKey && (
            <button
              type="button"
              onClick={() => onSelectDateKey(null)}
              className="mt-1 text-xs text-blue-700 hover:text-blue-800 hover:underline"
            >
              Seçili: {formatTurkishDateFromKey(selectedDateKey)} (Temizle)
            </button>
          )}
        </div>
      </div>

      {/* Interactive Turkish Monthly Calendar */}
      <div className="pt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900 capitalize">
            {monthTitle}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goToToday}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
            >
              Bugün
            </button>
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label="Önceki ay"
              className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToNextMonth}
              aria-label="Sonraki ay"
              className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {WEEKDAYS_TR.map((dayName) => (
            <div
              key={dayName}
              className="py-1 text-xs font-medium text-slate-400"
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.dateKey) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;
            const hasNotes = (noteCountByDate[cell.dateKey] ?? 0) > 0;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() =>
                  onSelectDateKey(isSelected ? null : cell.dateKey)
                }
                aria-label={`${formatTurkishDateFromKey(cell.dateKey)}${
                  hasNotes ? `, ${noteCountByDate[cell.dateKey]} not` : ''
                }`}
                aria-pressed={isSelected}
                className={`relative h-9 rounded-lg text-xs font-mono tabular-nums flex flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-700 text-white font-semibold'
                    : isToday
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{cell.day}</span>
                {hasNotes && (
                  <span
                    aria-hidden="true"
                    className={`w-1 h-1 rounded-full mt-0.5 ${
                      isSelected || isToday ? 'bg-white' : 'bg-blue-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
