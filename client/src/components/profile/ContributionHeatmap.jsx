import React, { useState, useMemo } from 'react';
import { Flame, Zap, Trophy, Calendar, Info, ChevronLeft, ChevronRight, Grid, LayoutGrid } from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function ContributionHeatmap({
  streaks,
  loading = false,
  error = null,
  userName = 'Student',
}) {
  const [hoveredDay, setHoveredDay] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('all'); // 'all' or month index 0..11
  const [activeYear, setActiveYear] = useState(() => {
    if (streaks?.dailyCounts && streaks.dailyCounts.length > 0) {
      const latest = streaks.dailyCounts[streaks.dailyCounts.length - 1].date;
      return parseInt(latest.split('-')[0], 10) || 2026;
    }
    return new Date().getFullYear();
  });

  // Fast O(1) activity lookup map by YYYY-MM-DD
  const activityMap = useMemo(() => {
    const map = new Map();
    if (streaks?.dailyCounts) {
      streaks.dailyCounts.forEach(d => {
        if (d && d.date) {
          map.set(d.date, d.count || 0);
        }
      });
    }
    return map;
  }, [streaks]);

  /**
   * Mathematically exact month calendar generator:
   * Uses JavaScript Date operations: new Date(year, monthIndex + 1, 0).getDate()
   * Guarantees exact day counts (October: 31, February: 28 or 29, April: 30, etc.)
   * Leading & trailing weekday alignment cells are separate empty placeholders, not activity dates.
   */
  const monthsData = useMemo(() => {
    return MONTH_NAMES.map((name, monthIndex) => {
      // 1. Exact days in month using standard Date operation
      const daysInMonth = new Date(activeYear, monthIndex + 1, 0).getDate();

      // 2. Weekday offset at start of month (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
      const firstDayOfWeek = new Date(activeYear, monthIndex, 1).getDay();

      // 3. Leading empty placeholders for alignment
      const leadingPlaceholders = Array.from({ length: firstDayOfWeek }, (_, idx) => ({
        id: `ph-lead-${activeYear}-${monthIndex}-${idx}`,
        isPlaceholder: true,
      }));

      // 4. Exact calendar date cells (October = exactly 31 cells)
      const dateCells = [];
      let monthTotal = 0;

      for (let day = 1; day <= daysInMonth; day++) {
        const monthStr = String(monthIndex + 1).padStart(2, '0');
        const dayStr = String(day).padStart(2, '0');
        const dateStr = `${activeYear}-${monthStr}-${dayStr}`;
        const count = activityMap.get(dateStr) || 0;
        monthTotal += count;

        dateCells.push({
          date: dateStr,
          dayNumber: day,
          monthName: name,
          monthIndex,
          count,
          isPlaceholder: false,
        });
      }

      // 5. Trailing empty placeholders to complete 7-day row
      const totalCells = leadingPlaceholders.length + dateCells.length;
      const trailingCount = (7 - (totalCells % 7)) % 7;
      const trailingPlaceholders = Array.from({ length: trailingCount }, (_, idx) => ({
        id: `ph-trail-${activeYear}-${monthIndex}-${idx}`,
        isPlaceholder: true,
      }));

      return {
        monthIndex,
        monthName: name,
        shortName: SHORT_MONTH_NAMES[monthIndex],
        daysInMonth,
        monthTotal,
        leadingPlaceholders,
        dateCells, // Exactly daysInMonth items
        trailingPlaceholders,
        allCells: [...leadingPlaceholders, ...dateCells, ...trailingPlaceholders],
      };
    });
  }, [activeYear, activityMap]);

  // Color intensity classes for light and dark modes
  const getCellColor = (count) => {
    if (count === 0 || count === null || count === undefined) {
      return 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/60 dark:border-slate-800/60 text-slate-400 dark:text-slate-500';
    }
    if (count <= 2) {
      return 'bg-primary-200 dark:bg-primary-900 border-primary-300 dark:border-primary-800 text-primary-950 dark:text-primary-100 font-semibold';
    }
    if (count <= 4) {
      return 'bg-primary-400 dark:bg-primary-700 border-primary-500 dark:border-primary-600 text-white font-semibold';
    }
    if (count <= 6) {
      return 'bg-primary-600 dark:bg-primary-500 border-primary-700 dark:border-primary-400 text-white font-semibold';
    }
    return 'bg-primary-700 dark:bg-primary-400 border-primary-800 dark:border-primary-300 text-white font-bold shadow-xs';
  };

  const formatFullDate = (dateStr) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(Date.UTC(year, month, day));
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  };

  if (loading) {
    return (
      <div className="tf-card p-6 space-y-4 animate-pulse">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
        <div className="h-36 bg-slate-100 dark:bg-slate-850 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="tf-card p-6 text-center text-xs text-rose-500">
        Unable to load activity heatmap: {error}
      </div>
    );
  }

  const total = streaks?.totalContributions || 0;
  const currentStreak = streaks?.currentStreak || 0;
  const longestStreak = streaks?.longestStreak || 0;

  // Render individual month card
  const renderMonthCard = (m) => (
    <div
      key={m.monthName}
      data-month={m.monthName}
      className={`p-4 rounded-xl border transition-all ${
        selectedMonth === m.monthIndex
          ? 'bg-primary-50/50 dark:bg-primary-950/20 border-primary-300 dark:border-primary-700 ring-2 ring-primary-500/30'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Month Header */}
      <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-xs text-slate-900 dark:text-white">{m.monthName}</span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">({m.daysInMonth} days)</span>
        </div>
        {m.monthTotal > 0 ? (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
            {m.monthTotal} {m.monthTotal === 1 ? 'act' : 'acts'}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400 dark:text-slate-500">0 acts</span>
        )}
      </div>

      {/* Weekday Column Headers */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {SHORT_WEEKDAYS.map((wd, i) => (
          <span key={`wd-${m.monthIndex}-${i}`} className="text-[9px] font-semibold text-slate-400 dark:text-slate-500">
            {wd}
          </span>
        ))}
      </div>

      {/* 7-Column Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {m.allCells.map((cell) => {
          if (cell.isPlaceholder) {
            return (
              <div
                key={cell.id}
                className="w-full aspect-square rounded-xs bg-transparent pointer-events-none opacity-0 tf-empty-placeholder"
                aria-hidden="true"
              />
            );
          }

          const count = cell.count || 0;
          const isHovered = hoveredDay?.date === cell.date;

          return (
            <button
              type="button"
              key={cell.date}
              data-date={cell.date}
              data-month={m.monthName}
              data-day={cell.dayNumber}
              onMouseEnter={() => setHoveredDay(cell)}
              onMouseLeave={() => setHoveredDay(null)}
              onFocus={() => setHoveredDay(cell)}
              onBlur={() => setHoveredDay(null)}
              aria-label={`${count} contributions on ${formatFullDate(cell.date)}`}
              className={`w-full aspect-square rounded-xs border transition-all duration-100 cursor-pointer flex items-center justify-center text-[8px] tf-date-cell ${getCellColor(
                count
              )} ${isHovered ? 'ring-2 ring-primary-500 ring-offset-1 scale-125 z-10' : ''}`}
            >
              <span className="sr-only">{cell.dayNumber}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="tf-card p-6 sm:p-7 space-y-6">
      {/* Header & Streak Summary Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" />
            Contribution Activity & Streaks ({activeYear})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Verified date-based collaboration history and milestone completions for {userName}
          </p>
        </div>

        {/* Aggregate KPI Stat Badges */}
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2 shadow-xs">
            <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-bold tracking-wider">Current Streak</span>
              <span className="font-bold text-slate-900 dark:text-white">{currentStreak} {currentStreak === 1 ? 'day' : 'days'}</span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2 shadow-xs">
            <Trophy className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-bold tracking-wider">Longest Streak</span>
              <span className="font-bold text-slate-900 dark:text-white">{longestStreak} {longestStreak === 1 ? 'day' : 'days'}</span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800/60 flex items-center gap-2 shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400 shrink-0" />
            <div>
              <span className="text-[10px] text-primary-600 dark:text-primary-400 block uppercase font-bold tracking-wider">Total Year</span>
              <span className="font-bold text-primary-900 dark:text-primary-200">{total} actions</span>
            </div>
          </div>
        </div>
      </div>

      {/* Month Navigation & View Selector Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Month Pills Filter */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setSelectedMonth('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
              selectedMonth === 'all'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All 12 Months
          </button>

          {MONTH_NAMES.map((name, idx) => {
            const isSelected = selectedMonth === idx;
            const hasActivity = monthsData[idx]?.monthTotal > 0;
            return (
              <button
                type="button"
                key={name}
                id={`month-tab-${SHORT_MONTH_NAMES[idx].toLowerCase()}`}
                onClick={() => setSelectedMonth(idx)}
                className={`px-2 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                  isSelected
                    ? 'bg-primary-600 text-white font-semibold shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{SHORT_MONTH_NAMES[idx]}</span>
                {hasActivity && (
                  <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-primary-500'}`} />
                )}
              </button>
            );
          })}
        </div>

        {/* Year Selector Indicator */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-semibold bg-slate-50 dark:bg-slate-800/60 px-3 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700">
          <Calendar className="w-3.5 h-3.5 text-primary-500" />
          <span>Calendar Year: {activeYear}</span>
        </div>
      </div>

      {/* Heatmap Grid Section */}
      {total === 0 ? (
        <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto opacity-50" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">No activity recorded for {activeYear}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Collaborative actions such as creating projects, joining teams, starting tasks, and completing deliverables will automatically construct your verified streak calendar.
          </p>
        </div>
      ) : selectedMonth === 'all' ? (
        /* View 1: All 12 Months Grid (3 columns on lg, 2 on sm, 1 on mobile) */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {monthsData.map((m) => renderMonthCard(m))}
        </div>
      ) : (
        /* View 2: Focused Single Month View (with large cells and explicit day numbers) */
        <div
          data-month={monthsData[selectedMonth]?.monthName}
          className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          {/* Focused Month Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedMonth((selectedMonth + 11) % 12)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                title="Previous Month"
                aria-label="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  {monthsData[selectedMonth]?.monthName} {activeYear}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Exactly {monthsData[selectedMonth]?.daysInMonth} calendar days • {monthsData[selectedMonth]?.monthTotal} total contributions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMonth((selectedMonth + 1) % 12)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                title="Next Month"
                aria-label="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSelectedMonth('all')}
              className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-semibold"
            >
              Back to All Months
            </button>
          </div>

          {/* Weekday Full Headers */}
          <div className="grid grid-cols-7 gap-2 text-center">
            {WEEKDAYS.map((wd) => (
              <span key={`fwd-${wd}`} className="text-xs font-bold text-slate-500 dark:text-slate-400 py-1">
                {wd}
              </span>
            ))}
          </div>

          {/* Large Days Grid */}
          <div className="grid grid-cols-7 gap-2">
            {monthsData[selectedMonth]?.allCells.map((cell) => {
              if (cell.isPlaceholder) {
                return (
                  <div
                    key={cell.id}
                    className="aspect-square rounded-lg bg-transparent pointer-events-none opacity-0 tf-empty-placeholder"
                    aria-hidden="true"
                  />
                );
              }

              const count = cell.count || 0;
              const isHovered = hoveredDay?.date === cell.date;

              return (
                <button
                  type="button"
                  key={cell.date}
                  data-date={cell.date}
                  data-month={monthsData[selectedMonth]?.monthName}
                  data-day={cell.dayNumber}
                  onMouseEnter={() => setHoveredDay(cell)}
                  onMouseLeave={() => setHoveredDay(null)}
                  onFocus={() => setHoveredDay(cell)}
                  onBlur={() => setHoveredDay(null)}
                  aria-label={`${count} contributions on ${formatFullDate(cell.date)}`}
                  className={`aspect-square rounded-lg border p-1 flex flex-col justify-between transition-all cursor-pointer tf-date-cell ${getCellColor(
                    count
                  )} ${isHovered ? 'ring-2 ring-primary-500 ring-offset-2 scale-105 z-10 shadow-md' : 'shadow-2xs'}`}
                >
                  <span className="text-xs font-bold">{cell.dayNumber}</span>
                  {count > 0 && (
                    <span className="text-[10px] font-bold self-end bg-black/20 dark:bg-white/20 px-1 rounded">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer of Heatmap: Interactive Tooltip & Intensity Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {/* Live Hover Inspection Tooltip */}
        <div className="min-h-[22px] flex items-center gap-1.5 font-medium">
          {hoveredDay ? (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-primary-500" />
              <span className="font-bold text-slate-900 dark:text-white">
                {hoveredDay.count} {hoveredDay.count === 1 ? 'contribution' : 'contributions'}
              </span>
              <span>on {formatFullDate(hoveredDay.date)}</span>
            </>
          ) : (
            <span className="text-slate-400 flex items-center gap-1 text-[11px]">
              <Info className="w-3.5 h-3.5" /> Hover over or focus calendar dates to inspect activity details
            </span>
          )}
        </div>

        {/* Intensity Legend */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium self-end sm:self-auto">
          <span>Less</span>
          <div className="w-3 h-3 rounded-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" title="0 contributions" />
          <div className="w-3 h-3 rounded-xs bg-primary-200 dark:bg-primary-900 border border-primary-300 dark:border-primary-800" title="1-2 contributions" />
          <div className="w-3 h-3 rounded-xs bg-primary-400 dark:bg-primary-700 border border-primary-500 dark:border-primary-600" title="3-4 contributions" />
          <div className="w-3 h-3 rounded-xs bg-primary-600 dark:bg-primary-500 border border-primary-700 dark:border-primary-400" title="5-6 contributions" />
          <div className="w-3 h-3 rounded-xs bg-primary-700 dark:bg-primary-400 border border-primary-800 dark:border-primary-300" title="7+ contributions" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
