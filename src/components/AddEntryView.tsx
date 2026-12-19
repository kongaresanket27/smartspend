import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Repeat,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { AppData, Expense, Income } from '../types';
import {
  formatDateShort,
  formatMoney,
  formatMonthLabel,
  getMonthKeyFromDate,
  getTodayStr,
} from '../lib/calculations';
import { CategoryIcon } from './CategoryIcon';
import { ConfirmModal } from './ConfirmModal';

interface AddEntryViewProps {
  data: AppData;
  monthKey: string;
  onAddIncome: (entry: Omit<Income, 'id' | 'createdAt'>) => void;
  onUpdateIncome: (entry: Income) => void;
  onDeleteIncome: (id: string) => void;
  onAddExpense: (entry: Omit<Expense, 'id' | 'createdAt'>) => void;
  onUpdateExpense: (entry: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

const INCOME_PRESETS = ['Salary', 'Freelance', 'Allowance', 'Bonus', 'Business'];

type UnifiedEntry =
  | { kind: 'income'; id: string; date: string; amount: number; label: string; note: string; recurring: boolean; raw: Income }
  | { kind: 'expense'; id: string; date: string; amount: number; label: string; note: string; recurring: boolean; categoryId: string; raw: Expense };

export const AddEntryView: React.FC<AddEntryViewProps> = ({
  data,
  monthKey,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const currency = data.settings.currency || '₹';
  const startDay = data.settings.monthStartDay || 1;

  const [mode, setMode] = useState<'expense' | 'income'>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState<string>(data.categories[0]?.id || '');
  const [source, setSource] = useState('Salary');
  const [date, setDate] = useState(getTodayStr());
  const [note, setNote] = useState('');
  const [recurring, setRecurring] = useState(false);

  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [errors, setErrors] = useState<{ amount?: string; category?: string; date?: string; source?: string }>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters for transaction list
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<string>('all');

  // Confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<UnifiedEntry | null>(null);

  const categoryMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const resetForm = (keepMode = true) => {
    setAmountStr('');
    setNote('');
    setRecurring(false);
    setDate(getTodayStr());
    setEditingIncome(null);
    setEditingExpense(null);
    setErrors({});
    if (!keepMode) {
      setMode('expense');
    }
  };

  const handleSave = (addAnother: boolean) => {
    const newErrors: typeof errors = {};
    const parsed = Number(amountStr.replace(/,/g, '').trim());
    if (!amountStr.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      newErrors.amount = 'Enter a valid amount greater than 0.';
    }
    if (!date) {
      newErrors.date = 'Please pick a date.';
    }
    if (mode === 'expense' && !categoryId) {
      newErrors.category = 'Choose a category for this expense.';
    }
    if (mode === 'income' && !source.trim()) {
      newErrors.source = 'Enter an income source (for example Salary).';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    const cleanAmount = Math.round(parsed * 100) / 100;

    if (mode === 'income') {
      if (editingIncome) {
        onUpdateIncome({
          ...editingIncome,
          amount: cleanAmount,
          source: source.trim(),
          date,
          recurring,
        });
        setSuccessMsg(`Updated income: ${formatMoney(cleanAmount, currency)} (${source.trim()}).`);
      } else {
        onAddIncome({
          amount: cleanAmount,
          source: source.trim(),
          date,
          recurring,
        });
        setSuccessMsg(`Saved income: ${formatMoney(cleanAmount, currency)} (${source.trim()}).`);
      }
    } else {
      const cat = categoryMap.get(categoryId);
      if (editingExpense) {
        onUpdateExpense({
          ...editingExpense,
          amount: cleanAmount,
          categoryId,
          note: note.trim(),
          date,
          type: cat?.type || 'variable',
          recurring,
        });
        setSuccessMsg(`Updated ${cat?.name || 'expense'}: ${formatMoney(cleanAmount, currency)}.`);
      } else {
        onAddExpense({
          amount: cleanAmount,
          categoryId,
          note: note.trim(),
          date,
          type: cat?.type || 'variable',
          recurring,
        });
        setSuccessMsg(`Saved ${cat?.name || 'expense'}: ${formatMoney(cleanAmount, currency)}.`);
      }
    }

    if (addAnother) {
      setAmountStr('');
      setNote('');
      setEditingIncome(null);
      setEditingExpense(null);
    } else {
      resetForm(true);
    }

    window.setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleStartEdit = (entry: UnifiedEntry) => {
    setErrors({});
    if (entry.kind === 'income') {
      setMode('income');
      setEditingIncome(entry.raw);
      setEditingExpense(null);
      setAmountStr(String(entry.amount));
      setSource(entry.raw.source);
      setDate(entry.date);
      setRecurring(entry.recurring);
    } else {
      setMode('expense');
      setEditingExpense(entry.raw);
      setEditingIncome(null);
      setAmountStr(String(entry.amount));
      setCategoryId(entry.raw.categoryId);
      setNote(entry.raw.note);
      setDate(entry.date);
      setRecurring(entry.recurring);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Unified transaction list for selected month
  const entries = useMemo<UnifiedEntry[]>(() => {
    const incs: UnifiedEntry[] = data.incomes
      .filter((i) => getMonthKeyFromDate(i.date, startDay) === monthKey)
      .map((i) => ({
        kind: 'income',
        id: i.id,
        date: i.date,
        amount: i.amount,
        label: i.source || 'Income',
        note: i.source || '',
        recurring: i.recurring,
        raw: i,
      }));

    const exps: UnifiedEntry[] = data.expenses
      .filter((e) => getMonthKeyFromDate(e.date, startDay) === monthKey)
      .map((e) => ({
        kind: 'expense',
        id: e.id,
        date: e.date,
        amount: e.amount,
        label: categoryMap.get(e.categoryId)?.name || 'Other',
        note: e.note || '',
        recurring: e.recurring,
        categoryId: e.categoryId,
        raw: e,
      }));

    return [...incs, ...exps]
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.raw.createdAt.localeCompare(a.raw.createdAt);
      })
      .filter((entry) => {
        if (filterCat === 'income' && entry.kind !== 'income') return false;
        if (filterCat !== 'all' && filterCat !== 'income') {
          if (entry.kind !== 'expense' || entry.categoryId !== filterCat) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            entry.label.toLowerCase().includes(q) ||
            entry.note.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [data.incomes, data.expenses, startDay, monthKey, categoryMap, filterCat, searchQuery]);

  const isEditing = Boolean(editingIncome || editingExpense);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add / Edit Entry Form */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {isEditing ? `Edit ${mode}` : 'Add entry'}
          </h2>
          {isEditing && (
            <button
              type="button"
              onClick={() => resetForm(true)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Cancel edit
            </button>
          )}
        </div>

        {/* Segmented Toggle: Expense | Income */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1" role="tablist" aria-label="Entry type">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'expense'}
            onClick={() => {
              setMode('expense');
              setErrors({});
            }}
            className={`min-h-[50px] py-1.5 rounded-lg flex flex-col items-center justify-center leading-tight transition-colors ${
              mode === 'expense'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-sm font-semibold">Expense</span>
            <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500 mt-0.5">Money spent</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'income'}
            onClick={() => {
              setMode('income');
              setErrors({});
            }}
            className={`min-h-[50px] py-1.5 rounded-lg flex flex-col items-center justify-center leading-tight transition-colors ${
              mode === 'income'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-sm font-semibold">Income</span>
            <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500 mt-0.5">Money earned</span>
          </button>
        </div>

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 text-xs font-medium text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/60 rounded-lg px-3 py-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Amount Input */}
        <div className="space-y-1.5">
          <label htmlFor="entry-amount" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
            Amount ({currency})
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-semibold text-slate-400 select-none">
              {currency}
            </span>
            <input
              id="entry-amount"
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              placeholder="0"
              className={`w-full min-h-[58px] pl-10 pr-4 py-2 text-2xl font-bold font-mono-num rounded-xl border bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 ${
                errors.amount
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-slate-200 dark:border-slate-700 focus:border-teal-600 dark:focus:border-teal-400'
              }`}
            />
          </div>
          {errors.amount && (
            <p className="text-xs text-red-600 dark:text-red-400">{errors.amount}</p>
          )}
        </div>

        {/* Expense Category Grid OR Income Source */}
        {mode === 'expense' ? (
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Category
            </span>
            <div className="grid grid-cols-4 gap-2">
              {data.categories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryId(cat.id);
                      if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
                    }}
                    className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center ${
                      selected
                        ? 'border-teal-600 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                      style={{ backgroundColor: cat.colour }}
                    >
                      <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[11px] font-medium truncate w-full leading-tight">{cat.name}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 leading-none">
                      {cat.type === 'fixed' ? 'Fixed' : 'Variable'}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="text-xs text-red-600 dark:text-red-400">{errors.category}</p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <label htmlFor="income-source" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Source
            </label>
            <input
              id="income-source"
              type="text"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                if (errors.source) setErrors((prev) => ({ ...prev, source: undefined }));
              }}
              placeholder="Salary, freelance, allowance..."
              className={`w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 ${
                errors.source ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
              }`}
            />
            <div className="flex flex-wrap gap-1.5">
              {INCOME_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSource(preset)}
                  className={`px-2.5 py-1 text-xs rounded-lg border transition-colors ${
                    source === preset
                      ? 'border-teal-600 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 font-medium'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            {errors.source && (
              <p className="text-xs text-red-600 dark:text-red-400">{errors.source}</p>
            )}
          </div>
        )}

        {/* Date & Note */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="entry-date" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Date
            </label>
            <input
              id="entry-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 ${
                errors.date ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
              }`}
            />
            {errors.date && (
              <p className="text-xs text-red-600 dark:text-red-400">{errors.date}</p>
            )}
          </div>

          {mode === 'expense' && (
            <div className="space-y-1.5">
              <label htmlFor="entry-note" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Note (optional)
              </label>
              <input
                id="entry-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Groceries, petrol"
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
              />
            </div>
          )}
        </div>

        {/* Repeats monthly toggle */}
        <label className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer min-h-[54px]">
          <span className="flex items-start gap-2.5">
            <Repeat className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Repeats monthly
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Auto-adds this entry every month (like salary or rent)
              </span>
            </span>
          </span>
          <input
            type="checkbox"
            checked={recurring}
            onChange={(e) => setRecurring(e.target.checked)}
            className="w-4 h-4 accent-teal-600 rounded shrink-0"
          />
        </label>

        {/* Action buttons */}
        <div className="space-y-1.5 pt-1">
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors"
            >
              {isEditing ? 'Save changes' : 'Save'}
            </button>
            {!isEditing && (
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Save and add another
              </button>
            )}
          </div>
          {!isEditing && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Use &ldquo;Save and add another&rdquo; to quickly enter multiple items in a row.
            </p>
          )}
        </div>
      </section>

      {/* Transactions List for Selected Month */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Transactions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatMonthLabel(monthKey)} · {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
            </p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search note or source..."
              aria-label="Search transactions"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            aria-label="Filter transactions by category"
            className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All entries</option>
            <option value="income">Income only</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* List */}
        {entries.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {searchQuery || filterCat !== 'all'
                ? 'No transactions match your current filter.'
                : `No entries logged for ${formatMonthLabel(monthKey)} yet.`}
            </p>
            {(searchQuery || filterCat !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterCat('all');
                }}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry) => {
              const cat = entry.kind === 'expense' ? categoryMap.get(entry.categoryId) : null;
              return (
                <div
                  key={`${entry.kind}_${entry.id}`}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {entry.kind === 'income' ? (
                      <div className="w-9 h-9 rounded-lg bg-teal-600/10 dark:bg-teal-400/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                        <Wallet className="w-4 h-4" />
                      </div>
                    ) : (
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: cat?.colour || '#64748b' }}
                      >
                        <CategoryIcon name={cat?.icon || 'more-horizontal'} className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {entry.kind === 'income' ? entry.label : (entry.note || entry.label)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {entry.kind === 'income' ? 'Income' : entry.label} · {formatDateShort(entry.date)}
                        {entry.recurring ? ' · Repeats monthly' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono-num whitespace-nowrap ${
                        entry.kind === 'income'
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {entry.kind === 'income' ? '+' : ''}
                      {formatMoney(entry.amount, currency)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(entry)}
                        aria-label={`Edit ${entry.label}`}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(entry)}
                        aria-label={`Delete ${entry.label}`}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete entry?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.label} (${formatMoney(deleteTarget.amount, currency)}) from ${formatDateShort(deleteTarget.date)}? You will have 5 seconds to undo.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            if (deleteTarget.kind === 'income') {
              onDeleteIncome(deleteTarget.id);
            } else {
              onDeleteExpense(deleteTarget.id);
            }
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
