import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  HelpCircle,
  Moon,
  Plus,
  Repeat,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppData, Category, CategoryIconName, ExpenseType, Settings } from '../types';
import { formatMoney } from '../lib/calculations';
import { exportBackupJson, validateBackupJson } from '../lib/storage';
import { CATEGORY_COLOR_OPTIONS, CATEGORY_ICON_OPTIONS, CategoryIcon } from './CategoryIcon';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  data: AppData;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onUpdateGuidelines: (categoryId: string, pct: number) => void;
  onUpdateCategory: (category: Category) => void;
  onAddCategory: (category: Omit<Category, 'id' | 'createdAt'>) => void;
  onStopRecurringIncome: (id: string) => void;
  onStopRecurringExpense: (id: string) => void;
  onImportData: (newData: AppData) => void;
  onLoadDemo: () => void;
  onClearAll: () => void;
  onOpenWalkthrough: () => void;
  onResetDismissedSuggestions: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  onUpdateSettings,
  onUpdateGuidelines,
  onUpdateCategory,
  onAddCategory,
  onStopRecurringIncome,
  onStopRecurringExpense,
  onImportData,
  onLoadDemo,
  onClearAll,
  onOpenWalkthrough,
  onResetDismissedSuggestions,
}) => {
  const currency = data.settings.currency || '₹';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  // Add new category inline form
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<ExpenseType>('variable');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconName>('coffee');
  const [newCatColour, setNewCatColour] = useState('#0891B2');
  const [newCatBudget, setNewCatBudget] = useState('0');

  const recurringIncomes = data.incomes.filter((i) => i.recurring && !i.recurringOriginId);
  const recurringExpenses = data.expenses.filter((e) => e.recurring && !e.recurringOriginId);
  const categoryMap = new Map(data.categories.map((c) => [c.id, c]));

  const notify = (kind: 'ok' | 'error', text: string) => {
    setStatusMessage({ kind, text });
    window.setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = validateBackupJson(text);
      if (result.ok) {
        onImportData(result.data);
        notify('ok', 'Backup imported and restored.');
      } else {
        notify('error', result.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateCategory = () => {
    if (!newCatName.trim()) return;
    onAddCategory({
      name: newCatName.trim(),
      type: newCatType,
      icon: newCatIcon,
      colour: newCatColour,
      monthlyBudget: Math.max(0, Math.round(Number(newCatBudget) || 0)),
    });
    setNewCatName('');
    setNewCatBudget('0');
    setNewCatOpen(false);
    notify('ok', 'New category added.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Settings</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Customize categories, monthly cycle, appearance, and backups
        </p>
      </div>

      {statusMessage && (
        <div
          role={statusMessage.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm border ${
            statusMessage.kind === 'ok'
              ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-900/60 text-teal-800 dark:text-teal-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* General preferences */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Preferences</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="set-name" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Your name
            </label>
            <input
              id="set-name"
              type="text"
              value={data.settings.name}
              onChange={(e) => onUpdateSettings({ name: e.target.value })}
              placeholder="Optional"
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Shown in the top header</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-currency" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Currency symbol
            </label>
            <select
              id="set-currency"
              value={data.settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            >
              <option value="₹">₹ (INR)</option>
              <option value="$">$ (USD)</option>
              <option value="€">€ (EUR)</option>
              <option value="£">£ (GBP)</option>
            </select>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Symbol used for all amounts</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-startday" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Month start day
            </label>
            <select
              id="set-startday"
              value={data.settings.monthStartDay}
              onChange={(e) => onUpdateSettings({ monthStartDay: Number(e.target.value) })}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            >
              {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                <option key={day} value={day}>
                  Day {day}{day === 1 ? ' (default)' : day === 25 ? ' (salary 25th)' : ''}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Use 25 if your salary arrives on the 25th</p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Theme
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: data.settings.theme === 'dark' ? 'light' : 'dark' })}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {data.settings.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  Light mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  Dark mode
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Switch between light and dark look</p>
          </div>
        </div>
      </section>

      {/* Categories & Budgets */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Categories & budgets
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mark items Fixed (harder to change) or Variable (included in saving tips)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewCatOpen((v) => !v)}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Add category
          </button>
        </div>

        {newCatOpen && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                aria-label="New category name"
                className="min-h-[40px] px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <select
                value={newCatType}
                onChange={(e) => setNewCatType(e.target.value as ExpenseType)}
                aria-label="New category type"
                className="min-h-[40px] px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="variable">Variable</option>
                <option value="fixed">Fixed</option>
              </select>
              <input
                type="number"
                min={0}
                value={newCatBudget}
                onChange={(e) => setNewCatBudget(e.target.value)}
                placeholder="Monthly budget"
                aria-label="New category monthly budget"
                className="min-h-[40px] px-3 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={newCatIcon}
                onChange={(e) => setNewCatIcon(e.target.value as CategoryIconName)}
                aria-label="New category icon"
                className="min-h-[38px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {CATEGORY_ICON_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <div className="flex items-center gap-1.5">
                {CATEGORY_COLOR_OPTIONS.slice(0, 8).map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    aria-label={`Select color ${clr}`}
                    onClick={() => setNewCatColour(clr)}
                    className={`w-6 h-6 rounded-full border-2 ${
                      newCatColour === clr ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: clr }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleCreateCategory}
                className="ml-auto min-h-[38px] px-4 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
              >
                Create
              </button>
            </div>
          </div>
        )}

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.categories.map((cat) => (
            <div key={cat.id} className="py-3 flex flex-wrap items-center gap-3 justify-between">
              <div className="flex items-center gap-2.5 min-w-[180px] flex-1">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: cat.colour }}
                >
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={cat.name}
                  aria-label={`Category name ${cat.name}`}
                  onChange={(e) => onUpdateCategory({ ...cat, name: e.target.value })}
                  className="min-h-[36px] px-2 text-sm font-medium rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-teal-600 bg-transparent text-slate-900 dark:text-slate-100 w-full max-w-[160px]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={cat.type}
                  aria-label={`Type for ${cat.name}`}
                  onChange={(e) => onUpdateCategory({ ...cat, type: e.target.value as ExpenseType })}
                  className="min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="variable">Variable</option>
                  <option value="fixed">Fixed</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-500">Budget</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={cat.monthlyBudget || ''}
                    placeholder="None"
                    aria-label={`Monthly budget for ${cat.name}`}
                    onChange={(e) =>
                      onUpdateCategory({
                        ...cat,
                        monthlyBudget: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-24 min-h-[36px] px-2 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Suggestion Guideline Percentages */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Income share guidelines
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Optional suggestions trigger when a variable category exceeds this percentage of monthly income
            </p>
          </div>
          {data.suggestionState.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onResetDismissedSuggestions();
                notify('ok', 'Dismissed suggestions restored.');
              }}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              Restore dismissed tips
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {['cat_shopping', 'cat_entertainment', 'cat_food', 'cat_transport']
            .map((id) => data.categories.find((c) => c.id === id))
            .filter(Boolean)
            .map((cat) => {
              const c = cat!;
              const pct = data.settings.guidelines[c.id] ?? 10;
              return (
                <div key={c.id} className="space-y-1.5">
                  <label
                    htmlFor={`gl-${c.id}`}
                    className="text-xs font-medium text-slate-700 dark:text-slate-300 block"
                  >
                    {c.name} (% of income)
                  </label>
                  <input
                    id={`gl-${c.id}`}
                    type="number"
                    min={1}
                    max={100}
                    value={pct}
                    onChange={(e) =>
                      onUpdateGuidelines(c.id, Math.min(100, Math.max(1, Number(e.target.value) || 0)))
                    }
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                </div>
              );
            })}
        </div>
      </section>

      {/* Recurring items manager */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Repeat className="w-4 h-4 text-slate-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Recurring monthly items
          </h3>
        </div>

        {recurringIncomes.length === 0 && recurringExpenses.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Turn on &ldquo;Repeats monthly&rdquo; when adding an income or expense to have it repeat automatically.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recurringIncomes.map((inc) => (
              <div key={inc.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="text-sm">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{inc.source}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {' '}· Income · {formatMoney(inc.amount, currency)}/mo
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onStopRecurringIncome(inc.id)}
                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
                >
                  Stop repeating
                </button>
              </div>
            ))}
            {recurringExpenses.map((exp) => (
              <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="text-sm">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {exp.note || categoryMap.get(exp.categoryId)?.name || 'Expense'}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {' '}· {categoryMap.get(exp.categoryId)?.name || 'Expense'} · {formatMoney(exp.amount, currency)}/mo
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onStopRecurringExpense(exp.id)}
                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
                >
                  Stop repeating
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Data backup, Demo data, Walkthrough & Clear */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Backup & data
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Everything stays in your browser storage. Export a JSON backup so clearing browser history never loses your records.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                exportBackupJson(data);
                notify('ok', 'Backup downloaded as JSON.');
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export JSON backup
            </button>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
              Save a copy of your data
            </p>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Import backup
            </button>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
              Restore from a saved file
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onLoadDemo();
                notify('ok', 'Loaded 3 months of demo data (₹50,000/month earner + GT 650 goal).');
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              Load demo data
            </button>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
              Fill 3 sample months
            </p>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={onOpenWalkthrough}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4" />
              Reopen walkthrough
            </button>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
              Replay the 3-step guide
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">Clear all data</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Permanently deletes all entries, goals, and custom categories on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Trash2 className="w-4 h-4" />
            Clear all data
          </button>
        </div>
      </section>

      <ConfirmModal
        open={clearModalOpen}
        title="Clear all SmartSpend data?"
        description="This deletes all incomes, expenses, goals, and budgets stored in this browser. Download a JSON backup first if you might need it later."
        confirmLabel="Clear everything"
        destructive
        requireTypeText="DELETE"
        onCancel={() => setClearModalOpen(false)}
        onConfirm={() => {
          onClearAll();
          setClearModalOpen(false);
          notify('ok', 'All data cleared from this device.');
        }}
      />
    </div>
  );
};
