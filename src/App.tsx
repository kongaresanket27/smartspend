import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Coins,
  LayoutDashboard,
  Moon,
  PlusCircle,
  RotateCcw,
  Settings as SettingsIcon,
  Sun,
  Target,
} from 'lucide-react';
import { AppData, Category, Expense, Goal, Income, Settings, TabKey } from './types';
import {
  addDaysToDateStr,
  ensureRecurringForMonth,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayStr,
  shiftMonthKey,
} from './lib/calculations';
import {
  buildDemoData,
  clearStoredData,
  generateId,
  loadData,
  saveData,
} from './lib/storage';
import { DashboardView } from './components/DashboardView';
import { AddEntryView } from './components/AddEntryView';
import { AnalyticsView } from './components/AnalyticsView';
import { GoalsView } from './components/GoalsView';
import { SettingsView } from './components/SettingsView';
import { WalkthroughModal } from './components/WalkthroughModal';

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Dashboard', description: 'Summary & charts', icon: LayoutDashboard },
  { key: 'add', label: 'Add', description: 'Income & expenses', icon: PlusCircle },
  { key: 'analytics', label: 'Analytics', description: 'Compare & budgets', icon: BarChart3 },
  { key: 'goals', label: 'Goals', description: 'Targets & planner', icon: Target },
  { key: 'settings', label: 'Settings', description: 'Categories & backup', icon: SettingsIcon },
];

type UndoPayload =
  | { kind: 'income'; item: Income }
  | { kind: 'expense'; item: Expense };

export default function App() {
  const initialDataRef = useRef<AppData | null>(null);
  if (initialDataRef.current === null) {
    initialDataRef.current = loadData();
  }
  const initialData = initialDataRef.current;

  const [data, setData] = useState<AppData>(initialData);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [monthKey, setMonthKey] = useState<string>(() => getCurrentMonthKey(initialData.settings.monthStartDay));
  const [walkthroughOpen, setWalkthroughOpen] = useState<boolean>(
    () => !initialData.settings.walkthroughCompleted && initialData.incomes.length === 0 && initialData.expenses.length === 0
  );

  // 5-second Undo toast after deleting an entry
  const [undoItem, setUndoItem] = useState<UndoPayload | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  // Persist to localStorage whenever data changes
  useEffect(() => {
    saveData(data);
  }, [data]);

  // Auto-materialize recurring entries when viewing a month
  useEffect(() => {
    setData((prev) => {
      const updated = ensureRecurringForMonth(prev, monthKey);
      return updated === prev ? prev : updated;
    });
  }, [monthKey]);

  const queueUndo = (payload: UndoPayload) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoItem(payload);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoItem(null);
    }, 5000);
  };

  const handleUndo = () => {
    if (!undoItem) return;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setData((prev) => {
      if (undoItem.kind === 'income') {
        return { ...prev, incomes: [...prev.incomes, undoItem.item] };
      }
      return { ...prev, expenses: [...prev.expenses, undoItem.item] };
    });
    setUndoItem(null);
  };

  // --- Data mutators ---
  const handleAddIncome = (entry: Omit<Income, 'id' | 'createdAt'>) => {
    const rec: Income = { ...entry, id: generateId('inc'), createdAt: new Date().toISOString() };
    setData((prev) => ({ ...prev, incomes: [...prev.incomes, rec] }));
  };

  const handleUpdateIncome = (updated: Income) => {
    setData((prev) => ({
      ...prev,
      incomes: prev.incomes.map((i) => (i.id === updated.id ? updated : i)),
    }));
  };

  const handleDeleteIncome = (id: string) => {
    const target = data.incomes.find((i) => i.id === id);
    if (!target) return;
    setData((prev) => ({ ...prev, incomes: prev.incomes.filter((i) => i.id !== id) }));
    queueUndo({ kind: 'income', item: target });
  };

  const handleAddExpense = (entry: Omit<Expense, 'id' | 'createdAt'>) => {
    const rec: Expense = { ...entry, id: generateId('exp'), createdAt: new Date().toISOString() };
    setData((prev) => ({ ...prev, expenses: [...prev.expenses, rec] }));
  };

  const handleUpdateExpense = (updated: Expense) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === updated.id ? updated : e)),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    const target = data.expenses.find((e) => e.id === id);
    if (!target) return;
    setData((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    queueUndo({ kind: 'expense', item: target });
  };

  const handleUpdateBudget = (categoryId: string, budget: number) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, monthlyBudget: budget } : c
      ),
    }));
  };

  const handleAcceptSuggestion = (categoryId: string, suggestedBudget: number) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, monthlyBudget: suggestedBudget } : c
      ),
      suggestionState: [
        ...prev.suggestionState.filter((s) => s.categoryId !== categoryId),
        {
          id: generateId('sug'),
          categoryId,
          status: 'accepted',
          until: addDaysToDateStr(getTodayStr(), 30),
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  const handleDismissSuggestion = (categoryId: string) => {
    setData((prev) => ({
      ...prev,
      suggestionState: [
        ...prev.suggestionState.filter((s) => s.categoryId !== categoryId),
        {
          id: generateId('sug'),
          categoryId,
          status: 'dismissed',
          until: addDaysToDateStr(getTodayStr(), 30),
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  const handleAddGoal = (goal: Omit<Goal, 'id' | 'createdAt'>) => {
    const created: Goal = { ...goal, id: generateId('goal'), createdAt: new Date().toISOString() };
    setData((prev) => ({
      ...prev,
      goals: goal.isActive
        ? [...prev.goals.map((g) => ({ ...g, isActive: false })), created]
        : [...prev.goals, created],
    }));
  };

  const handleUpdateGoal = (goal: Goal) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goal.id ? goal : g)),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    setData((prev) => {
      const remaining = prev.goals.filter((g) => g.id !== id);
      if (remaining.length > 0 && !remaining.some((g) => g.isActive)) {
        remaining[0] = { ...remaining[0], isActive: true };
      }
      return { ...prev, goals: remaining };
    });
  };

  const handleSetActiveGoal = (id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => ({ ...g, isActive: g.id === id })),
    }));
  };

  const handleAddSavingsToGoal = (id: string, amount: number) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, savedSoFar: Math.max(0, g.savedSoFar + amount) } : g
      ),
    }));
  };

  const handleUpdateSettings = (patch: Partial<Settings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleUpdateGuidelines = (categoryId: string, pct: number) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        guidelines: { ...prev.settings.guidelines, [categoryId]: pct },
      },
    }));
  };

  const handleUpdateCategory = (category: Category) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === category.id ? category : c)),
    }));
  };

  const handleAddCategory = (category: Omit<Category, 'id' | 'createdAt'>) => {
    setData((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { ...category, id: generateId('cat'), createdAt: new Date().toISOString() },
      ],
    }));
  };

  const handleStopRecurringIncome = (id: string) => {
    setData((prev) => ({
      ...prev,
      incomes: prev.incomes.map((i) => (i.id === id ? { ...i, recurring: false } : i)),
    }));
  };

  const handleStopRecurringExpense = (id: string) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, recurring: false } : e)),
    }));
  };

  const handleLoadDemo = () => {
    const demo = buildDemoData(data.settings.theme);
    setData(demo);
    setMonthKey(getCurrentMonthKey(1));
  };

  const handleClearAll = () => {
    const fresh = clearStoredData();
    fresh.settings.theme = data.settings.theme;
    setData(fresh);
    setMonthKey(getCurrentMonthKey(1));
  };

  const handleCloseWalkthrough = () => {
    setWalkthroughOpen(false);
    handleUpdateSettings({ walkthroughCompleted: true });
  };

  const currentMonthKey = getCurrentMonthKey(data.settings.monthStartDay);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar (>900px / lg) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Coins className="w-4 h-4" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            SmartSpend
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-left transition-colors ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex flex-col min-w-0 leading-tight">
                  <span className={`text-sm truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                  <span
                    className={`text-[11px] truncate mt-0.5 ${
                      active
                        ? 'text-teal-700/80 dark:text-teal-300/75'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            SmartSpend prototype. Your data stays on this device.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile brand mark */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Coins className="w-3.5 h-3.5" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              SmartSpend
            </span>
          </div>

          {/* Desktop current section label */}
          <div className="hidden lg:flex items-center gap-3 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {NAV_ITEMS.find((n) => n.key === activeTab)?.label}
            </h1>
            {data.settings.name && (
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                · {data.settings.name}
              </span>
            )}
          </div>

          {/* Right Controls: Month selector + Light/Dark toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-0.5">
              <button
                type="button"
                onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                aria-label="Previous month"
                className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMonthKey(currentMonthKey)}
                title="Jump to current month"
                className="px-2 sm:px-3 min-h-[34px] text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums"
              >
                {formatMonthLabel(monthKey, 'short')}
              </button>
              <button
                type="button"
                onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                aria-label="Next month"
                className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({ theme: data.settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label={data.settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[38px] min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {data.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Screen Body */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={data}
              monthKey={monthKey}
              onNavigate={setActiveTab}
              onLoadDemo={handleLoadDemo}
              onAcceptSuggestion={handleAcceptSuggestion}
              onDismissSuggestion={handleDismissSuggestion}
            />
          )}

          {activeTab === 'add' && (
            <AddEntryView
              data={data}
              monthKey={monthKey}
              onAddIncome={handleAddIncome}
              onUpdateIncome={handleUpdateIncome}
              onDeleteIncome={handleDeleteIncome}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              data={data}
              monthKey={monthKey}
              onUpdateBudget={handleUpdateBudget}
              onAcceptSuggestion={handleAcceptSuggestion}
              onDismissSuggestion={handleDismissSuggestion}
            />
          )}

          {activeTab === 'goals' && (
            <GoalsView
              data={data}
              monthKey={monthKey}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              onSetActiveGoal={handleSetActiveGoal}
              onAddSavingsToGoal={handleAddSavingsToGoal}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              data={data}
              onUpdateSettings={handleUpdateSettings}
              onUpdateGuidelines={handleUpdateGuidelines}
              onUpdateCategory={handleUpdateCategory}
              onAddCategory={handleAddCategory}
              onStopRecurringIncome={handleStopRecurringIncome}
              onStopRecurringExpense={handleStopRecurringExpense}
              onImportData={(newData) => setData(newData)}
              onLoadDemo={handleLoadDemo}
              onClearAll={handleClearAll}
              onOpenWalkthrough={() => setWalkthroughOpen(true)}
              onResetDismissedSuggestions={() => setData((p) => ({ ...p, suggestionState: [] }))}
            />
          )}

          {/* Subtle mobile footer */}
          <footer className="lg:hidden mt-10 pt-4 border-t border-slate-200 dark:border-slate-800 text-center text-[11px] text-slate-500 dark:text-slate-400">
            SmartSpend prototype. Your data stays on this device.
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16 px-1"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 5-second Undo Delete Toast */}
      {undoItem && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-3 rounded-xl shadow-lg flex items-center gap-4 text-sm"
        >
          <span>Entry deleted.</span>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 font-semibold text-teal-400 dark:text-teal-700 hover:underline whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Undo
          </button>
        </div>
      )}

      {/* First-run 3-step walkthrough */}
      <WalkthroughModal
        open={walkthroughOpen}
        onClose={handleCloseWalkthrough}
        onLoadDemo={handleLoadDemo}
        onNavigate={setActiveTab}
      />
    </div>
  );
}
