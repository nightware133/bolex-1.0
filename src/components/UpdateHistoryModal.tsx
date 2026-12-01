import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  Bug,
  Calendar,
  CheckCircle2,
  Download,
  History,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import {
  addAppUpdateEntry,
  AppUpdateEntry,
  buildUpdateChartData,
  deleteCustomUpdateEntry,
  exportUpdateHistoryMarkdown,
  getAllUpdateHistory,
  suggestNextVersion,
  syncUpdatesFromFirestore,
  UPDATE_CATEGORY_LABELS,
  UpdateCategory,
  UPDATES_CHANGED_EVENT,
} from '../lib/updateHistory';
import { useAuth } from '../context/AuthContext';

interface UpdateHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ChartMode = 'cumulative' | 'breakdown';
type SortDirection = 'newest' | 'oldest';

export function UpdateHistoryModal({ isOpen, onClose }: UpdateHistoryModalProps) {
  const { user, isLocalUser } = useAuth();
  const [entries, setEntries] = useState<AppUpdateEntry[]>(() => getAllUpdateHistory());
  const [chartMode, setChartMode] = useState<ChartMode>('cumulative');
  const [sortDirection, setSortDirection] = useState<SortDirection>('newest');
  const [selectedCategory, setSelectedCategory] = useState<'all' | UpdateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Update Form State
  const [versionInput, setVersionInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [summaryInput, setSummaryInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<UpdateCategory>('feature');
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [featuresCountInput, setFeaturesCountInput] = useState<number>(1);
  const [improvementsCountInput, setImprovementsCountInput] = useState<number>(1);
  const [bugsCountInput, setBugsCountInput] = useState<number>(0);
  const [highlightsInput, setHighlightsInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const refresh = () => setEntries(getAllUpdateHistory());
    window.addEventListener(UPDATES_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(UPDATES_CHANGED_EVENT, refresh);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const all = getAllUpdateHistory();
    setEntries(all);
    setVersionInput(suggestNextVersion(all));
    setDateInput(new Date().toISOString().slice(0, 10));

    if (user && !isLocalUser) {
      syncUpdatesFromFirestore()
        .then((synced) => setEntries(synced))
        .catch(() => {
          // Non-blocking fallback to local updates
        });
    }
  }, [isOpen, user, isLocalUser]);

  // Chronological data for charts (oldest -> newest so timeline progresses left to right)
  const chartData = useMemo(() => buildUpdateChartData(entries), [entries]);

  const totals = useMemo(() => {
    const latestPoint = chartData[chartData.length - 1];
    return {
      releases: entries.length,
      features: latestPoint?.cumulativeFeatures ?? 0,
      improvements: latestPoint?.cumulativeImprovements ?? 0,
      bugsFixed: latestPoint?.cumulativeBugsFixed ?? 0,
      firstDate: entries[0]?.date || '2026-08-18',
      latestVersion: entries[entries.length - 1]?.version || 'v4.3.0',
      latestDate: entries[entries.length - 1]?.date || new Date().toISOString().slice(0, 10),
    };
  }, [entries, chartData]);

  const filteredTimeline = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = entries.filter((entry) => {
      const catMatch = selectedCategory === 'all' || entry.category === selectedCategory;
      const queryMatch =
        !q ||
        entry.version.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.highlights.some((h) => h.toLowerCase().includes(q));
      return catMatch && queryMatch;
    });
    return sortDirection === 'newest' ? [...list].reverse() : list;
  }, [entries, selectedCategory, searchQuery, sortDirection]);

  if (!isOpen) return null;

  const handleOpenAddForm = () => {
    setVersionInput(suggestNextVersion(entries));
    setDateInput(new Date().toISOString().slice(0, 10));
    setFormError(null);
    setFormSuccess(null);
    setShowAddForm((prev) => !prev);
  };

  const handleSubmitUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!titleInput.trim()) {
      setFormError('Please enter a title for this update.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedHighlights = highlightsInput
        .split('\n')
        .map((line) => line.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean);

      const added = await addAppUpdateEntry({
        version: versionInput,
        title: titleInput,
        summary: summaryInput || titleInput,
        category: categoryInput,
        date: dateInput,
        featuresAdded: featuresCountInput,
        improvementsAdded: improvementsCountInput,
        bugsFixed: bugsCountInput,
        highlights: parsedHighlights,
      });

      const updatedList = getAllUpdateHistory();
      setEntries(updatedList);
      setVersionInput(suggestNextVersion(updatedList));
      setTitleInput('');
      setSummaryInput('');
      setHighlightsInput('');
      setFeaturesCountInput(1);
      setImprovementsCountInput(1);
      setBugsCountInput(0);
      setShowAddForm(false);
      setFormSuccess(`${added.version} added to Update History and plotted onto the chart.`);
      setTimeout(() => setFormSuccess(null), 4000);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to log update.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCustom = async (id: string) => {
    await deleteCustomUpdateEntry(id);
    const updatedList = getAllUpdateHistory();
    setEntries(updatedList);
    setVersionInput(suggestNextVersion(updatedList));
  };

  const handleExportMarkdown = () => {
    const md = exportUpdateHistoryMarkdown(entries);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bolex-update-history-${totals.latestVersion}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const CustomChartTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const pt = payload[0].payload;
    return (
      <div className="bg-neutral-950/95 border border-neutral-800 p-3 rounded-xl shadow-2xl text-xs space-y-1.5 max-w-[260px]">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-800 pb-1.5">
          <span className="font-mono font-bold text-amber-400">{pt.version}</span>
          <span className="text-[11px] text-neutral-400">{pt.date}</span>
        </div>
        <div className="font-semibold text-white leading-snug">{pt.title}</div>
        <div className="text-[11px] text-neutral-400">
          {UPDATE_CATEGORY_LABELS[pt.category as UpdateCategory]}
        </div>
        {chartMode === 'cumulative' ? (
          <div className="pt-1 space-y-0.5 font-mono text-[11px]">
            <div className="flex justify-between text-amber-300">
              <span>Cumulative Total:</span>
              <span>{pt.cumulativeScore}</span>
            </div>
            <div className="flex justify-between text-emerald-300">
              <span>Total Features:</span>
              <span>{pt.cumulativeFeatures}</span>
            </div>
            <div className="flex justify-between text-sky-300">
              <span>Total Improvements:</span>
              <span>{pt.cumulativeImprovements}</span>
            </div>
            <div className="flex justify-between text-rose-300">
              <span>Total Bugs Fixed:</span>
              <span>{pt.cumulativeBugsFixed}</span>
            </div>
          </div>
        ) : (
          <div className="pt-1 space-y-0.5 font-mono text-[11px]">
            <div className="flex justify-between text-emerald-300">
              <span>Features Added:</span>
              <span>+{pt.featuresAdded}</span>
            </div>
            <div className="flex justify-between text-sky-300">
              <span>Improvements:</span>
              <span>+{pt.improvementsAdded}</span>
            </div>
            <div className="flex justify-between text-rose-300">
              <span>Bugs Fixed:</span>
              <span>{pt.bugsFixed}</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/85 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-neutral-900 border border-neutral-800 shadow-2xl flex flex-col overflow-hidden text-neutral-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Update History &amp; Release Chart
              </h2>
              <div className="flex items-center gap-2 text-xs text-neutral-400 truncate">
                <span>Started {totals.firstDate}</span>
                <span aria-hidden="true">·</span>
                <span>Current {totals.latestVersion} ({totals.latestDate})</span>
                <span aria-hidden="true">·</span>
                <span>{totals.releases} releases tracked</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="open-add-update-btn"
              type="button"
              onClick={handleOpenAddForm}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Update</span>
            </button>

            <button
              id="export-changelog-btn"
              type="button"
              onClick={handleExportMarkdown}
              className="hidden sm:flex px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-750 border border-neutral-700 text-neutral-200 text-xs font-medium items-center gap-1.5 transition-colors cursor-pointer"
              title="Download full update history as Markdown"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .md</span>
            </button>

            <button
              id="close-update-history-btn"
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              aria-label="Close update history"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}

          {/* Add New Update Form (Auto-adds to History & Chart) */}
          {showAddForm && (
            <form
              onSubmit={handleSubmitUpdate}
              className="p-4 rounded-xl bg-neutral-950 border border-amber-500/30 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>Add New Update to History &amp; Chart</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {formError && (
                <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                    Version
                  </label>
                  <input
                    type="text"
                    value={versionInput}
                    onChange={(e) => setVersionInput(e.target.value)}
                    placeholder="v4.3.1"
                    className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-white focus:outline-hidden focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                    Category
                  </label>
                  <select
                    value={categoryInput}
                    onChange={(e) => setCategoryInput(e.target.value as UpdateCategory)}
                    className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-hidden focus:border-amber-500/50"
                  >
                    {Object.entries(UPDATE_CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-white focus:outline-hidden focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                  Update Title
                </label>
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g., Added keyboard navigation & voice speed presets"
                  className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-hidden focus:border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                  Summary
                </label>
                <input
                  type="text"
                  value={summaryInput}
                  onChange={(e) => setSummaryInput(e.target.value)}
                  placeholder="Brief overview of what shipped in this release"
                  className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-hidden focus:border-amber-500/50"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-emerald-300 mb-1">
                    Features Added
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={featuresCountInput}
                    onChange={(e) => setFeaturesCountInput(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-white focus:outline-hidden focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-sky-300 mb-1">
                    Improvements
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={improvementsCountInput}
                    onChange={(e) => setImprovementsCountInput(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-white focus:outline-hidden focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-rose-300 mb-1">
                    Bugs Fixed
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={bugsCountInput}
                    onChange={(e) => setBugsCountInput(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-white focus:outline-hidden focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                  Detailed Notes (one item per line)
                </label>
                <textarea
                  rows={3}
                  value={highlightsInput}
                  onChange={(e) => setHighlightsInput(e.target.value)}
                  placeholder="Added new chart filter&#10;Improved response rendering performance"
                  className="w-full px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-hidden focus:border-amber-500/50 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-bold text-xs cursor-pointer transition-colors"
                >
                  {isSubmitting ? 'Saving...' : 'Save & Plot on Chart'}
                </button>
              </div>
            </form>
          )}

          {/* Totals Strip (Clean typography, zero pill clutter) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Releases</div>
              <div className="text-xl font-bold text-white font-mono mt-0.5">{totals.releases}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5">{totals.firstDate} to today</div>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Features Shipped</span>
              </div>
              <div className="text-xl font-bold text-emerald-400 font-mono mt-0.5">{totals.features}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5">Capabilities built</div>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-sky-400" />
                <span>Improvements</span>
              </div>
              <div className="text-xl font-bold text-sky-400 font-mono mt-0.5">{totals.improvements}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5">UX &amp; speed upgrades</div>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400 flex items-center gap-1.5">
                <Bug className="w-3.5 h-3.5 text-rose-400" />
                <span>Bugs Resolved</span>
              </div>
              <div className="text-xl font-bold text-rose-400 font-mono mt-0.5">{totals.bugsFixed}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5">Stability fixes</div>
            </div>
          </div>

          {/* Interactive Release Chart */}
          <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span>Evolution Chart ({totals.firstDate} → {totals.latestVersion})</span>
                </div>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Every new update automatically appends a data point across the timeline.
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-900 border border-neutral-800 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setChartMode('cumulative')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    chartMode === 'cumulative'
                      ? 'bg-amber-500 text-neutral-950 font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Cumulative Growth
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('breakdown')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    chartMode === 'breakdown'
                      ? 'bg-amber-500 text-neutral-950 font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Per-Update Breakdown
                </button>
              </div>
            </div>

            <div className="w-full h-64 pt-1">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'cumulative' ? (
                  <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradFeatures" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="gradImprovements" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="gradBugs" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="shortLabel" stroke="#737373" fontSize={11} />
                    <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Area
                      type="monotone"
                      dataKey="cumulativeFeatures"
                      name="Cumulative Features"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#gradFeatures)"
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativeImprovements"
                      name="Cumulative Improvements"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      fill="url(#gradImprovements)"
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativeBugsFixed"
                      name="Cumulative Bugs Fixed"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fill="url(#gradBugs)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="shortLabel" stroke="#737373" fontSize={11} />
                    <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="featuresAdded" name="Features" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="improvementsAdded" name="Improvements" stackId="a" fill="#38bdf8" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="bugsFixed" name="Bugs Fixed" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Search, Category Filter & Sort Bar */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search updates, versions, or bug fixes..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-xs text-white focus:outline-hidden focus:border-amber-500/50"
                />
              </div>

              <button
                type="button"
                onClick={() => setSortDirection((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                className="px-3 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-neutral-200 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                <span>{sortDirection === 'newest' ? 'Current → First Started' : 'First Started → Current'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-amber-500 text-neutral-950 font-semibold'
                    : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                }`}
              >
                All ({entries.length})
              </button>
              {(Object.keys(UPDATE_CATEGORY_LABELS) as UpdateCategory[]).map((cat) => {
                const count = entries.filter((e) => e.category === cat).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-amber-500 text-neutral-950 font-semibold'
                        : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {UPDATE_CATEGORY_LABELS[cat]} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chronological Timeline List */}
          <div className="space-y-3">
            {filteredTimeline.map((entry, idx) => {
              const isLatest = entry.id === entries[entries.length - 1]?.id;
              const isStart = entry.id === entries[0]?.id;
              return (
                <div
                  key={entry.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    isLatest
                      ? 'bg-neutral-950 border-amber-500/40'
                      : 'bg-neutral-950 border-neutral-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      {/* Unboxed clean metadata row */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                        <span className="font-mono font-bold text-amber-400">{entry.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{entry.date}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{UPDATE_CATEGORY_LABELS[entry.category]}</span>
                        {isLatest && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400 font-semibold">Current Release</span>
                          </>
                        )}
                        {isStart && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-sky-400 font-semibold">First Launch</span>
                          </>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-white leading-snug">
                        {entry.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-neutral-400">
                        +{entry.featuresAdded}F · +{entry.improvementsAdded}I · {entry.bugsFixed}B
                      </span>
                      {!entry.isBaseline && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustom(entry.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-neutral-900 transition-colors cursor-pointer"
                          title="Delete custom logged update"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
                    {entry.summary}
                  </p>

                  {entry.highlights && entry.highlights.length > 0 && (
                    <ul className="mt-2.5 space-y-1 text-xs text-neutral-300 list-disc pl-4">
                      {entry.highlights.map((item, hIdx) => (
                        <li key={`${entry.id}-${idx}-h-${hIdx}`} className="leading-relaxed">
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}

            {filteredTimeline.length === 0 && (
              <div className="p-8 text-center rounded-xl bg-neutral-950 border border-neutral-800 text-xs text-neutral-400">
                No updates match your current filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
