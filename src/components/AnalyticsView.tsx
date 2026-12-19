import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppData, DateRangeKey } from '../types';
import {
  formatCompactINR,
  formatMoney,
  formatMonthLabel,
  getCategoryTotals,
  getMonthComparison,
  getRangeTotals,
  getSmartSuggestions,
  getUnusualSpendingAlerts,
  shiftMonthKey,
} from '../lib/calculations';
import { CategoryIcon } from './CategoryIcon';
import { SuggestionCard, SuggestionsDisclaimer } from './SuggestionCard';

interface AnalyticsViewProps {
  data: AppData;
  monthKey: string;
  onUpdateBudget: (categoryId: string, budget: number) => void;
  onAcceptSuggestion: (categoryId: string, suggestedBudget: number) => void;
  onDismissSuggestion: (categoryId: string) => void;
}

const RANGE_OPTIONS: Array<{ key: DateRangeKey; label: string }> = [
  { key: 'this-month', label: 'This month' },
  { key: 'last-3', label: 'Last 3 months' },
  { key: 'last-6', label: 'Last 6 months' },
  { key: 'this-year', label: 'This year' },
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  data,
  monthKey,
  onUpdateBudget,
  onAcceptSuggestion,
  onDismissSuggestion,
}) => {
  const currency = data.settings.currency || '₹';
  const isDark = data.settings.theme === 'dark';

  const [range, setRange] = useState<DateRangeKey>('this-month');
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [reductionMap, setReductionMap] = useState<Record<string, number>>({});

  const lastMonthKey = useMemo(() => shiftMonthKey(monthKey, -1), [monthKey]);
  const comparisonRows = useMemo(() => getMonthComparison(data, monthKey), [data, monthKey]);
  const categoryTotals = useMemo(() => getCategoryTotals(data, monthKey), [data, monthKey]);
  const unusualAlerts = useMemo(() => getUnusualSpendingAlerts(data, monthKey), [data, monthKey]);
  const rangeTotals = useMemo(() => getRangeTotals(data, monthKey, range), [data, monthKey, range]);
  const { suggestions, savingWellNote } = useMemo(
    () => getSmartSuggestions(data, monthKey, reductionMap),
    [data, monthKey, reductionMap]
  );

  const groupedChartData = useMemo(() => {
    return comparisonRows
      .filter((r) => r.kind === 'category' && (r.thisMonth > 0 || r.lastMonth > 0))
      .map((r) => ({
        name: r.label,
        [formatMonthLabel(lastMonthKey, 'short')]: r.lastMonth,
        [formatMonthLabel(monthKey, 'short')]: r.thisMonth,
      }));
  }, [comparisonRows, monthKey, lastMonthKey]);

  const startBudgetEdit = (catId: string, currentBudget: number) => {
    setEditingBudgetId(catId);
    setBudgetDraft(currentBudget > 0 ? String(currentBudget) : '');
  };

  const commitBudgetEdit = (catId: string) => {
    const val = Number(budgetDraft.replace(/,/g, '').trim());
    if (budgetDraft.trim() === '') {
      onUpdateBudget(catId, 0);
    } else if (Number.isFinite(val) && val >= 0) {
      onUpdateBudget(catId, Math.round(val));
    }
    setEditingBudgetId(null);
  };

  const lastLabel = formatMonthLabel(lastMonthKey, 'short');
  const thisLabel = formatMonthLabel(monthKey, 'short');

  return (
    <div className="space-y-6">
      {/* Range Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Analytics & comparisons
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare {formatMonthLabel(monthKey)} against {formatMonthLabel(lastMonthKey)} and set category budgets
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80" role="group" aria-label="Date range">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  range === opt.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Updates the 4 summary cards directly below
          </p>
        </div>
      </div>

      {/* Selected Range Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {RANGE_OPTIONS.find((r) => r.key === range)?.label} income
          </p>
          <p className="text-xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {formatMoney(rangeTotals.income, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total spent</p>
          <p className="text-xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {formatMoney(rangeTotals.expenses, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net saved</p>
          <p
            className={`text-xl font-bold font-mono-num ${
              rangeTotals.saved < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {formatMoney(rangeTotals.saved, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Savings rate</p>
          <p className="text-xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {rangeTotals.savingsRate === null ? '—' : `${rangeTotals.savingsRate.toFixed(1).replace(/\.0$/, '')}%`}
          </p>
        </div>
      </div>

      {/* Unusual Spending Alerts */}
      {unusualAlerts.length > 0 && (
        <section className="space-y-2.5" aria-label="Unusual spending alerts">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Unusual spending alerts
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unusualAlerts.map((alert) => (
              <div
                key={alert.category.id}
                className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-xl p-4 flex items-start gap-3"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {alert.message}
                  </p>
                  <p className="text-xs text-amber-800/80 dark:text-amber-300/80 tabular-nums">
                    {formatMoney(alert.thisMonth, currency)} this month vs {formatMoney(alert.usual, currency)} usual
                    {alert.comparedMonths === 1 ? ' (last month)' : ` (${alert.comparedMonths}-month average)`}.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Comparison Table & Grouped Bar Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              This month vs last month
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="text-left font-medium py-2.5 px-4">Item</th>
                  <th className="text-right font-medium py-2.5 px-3 whitespace-nowrap">{thisLabel}</th>
                  <th className="text-right font-medium py-2.5 px-3 whitespace-nowrap">{lastLabel}</th>
                  <th className="text-right font-medium py-2.5 px-3 whitespace-nowrap">Change</th>
                  <th className="text-right font-medium py-2.5 px-4 whitespace-nowrap">Change %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {comparisonRows.map((row) => {
                  const isSummary = row.kind !== 'category';
                  const isPositiveGood = row.kind === 'income' || row.kind === 'saved';
                  const isExpenseRow = row.kind === 'expenses' || row.kind === 'category';
                  const rose = row.change > 0;
                  const fell = row.change < 0;

                  // Red up arrow when an expense rose; green down arrow when it fell
                  const changeColor =
                    row.change === 0
                      ? 'text-slate-500 dark:text-slate-400'
                      : isExpenseRow
                        ? rose
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-teal-700 dark:text-teal-400'
                        : isPositiveGood
                          ? rose
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-red-600 dark:text-red-400'
                          : 'text-slate-600 dark:text-slate-400';

                  return (
                    <tr
                      key={row.id}
                      className={`${
                        isSummary
                          ? 'bg-slate-50/50 dark:bg-slate-800/25 font-semibold'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {row.colour && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: row.colour }}
                              aria-hidden="true"
                            />
                          )}
                          <span>{row.label}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatMoney(row.thisMonth, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatMoney(row.lastMonth, currency)}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono-num whitespace-nowrap ${changeColor}`}>
                        <span className="inline-flex items-center justify-end gap-0.5">
                          {rose && <ArrowUpRight className="w-3.5 h-3.5" />}
                          {fell && <ArrowDownRight className="w-3.5 h-3.5" />}
                          {!rose && !fell && <Minus className="w-3 h-3 opacity-50" />}
                          {row.change > 0 ? `+${formatMoney(row.change, currency)}` : formatMoney(row.change, currency)}
                        </span>
                      </td>
                      <td className={`py-2.5 px-4 text-right font-mono-num whitespace-nowrap ${changeColor}`}>
                        {row.changePct === 'New'
                          ? 'New'
                          : row.changePct === null
                            ? '—'
                            : `${row.changePct > 0 ? '+' : ''}${Math.round(row.changePct)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Grouped Bar Chart */}
        <section className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Category comparison chart
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lastLabel} vs {thisLabel} side by side
            </p>
          </div>

          {groupedChartData.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Add expenses in at least one month to compare categories.
            </div>
          ) : (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groupedChartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCompactINR(Number(v), currency)}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    formatter={(val: unknown) => formatMoney(Number(val), currency)}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '10px',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey={lastLabel} fill={isDark ? '#475569' : '#94a3b8'} radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey={thisLabel} fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Category Budgets Inline Editor & Bars */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Monthly category budgets
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Under 80% is green, 80–100% is amber, above 100% is red with the exceeded amount.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryTotals.map((row) => {
            const isEditing = editingBudgetId === row.category.id;
            const barPct = row.budgetPct !== null ? Math.min(100, row.budgetPct) : 0;
            const barColor =
              row.budgetStatus === 'exceeded'
                ? 'bg-red-600 dark:bg-red-500'
                : row.budgetStatus === 'warn'
                  ? 'bg-amber-500 dark:bg-amber-400'
                  : 'bg-teal-600 dark:bg-teal-400';

            return (
              <div
                key={row.category.id}
                className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: row.category.colour }}
                    >
                      <CategoryIcon name={row.category.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {row.category.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {row.category.type === 'fixed'
                          ? 'Fixed · harder to change'
                          : 'Variable · flexible to trim'}
                      </p>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoFocus
                        value={budgetDraft}
                        onChange={(e) => setBudgetDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitBudgetEdit(row.category.id);
                          if (e.key === 'Escape') setEditingBudgetId(null);
                        }}
                        placeholder="0"
                        aria-label={`Budget for ${row.category.name}`}
                        className="w-24 min-h-[34px] px-2 py-1 text-xs font-mono-num rounded-lg border border-teal-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => commitBudgetEdit(row.category.id)}
                        className="min-h-[34px] px-2.5 text-xs font-semibold rounded-lg bg-teal-600 text-white"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startBudgetEdit(row.category.id, row.budget)}
                      className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      {row.budget > 0 ? `Edit (${formatMoney(row.budget, currency)})` : 'Set budget'}
                    </button>
                  )}
                </div>

                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  {row.budget > 0 ? (
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${barPct}%` }}
                    />
                  ) : (
                    <div className="h-full rounded-full bg-slate-300 dark:bg-slate-600" style={{ width: row.amount > 0 ? '12%' : '0%' }} />
                  )}
                </div>

                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-600 dark:text-slate-300">
                    Spent {formatMoney(row.amount, currency)}
                    {row.budget > 0 ? ` of ${formatMoney(row.budget, currency)}` : ''}
                  </span>
                  {row.budget > 0 ? (
                    <span
                      className={`font-semibold ${
                        row.budgetStatus === 'exceeded'
                          ? 'text-red-600 dark:text-red-400'
                          : row.budgetStatus === 'warn'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {row.budgetStatus === 'exceeded'
                        ? `Exceeded by ${formatMoney(row.exceededBy, currency)}`
                        : `${Math.round(row.budgetPct || 0)}% used`}
                    </span>
                  ) : (
                    <span className="text-slate-400">No limit set</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full Suggestions List */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            All saving suggestions
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {savingWellNote
              ? 'You are already saving more than 30% of your income—well done. Suggestions below are optional.'
              : 'Options calculated from your budgets, last month spikes, and income guideline shares.'}
          </p>
        </div>

        {suggestions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-sm text-slate-500 dark:text-slate-400">
            Nothing flagged right now. Try adjusting your budgets or logging more entries.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {suggestions.map((sug) => (
              <SuggestionCard
                key={sug.id}
                suggestion={sug}
                currency={currency}
                onAccept={onAcceptSuggestion}
                onDismiss={onDismissSuggestion}
                onChangeReduction={(catId, pct) =>
                  setReductionMap((prev) => ({ ...prev, [catId]: pct }))
                }
              />
            ))}
          </div>
        )}
        <SuggestionsDisclaimer />
      </section>
    </div>
  );
};
