import {
  AppData,
  Category,
  Expense,
  Goal,
  PurchasePlanInputs,
} from '../types';

// --- Date helpers (strictly local calendar YYYY-MM-DD, zero UTC shifts) ---

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseDateStr(dateStr: string): { y: number; m: number; d: number } {
  const parts = (dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  }
  return { y: parts[0], m: parts[1], d: parts[2] };
}

export function daysInCalendarMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate();
}

export function makeDateStr(y: number, m: number, d: number): string {
  let ny = y;
  let nm = m;
  while (nm < 1) {
    nm += 12;
    ny -= 1;
  }
  while (nm > 12) {
    nm -= 12;
    ny += 1;
  }
  const maxD = daysInCalendarMonth(ny, nm);
  const nd = Math.min(Math.max(1, d), maxD);
  return `${ny}-${pad2(nm)}-${pad2(nd)}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const total = (y * 12 + (m - 1)) + delta;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${pad2(nm)}`;
}

export function getMonthKeyFromDate(dateStr: string, monthStartDay = 1): string {
  const { y, m, d } = parseDateStr(dateStr);
  const safeStart = Math.min(Math.max(1, Math.floor(monthStartDay)), 28);
  if (safeStart === 1) {
    return `${y}-${pad2(m)}`;
  }
  // If date is on or after monthStartDay, it belongs to the next billing month key
  const key = `${y}-${pad2(m)}`;
  return d >= safeStart ? shiftMonthKey(key, 1) : key;
}

export function getCurrentMonthKey(monthStartDay = 1): string {
  return getMonthKeyFromDate(getTodayStr(), monthStartDay);
}

export function getMonthBounds(monthKey: string, monthStartDay = 1): { start: string; end: string } {
  const [y, m] = monthKey.split('-').map(Number);
  const safeStart = Math.min(Math.max(1, Math.floor(monthStartDay)), 28);
  if (safeStart === 1) {
    const last = daysInCalendarMonth(y, m);
    return {
      start: `${y}-${pad2(m)}-01`,
      end: `${y}-${pad2(m)}-${pad2(last)}`,
    };
  }
  const prevKey = shiftMonthKey(monthKey, -1);
  const [py, pm] = prevKey.split('-').map(Number);
  return {
    start: makeDateStr(py, pm, safeStart),
    end: makeDateStr(y, m, safeStart - 1),
  };
}

export function diffDaysInclusive(startStr: string, endStr: string): number {
  const a = parseDateStr(startStr);
  const b = parseDateStr(endStr);
  const t1 = new Date(a.y, a.m - 1, a.d).getTime();
  const t2 = new Date(b.y, b.m - 1, b.d).getTime();
  return Math.floor((t2 - t1) / 86400000) + 1;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const { y, m, d } = parseDateStr(dateStr);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function addMonthsToDateStr(dateStr: string, months: number): string {
  const { y, m, d } = parseDateStr(dateStr);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return makeDateStr(ny, nm, d);
}

export function formatMonthLabel(monthKey: string, style: 'long' | 'short' = 'long'): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-IN', {
    month: style,
    year: style === 'long' ? 'numeric' : '2-digit',
  });
}

export function formatDateShort(dateStr: string): string {
  const { y, m, d } = parseDateStr(dateStr);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthYearFromDate(dateStr: string): string {
  const { y, m, d } = parseDateStr(dateStr);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

export function diffMonthsApprox(fromDateStr: string, toDateStr: string): number {
  const a = parseDateStr(fromDateStr);
  const b = parseDateStr(toDateStr);
  const months = (b.y - a.y) * 12 + (b.m - a.m);
  const dayAdjust = b.d < a.d ? -1 : 0;
  return Math.max(0, months + dayAdjust + (months === 0 && b.d > a.d ? 1 : 0));
}

// --- Currency formatting (Indian grouping en-IN) ---

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(amount: number, currency = '₹', showDecimals = false): string {
  if (!Number.isFinite(amount)) return `${currency}0`;
  const abs = Math.abs(amount);
  const formatted = showDecimals || (abs % 1 !== 0 && abs < 100000)
    ? inrDecimalFormatter.format(Math.round(abs * 100) / 100)
    : inrFormatter.format(Math.round(abs));
  return amount < 0 ? `-${currency}${formatted}` : `${currency}${formatted}`;
}

export function formatCompactINR(amount: number, currency = '₹'): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}${currency}${(abs / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (abs >= 100000) return `${sign}${currency}${(abs / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (abs >= 1000) return `${sign}${currency}${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}${currency}${Math.round(abs)}`;
}

// --- Recurring item auto-generation ---

export function ensureRecurringForMonth(data: AppData, monthKey: string): AppData {
  const startDay = data.settings.monthStartDay || 1;
  const bounds = getMonthBounds(monthKey, startDay);
  const { y, m } = parseDateStr(`${monthKey}-01`);

  let changed = false;
  const newIncomes = [...data.incomes];
  const newExpenses = [...data.expenses];

  // Collect recurring templates (original items without recurringOriginId)
  const incomeTemplates = data.incomes.filter((i) => i.recurring && !i.recurringOriginId);
  for (const tpl of incomeTemplates) {
    // Only project forward from the template's creation month
    const tplMonthKey = getMonthKeyFromDate(tpl.date, startDay);
    if (monthKey <= tplMonthKey) continue;

    const alreadyExists = newIncomes.some(
      (i) =>
        getMonthKeyFromDate(i.date, startDay) === monthKey &&
        (i.recurringOriginId === tpl.id || i.id === tpl.id)
    );
    if (!alreadyExists) {
      const tplDay = parseDateStr(tpl.date).d;
      let targetDate = makeDateStr(y, m, tplDay);
      if (targetDate < bounds.start) targetDate = bounds.start;
      if (targetDate > bounds.end) targetDate = bounds.end;

      newIncomes.push({
        id: `inc_rec_${tpl.id}_${monthKey}`,
        date: targetDate,
        source: tpl.source,
        amount: tpl.amount,
        recurring: true,
        recurringOriginId: tpl.id,
        createdAt: new Date().toISOString(),
      });
      changed = true;
    }
  }

  const expenseTemplates = data.expenses.filter((e) => e.recurring && !e.recurringOriginId);
  for (const tpl of expenseTemplates) {
    const tplMonthKey = getMonthKeyFromDate(tpl.date, startDay);
    if (monthKey <= tplMonthKey) continue;

    const alreadyExists = newExpenses.some(
      (e) =>
        getMonthKeyFromDate(e.date, startDay) === monthKey &&
        (e.recurringOriginId === tpl.id || e.id === tpl.id)
    );
    if (!alreadyExists) {
      const tplDay = parseDateStr(tpl.date).d;
      let targetDate = makeDateStr(y, m, tplDay);
      if (targetDate < bounds.start) targetDate = bounds.start;
      if (targetDate > bounds.end) targetDate = bounds.end;

      newExpenses.push({
        id: `exp_rec_${tpl.id}_${monthKey}`,
        date: targetDate,
        categoryId: tpl.categoryId,
        amount: tpl.amount,
        note: tpl.note,
        type: tpl.type,
        recurring: true,
        recurringOriginId: tpl.id,
        createdAt: new Date().toISOString(),
      });
      changed = true;
    }
  }

  if (!changed) return data;
  return {
    ...data,
    incomes: newIncomes,
    expenses: newExpenses,
  };
}

// --- Core pure calculation functions ---

export interface MonthTotals {
  income: number;
  expenses: number;
  saved: number;
  savingsRate: number | null; // null when income is 0
  fixedTotal: number;
  variableTotal: number;
  isInProgress: boolean;
  daysPassed: number;
  daysInMonth: number;
  projectedSpend: number;
  entryCount: number;
}

export function getMonthTotals(data: AppData, monthKey: string): MonthTotals {
  const startDay = data.settings.monthStartDay || 1;
  const monthIncomes = data.incomes.filter((i) => getMonthKeyFromDate(i.date, startDay) === monthKey);
  const monthExpenses = data.expenses.filter((e) => getMonthKeyFromDate(e.date, startDay) === monthKey);

  const income = monthIncomes.reduce((acc, i) => acc + i.amount, 0);
  const expenses = monthExpenses.reduce((acc, e) => acc + e.amount, 0);
  const fixedTotal = monthExpenses.filter((e) => e.type === 'fixed').reduce((acc, e) => acc + e.amount, 0);
  const variableTotal = monthExpenses.filter((e) => e.type === 'variable').reduce((acc, e) => acc + e.amount, 0);

  const saved = income - expenses;
  const savingsRate = income > 0 ? (saved / income) * 100 : null;

  const bounds = getMonthBounds(monthKey, startDay);
  const todayStr = getTodayStr();
  const daysInMonth = Math.max(1, diffDaysInclusive(bounds.start, bounds.end));
  const isInProgress = todayStr >= bounds.start && todayStr <= bounds.end;
  const daysPassed = isInProgress
    ? Math.min(daysInMonth, Math.max(1, diffDaysInclusive(bounds.start, todayStr)))
    : daysInMonth;
  const projectedSpend = isInProgress && daysPassed > 0
    ? (variableTotal / daysPassed) * daysInMonth + fixedTotal
    : expenses;

  return {
    income,
    expenses,
    saved,
    savingsRate,
    fixedTotal,
    variableTotal,
    isInProgress,
    daysPassed,
    daysInMonth,
    projectedSpend,
    entryCount: monthIncomes.length + monthExpenses.length,
  };
}

export interface CategoryTotalRow {
  category: Category;
  amount: number;
  pctOfExpenses: number;
  pctOfIncome: number | null;
  budget: number;
  budgetPct: number | null;
  budgetStatus: 'none' | 'ok' | 'warn' | 'exceeded';
  exceededBy: number;
  entries: Expense[];
}

export function getCategoryTotals(data: AppData, monthKey: string): CategoryTotalRow[] {
  const startDay = data.settings.monthStartDay || 1;
  const monthExpenses = data.expenses.filter((e) => getMonthKeyFromDate(e.date, startDay) === monthKey);
  const { income, expenses: totalExpenses } = getMonthTotals(data, monthKey);

  const byCat = new Map<string, Expense[]>();
  for (const e of monthExpenses) {
    const arr = byCat.get(e.categoryId) || [];
    arr.push(e);
    byCat.set(e.categoryId, arr);
  }

  return data.categories
    .map((category) => {
      const entries = (byCat.get(category.id) || []).sort((a, b) => b.date.localeCompare(a.date));
      const amount = entries.reduce((sum, e) => sum + e.amount, 0);
      const pctOfExpenses = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
      const pctOfIncome = income > 0 ? (amount / income) * 100 : null;
      const budget = category.monthlyBudget || 0;

      let budgetPct: number | null = null;
      let budgetStatus: CategoryTotalRow['budgetStatus'] = 'none';
      let exceededBy = 0;

      if (budget > 0) {
        budgetPct = (amount / budget) * 100;
        if (amount > budget) {
          budgetStatus = 'exceeded';
          exceededBy = amount - budget;
        } else if (budgetPct >= 80) {
          budgetStatus = 'warn';
        } else {
          budgetStatus = 'ok';
        }
      }

      return {
        category,
        amount,
        pctOfExpenses,
        pctOfIncome,
        budget,
        budgetPct,
        budgetStatus,
        exceededBy,
        entries,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export interface SavingsHistoryPoint {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  saved: number;
}

export function getSavingsHistory(data: AppData, anchorMonthKey: string, n = 6): SavingsHistoryPoint[] {
  const points: SavingsHistoryPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = shiftMonthKey(anchorMonthKey, -i);
    const totals = getMonthTotals(data, key);
    points.push({
      monthKey: key,
      label: formatMonthLabel(key, 'short'),
      income: totals.income,
      expenses: totals.expenses,
      saved: totals.saved,
    });
  }
  return points;
}

export interface ComparisonRow {
  id: string;
  label: string;
  kind: 'income' | 'expenses' | 'saved' | 'category';
  colour?: string;
  type?: 'fixed' | 'variable';
  thisMonth: number;
  lastMonth: number;
  change: number;
  changePct: number | 'New' | null; // null when both are 0
}

export function getMonthComparison(data: AppData, monthKey: string): ComparisonRow[] {
  const lastKey = shiftMonthKey(monthKey, -1);
  const curr = getMonthTotals(data, monthKey);
  const prev = getMonthTotals(data, lastKey);

  const calcPct = (t: number, l: number): number | 'New' | null => {
    if (l === 0) return t > 0 ? 'New' : null;
    if (l < 0) return ((t - l) / Math.abs(l)) * 100;
    return ((t - l) / l) * 100;
  };

  const rows: ComparisonRow[] = [
    {
      id: 'summary_income',
      label: 'Total income',
      kind: 'income',
      thisMonth: curr.income,
      lastMonth: prev.income,
      change: curr.income - prev.income,
      changePct: calcPct(curr.income, prev.income),
    },
    {
      id: 'summary_expenses',
      label: 'Total expenses',
      kind: 'expenses',
      thisMonth: curr.expenses,
      lastMonth: prev.expenses,
      change: curr.expenses - prev.expenses,
      changePct: calcPct(curr.expenses, prev.expenses),
    },
    {
      id: 'summary_saved',
      label: 'Saved',
      kind: 'saved',
      thisMonth: curr.saved,
      lastMonth: prev.saved,
      change: curr.saved - prev.saved,
      changePct: calcPct(curr.saved, prev.saved),
    },
  ];

  const currCats = new Map(getCategoryTotals(data, monthKey).map((c) => [c.category.id, c.amount]));
  const prevCats = new Map(getCategoryTotals(data, lastKey).map((c) => [c.category.id, c.amount]));

  for (const cat of data.categories) {
    const t = currCats.get(cat.id) || 0;
    const l = prevCats.get(cat.id) || 0;
    rows.push({
      id: cat.id,
      label: cat.name,
      kind: 'category',
      colour: cat.colour,
      type: cat.type,
      thisMonth: t,
      lastMonth: l,
      change: t - l,
      changePct: calcPct(t, l),
    });
  }

  return rows;
}

export interface UnusualAlert {
  category: Category;
  thisMonth: number;
  usual: number;
  extraAmount: number;
  pctAbove: number;
  comparedMonths: number;
  message: string;
}

export function getUnusualSpendingAlerts(data: AppData, monthKey: string): UnusualAlert[] {
  const startDay = data.settings.monthStartDay || 1;
  const currency = data.settings.currency || '₹';

  // Find which of the previous 3 months have ANY expense data
  const prevKeysWithData: string[] = [];
  for (let i = 1; i <= 3; i++) {
    const pk = shiftMonthKey(monthKey, -i);
    const hasData = data.expenses.some((e) => getMonthKeyFromDate(e.date, startDay) === pk);
    if (hasData) prevKeysWithData.push(pk);
  }
  if (prevKeysWithData.length === 0) return [];

  // Per PDF rule: if fewer than 3 previous months have data, compare against last month only if it exists
  const activePrevKeys = prevKeysWithData.length >= 3
    ? prevKeysWithData
    : [shiftMonthKey(monthKey, -1)].filter((pk) =>
        data.expenses.some((e) => getMonthKeyFromDate(e.date, startDay) === pk)
      );

  if (activePrevKeys.length === 0) return [];

  const currTotals = new Map(getCategoryTotals(data, monthKey).map((r) => [r.category.id, r.amount]));
  const prevTotalsMaps = activePrevKeys.map(
    (pk) => new Map(getCategoryTotals(data, pk).map((r) => [r.category.id, r.amount]))
  );

  const alerts: UnusualAlert[] = [];
  for (const cat of data.categories) {
    if (cat.type !== 'variable') continue;
    const thisMonth = currTotals.get(cat.id) || 0;
    if (thisMonth <= 0) continue;

    const sumPrev = prevTotalsMaps.reduce((s, m) => s + (m.get(cat.id) || 0), 0);
    const usual = sumPrev / activePrevKeys.length;
    if (usual <= 0) continue;

    const extraAmount = thisMonth - usual;
    const pctAbove = (extraAmount / usual) * 100;

    if (pctAbove > 25 && extraAmount >= 500) {
      alerts.push({
        category: cat,
        thisMonth,
        usual,
        extraAmount,
        pctAbove,
        comparedMonths: activePrevKeys.length,
        message: `${cat.name} is ${formatMoney(extraAmount, currency)} (${Math.round(pctAbove)}%) higher than your usual.`,
      });
    }
  }

  return alerts.sort((a, b) => b.extraAmount - a.extraAmount);
}

export interface SmartSuggestion {
  id: string;
  category: Category;
  reason: string;
  currentAmount: number;
  suggestedAmount: number;
  minAllowed: number;
  monthlySaving: number;
  yearlySaving: number;
  activeGoalName: string | null;
  monthsSooner: number;
  reductionPct: number;
}

export function getSmartSuggestions(
  data: AppData,
  monthKey: string,
  customReductionMap?: Record<string, number>
): { suggestions: SmartSuggestion[]; savingWellNote: boolean } {
  const startDay = data.settings.monthStartDay || 1;
  const todayStr = getTodayStr();
  const { income, savingsRate } = getMonthTotals(data, monthKey);
  const currRows = getCategoryTotals(data, monthKey);
  const lastKey = shiftMonthKey(monthKey, -1);
  const lastMap = new Map(getCategoryTotals(data, lastKey).map((r) => [r.category.id, r.amount]));

  // Get previous 3 months amounts for floor calculation
  const prev3Keys = [1, 2, 3].map((i) => shiftMonthKey(monthKey, -i));
  const prev3Maps = prev3Keys
    .filter((k) => data.expenses.some((e) => getMonthKeyFromDate(e.date, startDay) === k))
    .map((k) => new Map(getCategoryTotals(data, k).map((r) => [r.category.id, r.amount])));

  const activeGoal = data.goals.find((g) => g.isActive && g.savedSoFar < g.targetAmount) || null;
  const activeGoalRemaining = activeGoal ? Math.max(0, activeGoal.targetAmount - activeGoal.savedSoFar) : 0;

  // Check dismissed items
  const dismissedIds = new Set(
    data.suggestionState
      .filter((s) => s.status === 'dismissed' && todayStr <= s.until)
      .map((s) => s.categoryId)
  );

  const suggestions: SmartSuggestion[] = [];

  for (const row of currRows) {
    const cat = row.category;
    // Rule 1: Only consider variable categories
    if (cat.type !== 'variable') continue;
    if (row.amount < 500) continue;
    if (dismissedIds.has(cat.id)) continue;

    // Never call health spending bad or overly aggressive on essentials
    const lastAmt = lastMap.get(cat.id) || 0;
    const guidelinePct = data.settings.guidelines[cat.id];
    const shareOfIncome = income > 0 ? (row.amount / income) * 100 : 0;

    const reasons: string[] = [];
    if (cat.monthlyBudget > 0 && row.amount > cat.monthlyBudget) {
      reasons.push(`Over your ${formatMoney(cat.monthlyBudget, data.settings.currency)} budget`);
    }
    if (lastAmt > 0 && row.amount > lastAmt * 1.25 && row.amount - lastAmt >= 500) {
      const pct = Math.round(((row.amount - lastAmt) / lastAmt) * 100);
      reasons.push(`Up ${pct}% from last month`);
    }
    if (guidelinePct !== undefined && guidelinePct > 0 && income > 0 && shareOfIncome > guidelinePct) {
      reasons.push(`${Math.round(shareOfIncome)}% of income (guideline ${guidelinePct}%)`);
    }

    if (reasons.length === 0) continue;

    // Floor: lowest amount spent in previous 3 months (if non-zero history exists)
    const prevPositive = prev3Maps
      .map((m) => m.get(cat.id) || 0)
      .filter((v) => v > 0);
    const threeMonthMin = prevPositive.length > 0 ? Math.min(...prevPositive) : 0;

    // Default 20% reduction (user can adjust between 10% and 30%)
    const reductionPct = customReductionMap?.[cat.id] ?? 20;
    const rawSuggested = row.amount * (1 - reductionPct / 100);
    const minAllowed = threeMonthMin > 0 && threeMonthMin < row.amount ? threeMonthMin : 0;
    const clamped = Math.max(minAllowed, rawSuggested);
    const suggestedAmount = Math.round(clamped / 100) * 100;

    const monthlySaving = Math.max(0, row.amount - suggestedAmount);
    if (monthlySaving < 100) continue;

    const yearlySaving = monthlySaving * 12;

    let monthsSooner = 0;
    if (activeGoal && activeGoal.monthlySaving > 0 && activeGoalRemaining > 0) {
      const before = Math.ceil(activeGoalRemaining / activeGoal.monthlySaving);
      const after = Math.ceil(activeGoalRemaining / (activeGoal.monthlySaving + monthlySaving));
      monthsSooner = Math.max(0, before - after);
    }

    suggestions.push({
      id: `sug_${cat.id}_${monthKey}`,
      category: cat,
      reason: reasons[0],
      currentAmount: row.amount,
      suggestedAmount,
      minAllowed,
      monthlySaving,
      yearlySaving,
      activeGoalName: activeGoal ? activeGoal.name : null,
      monthsSooner,
      reductionPct,
    });
  }

  suggestions.sort((a, b) => b.monthlySaving - a.monthlySaving);

  return {
    suggestions,
    savingWellNote: savingsRate !== null && savingsRate > 30,
  };
}

// --- Goals calculations ---

export interface GoalMetrics {
  remaining: number;
  progressPct: number;
  isComplete: boolean;
  monthsNeeded: number | null;
  completionDate: string | null;
  requiredMonthlyForTargetDate: number | null;
  monthsUntilTargetDate: number | null;
}

export function calculateGoalMetrics(goal: Goal, todayStr = getTodayStr()): GoalMetrics {
  const remaining = Math.max(0, goal.targetAmount - goal.savedSoFar);
  const progressPct = goal.targetAmount > 0 ? Math.min(100, (goal.savedSoFar / goal.targetAmount) * 100) : 0;
  const isComplete = goal.targetAmount > 0 && goal.savedSoFar >= goal.targetAmount;

  let monthsNeeded: number | null = null;
  let completionDate: string | null = null;
  if (isComplete) {
    monthsNeeded = 0;
    completionDate = todayStr;
  } else if (goal.monthlySaving > 0) {
    monthsNeeded = Math.ceil(remaining / goal.monthlySaving);
    completionDate = addMonthsToDateStr(todayStr, monthsNeeded);
  }

  let requiredMonthlyForTargetDate: number | null = null;
  let monthsUntilTargetDate: number | null = null;
  if (goal.targetDate && !isComplete) {
    const monthsLeft = diffMonthsApprox(todayStr, goal.targetDate);
    monthsUntilTargetDate = monthsLeft;
    if (monthsLeft > 0) {
      requiredMonthlyForTargetDate = Math.ceil(remaining / monthsLeft);
    } else {
      requiredMonthlyForTargetDate = remaining;
    }
  }

  return {
    remaining,
    progressPct,
    isComplete,
    monthsNeeded,
    completionDate,
    requiredMonthlyForTargetDate,
    monthsUntilTargetDate,
  };
}

// --- Purchase Planner & True Cost of Ownership ---

export interface PurchasePlanResult {
  remainingTarget: number;
  monthsToBuy: number | null;
  purchaseDate: string | null;
  monthlyCostOfOwnership: number;
  trueCostOfOwnership: number;
  totalRunningOverYears: number;
  affordabilityPct: number | null;
  affordabilityStatus: 'unknown' | 'comfortable' | 'care' | 'risky';
  affordabilityMessage: string;
  whatIfMonthsToBuy: number | null;
  whatIfPurchaseDate: string | null;
  whatIfMonthsSaved: number;
  emiLoanAmount: number;
  emiMonthly: number;
  emiTotalInterest: number;
  emiTotalPaid: number;
  yearlyBreakdown: Array<{
    year: string;
    purchaseCost: number;
    runningCost: number;
    cumulative: number;
  }>;
}

export function calculatePurchasePlan(
  inputs: PurchasePlanInputs,
  monthlyIncome: number,
  todayStr = getTodayStr()
): PurchasePlanResult {
  const price = Math.max(0, inputs.price || 0);
  const oneTime = Math.max(0, inputs.oneTimeCosts || 0);
  const savings = Math.max(0, inputs.currentSavings || 0);
  const monthlySaving = Math.max(0, inputs.monthlySaving || 0);
  const running = Math.max(0, inputs.monthlyRunningCost || 0);
  const yearly = Math.max(0, inputs.yearlyCosts || 0);
  const years = Math.min(20, Math.max(1, Math.round(inputs.years || 5)));

  const remainingTarget = Math.max(0, price + oneTime - savings);
  const monthsToBuy = remainingTarget === 0
    ? 0
    : monthlySaving > 0
      ? Math.ceil(remainingTarget / monthlySaving)
      : null;
  const purchaseDate = monthsToBuy !== null ? addMonthsToDateStr(todayStr, monthsToBuy) : null;

  const monthlyCostOfOwnership = running + yearly / 12;
  const totalRunningOverYears = monthlyCostOfOwnership * 12 * years;
  const trueCostOfOwnership = price + oneTime + totalRunningOverYears;

  // Affordability check against monthly income
  let affordabilityPct: number | null = null;
  let affordabilityStatus: PurchasePlanResult['affordabilityStatus'] = 'unknown';
  let affordabilityMessage = 'Add monthly income in the app to check how comfortable the running cost feels.';

  if (monthlyIncome > 0) {
    affordabilityPct = (monthlyCostOfOwnership / monthlyIncome) * 100;
    if (affordabilityPct < 10) {
      affordabilityStatus = 'comfortable';
      affordabilityMessage = `Running costs take ${affordabilityPct.toFixed(1)}% of your monthly income, leaving comfortable breathing room.`;
    } else if (affordabilityPct <= 20) {
      affordabilityStatus = 'care';
      affordabilityMessage = `Running costs take ${affordabilityPct.toFixed(1)}% of your monthly income. Plan carefully so other bills stay easy.`;
    } else {
      affordabilityStatus = 'risky';
      affordabilityMessage = `Running costs take ${affordabilityPct.toFixed(1)}% of your monthly income, which could stretch your monthly budget.`;
    }
  }

  // What-if slider
  const boostedSaving = monthlySaving + Math.max(0, inputs.whatIfExtra || 0);
  const whatIfMonthsToBuy = remainingTarget === 0
    ? 0
    : boostedSaving > 0
      ? Math.ceil(remainingTarget / boostedSaving)
      : null;
  const whatIfPurchaseDate = whatIfMonthsToBuy !== null ? addMonthsToDateStr(todayStr, whatIfMonthsToBuy) : null;
  const whatIfMonthsSaved = monthsToBuy !== null && whatIfMonthsToBuy !== null
    ? Math.max(0, monthsToBuy - whatIfMonthsToBuy)
    : 0;

  // EMI calculation: P * r * (1+r)^n / ((1+r)^n - 1)
  const downPayment = Math.min(price + oneTime, Math.max(0, inputs.downPayment || 0));
  const emiLoanAmount = Math.max(0, price + oneTime - downPayment);
  const n = Math.max(0, Math.round(inputs.tenureMonths || 0));
  const r = Math.max(0, inputs.annualInterestRate || 0) / 12 / 100;

  let emiMonthly = 0;
  if (emiLoanAmount > 0 && n > 0) {
    if (r === 0) {
      emiMonthly = emiLoanAmount / n;
    } else {
      const factor = Math.pow(1 + r, n);
      emiMonthly = (emiLoanAmount * r * factor) / (factor - 1);
    }
  }
  const emiTotalPaid = emiMonthly * n;
  const emiTotalInterest = Math.max(0, emiTotalPaid - emiLoanAmount);

  // Yearly stacked bar breakdown
  const yearlyBreakdown = Array.from({ length: years }, (_, idx) => {
    const yr = idx + 1;
    const annualRun = Math.round(monthlyCostOfOwnership * 12);
    const purchaseCost = idx === 0 ? Math.round(price + oneTime) : 0;
    return {
      year: `Yr ${yr}`,
      purchaseCost,
      runningCost: annualRun,
      cumulative: Math.round(price + oneTime + annualRun * yr),
    };
  });

  return {
    remainingTarget,
    monthsToBuy,
    purchaseDate,
    monthlyCostOfOwnership,
    trueCostOfOwnership,
    totalRunningOverYears,
    affordabilityPct,
    affordabilityStatus,
    affordabilityMessage,
    whatIfMonthsToBuy,
    whatIfPurchaseDate,
    whatIfMonthsSaved,
    emiLoanAmount,
    emiMonthly,
    emiTotalInterest,
    emiTotalPaid,
    yearlyBreakdown,
  };
}

// --- Multi-month range helper for Analytics ---

export function getRangeTotals(
  data: AppData,
  anchorMonthKey: string,
  range: 'this-month' | 'last-3' | 'last-6' | 'this-year'
): { income: number; expenses: number; saved: number; savingsRate: number | null; monthKeys: string[]; categorySums: Map<string, number> } {
  const startDay = data.settings.monthStartDay || 1;
  let monthKeys: string[] = [];

  if (range === 'this-month') {
    monthKeys = [anchorMonthKey];
  } else if (range === 'last-3') {
    monthKeys = [2, 1, 0].map((i) => shiftMonthKey(anchorMonthKey, -i));
  } else if (range === 'last-6') {
    monthKeys = [5, 4, 3, 2, 1, 0].map((i) => shiftMonthKey(anchorMonthKey, -i));
  } else {
    const yr = anchorMonthKey.split('-')[0];
    const currentM = Number(anchorMonthKey.split('-')[1]);
    for (let m = 1; m <= currentM; m++) {
      monthKeys.push(`${yr}-${pad2(m)}`);
    }
  }

  const keySet = new Set(monthKeys);
  const income = data.incomes
    .filter((i) => keySet.has(getMonthKeyFromDate(i.date, startDay)))
    .reduce((s, i) => s + i.amount, 0);

  const categorySums = new Map<string, number>();
  let expenses = 0;
  for (const e of data.expenses) {
    if (keySet.has(getMonthKeyFromDate(e.date, startDay))) {
      expenses += e.amount;
      categorySums.set(e.categoryId, (categorySums.get(e.categoryId) || 0) + e.amount);
    }
  }

  const saved = income - expenses;
  const savingsRate = income > 0 ? (saved / income) * 100 : null;

  return { income, expenses, saved, savingsRate, monthKeys, categorySums };
}
