import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Plus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppData, TabKey } from '../types';
import {
  CategoryTotalRow,
  calculateGoalMetrics,
  formatCompactINR,
  formatDateShort,
  formatMoney,
  formatMonthLabel,
  formatMonthYearFromDate,
  getCategoryTotals,
  getMonthTotals,
  getSavingsHistory,
  getSmartSuggestions,
  shiftMonthKey,
} from '../lib/calculations';
import { CategoryIcon, GoalIcon } from './CategoryIcon';
import { SuggestionCard, SuggestionsDisclaimer } from './SuggestionCard';

interface DashboardViewProps {
  data: AppData;
  monthKey: string;
  onNavigate: (tab: TabKey) => void;
  onLoadDemo: () => void;
  onAcceptSuggestion: (categoryId: string, suggestedBudget: number) => void;
  onDismissSuggestion: (categoryId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  monthKey,
  onNavigate,
  onLoadDemo,
  onAcceptSuggestion,
  onDismissSuggestion,
}) => {
  const currency = data.settings.currency || '₹';
  const isDark = data.settings.theme === 'dark';
  const [selectedCategoryRow, setSelectedCategoryRow] = useState<CategoryTotalRow | null>(null);
  const [reductionMap, setReductionMap] = useState<Record<string, number>>({});

  const totals = useMemo(() => getMonthTotals(data, monthKey), [data, monthKey]);
  const prevTotals = useMemo(
    () => getMonthTotals(data, shiftMonthKey(monthKey, -1)),
    [data, monthKey]
  );
  const categoryTotals = useMemo(() => getCategoryTotals(data, monthKey), [data, monthKey]);
  const nonZeroCategories = useMemo(
    () => categoryTotals.filter((r) => r.amount > 0),
    [categoryTotals]
  );
  const exceededBudgets = useMemo(
    () => categoryTotals.filter((r) => r.budgetStatus === 'exceeded'),
    [categoryTotals]
  );
  const savingsHistory = useMemo(() => getSavingsHistory(data, monthKey, 6), [data, monthKey]);
  const { suggestions, savingWellNote } = useMemo(
    () => getSmartSuggestions(data, monthKey, reductionMap),
    [data, monthKey, reductionMap]
  );

  const activeGoal = useMemo(() => data.goals.find((g) => g.isActive) || null, [data.goals]);
  const activeGoalMetrics = useMemo(
    () => (activeGoal ? calculateGoalMetrics(activeGoal) : null),
    [activeGoal]
  );

  // Plain-language comparison sentence
  const summarySentence = useMemo(() => {
    const hasPrev = prevTotals.income > 0 || prevTotals.expenses > 0;
    if (totals.saved < 0) {
      const over = formatMoney(Math.abs(totals.saved), currency);
      return {
        tone: 'red' as const,
        text: `You overspent by ${over} in ${formatMonthLabel(monthKey)}. Review your variable categories below to spot quick adjustments.`,
      };
    }
    if (!hasPrev) {
      return {
        tone: 'neutral' as const,
        text: `You saved ${formatMoney(totals.saved, currency)} this month. Add another month to unlock month-over-month comparisons.`,
      };
    }
    const diff = totals.saved - prevTotals.saved;
    if (diff > 0) {
      return {
        tone: 'green' as const,
        text: `You saved ${formatMoney(totals.saved, currency)} this month, which is ${formatMoney(diff, currency)} more than last month.`,
      };
    }
    if (diff < 0) {
      return {
        tone: 'amber' as const,
        text: `You saved ${formatMoney(totals.saved, currency)} this month, which is ${formatMoney(Math.abs(diff), currency)} less than last month.`,
      };
    }
    return {
      tone: 'neutral' as const,
      text: `You saved ${formatMoney(totals.saved, currency)} this month, the exact same as last month.`,
    };
  }, [totals.saved, prevTotals, currency, monthKey]);

  const top3 = nonZeroCategories.slice(0, 3);
  const hasAnyDataInApp = data.incomes.length > 0 || data.expenses.length > 0;

  // Empty state for brand-new user
  if (!hasAnyDataInApp) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 md:p-12 text-center max-w-2xl mx-auto mt-6 space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-600/10 dark:bg-teal-400/15 text-teal-700 dark:text-teal-400 flex items-center justify-center">
          <Sparkles className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Your money picture starts here
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Add your income and expenses for this month to see your savings rate, category charts, and personalized tips—or load 3 months of sample data to explore right away.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add your first entry
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Load demo data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Budget Exceeded Banner */}
      {exceededBudgets.length > 0 && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-red-800 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <span className="font-semibold">Budget exceeded:</span>{' '}
              {exceededBudgets
                .map((b) => `${b.category.name} (+${formatMoney(b.exceededBy, currency)})`)
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="text-xs font-semibold text-red-700 dark:text-red-300 hover:underline whitespace-nowrap"
          >
            Review budgets
          </button>
        </div>
      )}

      {/* Empty selected month notice */}
      {totals.entryCount === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No entries recorded for {formatMonthLabel(monthKey)} yet.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add entry
          </button>
        </div>
      )}

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total income</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {formatMoney(totals.income, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatMonthLabel(monthKey)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total expenses</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {formatMoney(totals.expenses, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {totals.isInProgress && totals.expenses > 0
              ? `Month in progress · Est. ${formatMoney(totals.projectedSpend, currency)}`
              : `Fixed ${formatMoney(totals.fixedTotal, currency)} · Variable ${formatMoney(totals.variableTotal, currency)}`}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {totals.saved < 0 ? 'Overspent' : 'Saved'}
          </p>
          <p
            className={`text-2xl font-bold font-mono-num ${
              totals.saved < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {totals.saved < 0
              ? `Overspent by ${formatMoney(Math.abs(totals.saved), currency)}`
              : formatMoney(totals.saved, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Income minus expenses
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Savings rate</p>
          <p
            className={`text-2xl font-bold font-mono-num ${
              totals.savingsRate === null
                ? 'text-slate-400 dark:text-slate-500'
                : totals.savingsRate < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {totals.savingsRate === null ? '—' : `${totals.savingsRate.toFixed(1).replace(/\.0$/, '')}%`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {totals.savingsRate === null
              ? 'Add income to calculate'
              : totals.savingsRate >= 30
                ? 'Strong saving pace'
                : totals.savingsRate >= 15
                  ? 'Steady saving pace'
                  : totals.savingsRate >= 0
                    ? 'Room to save more'
                    : 'Spending above income'}
          </p>
        </div>
      </div>

      {/* Plain-language summary line */}
      <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
        {summarySentence.tone === 'green' && (
          <TrendingUp className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
        )}
        {summarySentence.tone === 'red' && (
          <TrendingDown className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
        )}
        {summarySentence.tone === 'amber' && (
          <TrendingDown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        )}
        <span>{summarySentence.text}</span>
      </div>

      {/* Charts Row: Spending Donut + 6-Month Savings Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Donut Chart Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Spending by category
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tap any category to inspect its entries
              </p>
            </div>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {formatMoney(totals.expenses, currency)} total
            </span>
          </div>

          {nonZeroCategories.length === 0 ? (
            <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <p>No expenses recorded for {formatMonthLabel(monthKey)}.</p>
              <button
                type="button"
                onClick={() => onNavigate('add')}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                Add an expense
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center flex-1">
              <div className="sm:col-span-2 h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroCategories.map((r) => ({
                        name: r.category.name,
                        value: r.amount,
                        color: r.category.colour,
                      }))}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={2}
                      onClick={(_, index) => {
                        const row = nonZeroCategories[index];
                        if (row) setSelectedCategoryRow(row);
                      }}
                    >
                      {nonZeroCategories.map((r) => (
                        <Cell
                          key={r.category.id}
                          fill={r.category.colour}
                          className="cursor-pointer outline-none"
                        />
                      ))}
                    </Pie>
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
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="sm:col-span-3 space-y-1.5">
                {nonZeroCategories.map((row) => (
                  <button
                    key={row.category.id}
                    type="button"
                    onClick={() => setSelectedCategoryRow(row)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex items-center justify-between gap-2 text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.category.colour }}
                        aria-hidden="true"
                      />
                      <span className="text-sm text-slate-800 dark:text-slate-200 truncate">
                        {row.category.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        {Math.round(row.pctOfExpenses)}%
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 min-w-[68px] text-right">
                        {formatMoney(row.amount, currency)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 6-Month Savings Bar Chart */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Money saved (last 6 months)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Teal bars show savings; red bars show overspent months
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={savingsHistory} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactINR(Number(v), currency)}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <ReferenceLine y={0} stroke={isDark ? '#475569' : '#94a3b8'} />
                <Tooltip
                  formatter={(val: unknown) => [formatMoney(Number(val), currency), 'Saved']}
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '10px',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="saved" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {savingsHistory.map((pt) => (
                    <Cell
                      key={pt.monthKey}
                      fill={pt.saved < 0 ? '#dc2626' : '#0d9488'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 tabular-nums">
            6-month total saved:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {formatMoney(savingsHistory.reduce((s, p) => s + p.saved, 0), currency)}
            </span>
          </p>
        </section>
      </div>

      {/* Highest Spending + Active Goal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Highest spending
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              See all
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {top3.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your top 3 spending categories will appear here once you log expenses.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {top3.map((row) => (
                <button
                  key={row.category.id}
                  type="button"
                  onClick={() => setSelectedCategoryRow(row)}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: row.category.colour }}
                    >
                      <CategoryIcon name={row.category.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {row.category.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.category.type === 'fixed' ? 'Fixed cost' : 'Variable'}
                        {row.pctOfIncome !== null ? ` · ${Math.round(row.pctOfIncome)}% of income` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {formatMoney(row.amount, currency)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {Math.round(row.pctOfExpenses)}% of spend
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Active Goal Progress */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Active goal
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              Manage goals
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeGoal && activeGoalMetrics ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-teal-600/10 dark:bg-teal-400/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <GoalIcon name={activeGoal.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeGoal.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatMoney(activeGoal.savedSoFar, currency)} saved of {formatMoney(activeGoal.targetAmount, currency)}
                  </p>
                </div>
                <span className="text-sm font-bold font-mono-num text-teal-700 dark:text-teal-400 shrink-0">
                  {Math.round(activeGoalMetrics.progressPct)}%
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, activeGoalMetrics.progressPct)}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                <span>
                  Remaining:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {formatMoney(activeGoalMetrics.remaining, currency)}
                  </strong>
                </span>
                <span>
                  {activeGoalMetrics.isComplete
                    ? 'Goal reached!'
                    : activeGoalMetrics.monthsNeeded !== null && activeGoalMetrics.completionDate
                      ? `${activeGoalMetrics.monthsNeeded} months · est. ${formatMonthYearFromDate(activeGoalMetrics.completionDate)}`
                      : 'Set a monthly saving to see a date'}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No active goal yet. Try planning a Royal Enfield GT 650 or phone upgrade.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white whitespace-nowrap shrink-0"
              >
                Create goal
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Top 3 Rule-Based Suggestions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Smart saving ideas
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {savingWellNote
                ? 'You are already saving over 30% of your income—great work. These adjustments are completely optional.'
                : 'Rule-based options focused only on flexible spending categories'}
            </p>
          </div>
          {suggestions.length > 3 && (
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              View all {suggestions.length}
            </button>
          )}
        </div>

        {suggestions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-sm text-slate-600 dark:text-slate-400">
            No urgent cutbacks suggested for {formatMonthLabel(monthKey)}. Your variable spending looks steady against your budgets and guidelines.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {suggestions.slice(0, 3).map((sug) => (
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

      {/* Category Entries Drawer/Modal */}
      {selectedCategoryRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-detail-title"
          onClick={() => setSelectedCategoryRow(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: selectedCategoryRow.category.colour }}
                >
                  <CategoryIcon name={selectedCategoryRow.category.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 id="cat-detail-title" className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {selectedCategoryRow.category.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatMonthLabel(monthKey)} · {formatMoney(selectedCategoryRow.amount, currency)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategoryRow(null)}
                aria-label="Close category entries"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 flex-1 pr-1">
              {selectedCategoryRow.entries.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  No entries in this category.
                </p>
              ) : (
                selectedCategoryRow.entries.map((entry) => (
                  <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {entry.note || selectedCategoryRow.category.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateShort(entry.date)}
                        {entry.recurring ? ' · Recurring' : ''}
                      </p>
                    </div>
                    <span className="text-sm font-semibold font-mono-num text-slate-900 dark:text-slate-100 shrink-0">
                      {formatMoney(entry.amount, currency)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCategoryRow(null)}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
