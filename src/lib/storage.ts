import { AppData, Category } from '../types';
import { getCurrentMonthKey, makeDateStr, shiftMonthKey } from './calculations';

export const STORAGE_KEY = 'smartspend_v1';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getDefaultCategories(): Category[] {
  const now = new Date().toISOString();
  return [
    { id: 'cat_rent', name: 'Rent', icon: 'home', colour: '#0F766E', type: 'fixed', monthlyBudget: 0, createdAt: now },
    { id: 'cat_food', name: 'Food', icon: 'utensils', colour: '#0284C7', type: 'variable', monthlyBudget: 0, createdAt: now },
    { id: 'cat_transport', name: 'Transport', icon: 'car', colour: '#6366F1', type: 'variable', monthlyBudget: 0, createdAt: now },
    { id: 'cat_shopping', name: 'Shopping', icon: 'shopping-bag', colour: '#D97706', type: 'variable', monthlyBudget: 0, createdAt: now },
    { id: 'cat_bills', name: 'Bills', icon: 'receipt', colour: '#475569', type: 'fixed', monthlyBudget: 0, createdAt: now },
    { id: 'cat_health', name: 'Health', icon: 'heart-pulse', colour: '#059669', type: 'variable', monthlyBudget: 0, createdAt: now },
    { id: 'cat_entertainment', name: 'Entertainment', icon: 'film', colour: '#9333EA', type: 'variable', monthlyBudget: 0, createdAt: now },
    { id: 'cat_other', name: 'Other', icon: 'more-horizontal', colour: '#64748B', type: 'variable', monthlyBudget: 0, createdAt: now },
  ];
}

export function createEmptyData(): AppData {
  return {
    version: 1,
    settings: {
      currency: '₹',
      monthStartDay: 1,
      name: '',
      theme: 'light',
      guidelines: {
        cat_shopping: 10,
        cat_entertainment: 5,
        cat_food: 15,
        cat_transport: 10,
      },
      walkthroughCompleted: false,
    },
    categories: getDefaultCategories(),
    incomes: [],
    expenses: [],
    goals: [],
    suggestionState: [],
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') return createEmptyData();

    const empty = createEmptyData();
    return {
      version: 1,
      settings: {
        ...empty.settings,
        ...(parsed.settings || {}),
        guidelines: {
          ...empty.settings.guidelines,
          ...(parsed.settings?.guidelines || {}),
        },
      },
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : empty.categories,
      incomes: Array.isArray(parsed.incomes) ? parsed.incomes : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      suggestionState: Array.isArray(parsed.suggestionState) ? parsed.suggestionState : [],
    };
  } catch {
    return createEmptyData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Gracefully handle quota or private mode failures
  }
}

export function clearStoredData(): AppData {
  localStorage.removeItem(STORAGE_KEY);
  const fresh = createEmptyData();
  fresh.settings.walkthroughCompleted = true;
  saveData(fresh);
  return fresh;
}

/**
 * Builds the exact 3-month demo dataset specified in the SmartSpend plan:
 * - Income ₹50,000 / month for the 3 most recent months
 * - Month 1 (2 months ago): expenses ₹32,000
 * - Month 2 (last month): expenses ₹30,000 (Rent 10k, Food 7k, Transport 3k, Shopping 5k, Other 5k)
 * - Month 3 (current month): expenses ₹34,000 (Shopping spikes to ₹8,000)
 * - Active sample goal: Royal Enfield Continental GT 650 (Target ₹4,00,000, Saved ₹50,000, ₹10,000/mo)
 */
export function buildDemoData(existingTheme: 'light' | 'dark' = 'light'): AppData {
  const now = new Date().toISOString();
  const currKey = getCurrentMonthKey(1);
  const lastKey = shiftMonthKey(currKey, -1);
  const twoAgoKey = shiftMonthKey(currKey, -2);

  const mk = (key: string, day: number) => {
    const [y, m] = key.split('-').map(Number);
    return makeDateStr(y, m, day);
  };

  const categories = getDefaultCategories();

  return {
    version: 1,
    settings: {
      currency: '₹',
      monthStartDay: 1,
      name: 'Demo User',
      theme: existingTheme,
      guidelines: {
        cat_shopping: 10,
        cat_entertainment: 5,
        cat_food: 15,
        cat_transport: 10,
      },
      walkthroughCompleted: true,
    },
    categories,
    incomes: [
      { id: 'demo_inc_1', date: mk(twoAgoKey, 1), source: 'Salary', amount: 50000, recurring: false, createdAt: now },
      { id: 'demo_inc_2', date: mk(lastKey, 1), source: 'Salary', amount: 50000, recurring: false, createdAt: now },
      { id: 'demo_inc_3', date: mk(currKey, 1), source: 'Salary', amount: 50000, recurring: false, createdAt: now },
    ],
    expenses: [
      // Month 1 (2 months ago) -> total ₹32,000
      { id: 'demo_e1_1', date: mk(twoAgoKey, 2), categoryId: 'cat_rent', amount: 10000, note: 'Monthly rent', type: 'fixed', recurring: false, createdAt: now },
      { id: 'demo_e1_2', date: mk(twoAgoKey, 6), categoryId: 'cat_food', amount: 7000, note: 'Groceries & meals', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e1_3', date: mk(twoAgoKey, 9), categoryId: 'cat_transport', amount: 3000, note: 'Fuel & commute', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e1_4', date: mk(twoAgoKey, 14), categoryId: 'cat_shopping', amount: 5000, note: 'Clothes & essentials', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e1_5', date: mk(twoAgoKey, 18), categoryId: 'cat_bills', amount: 2000, note: 'Electricity & Wi-Fi', type: 'fixed', recurring: false, createdAt: now },
      { id: 'demo_e1_6', date: mk(twoAgoKey, 22), categoryId: 'cat_entertainment', amount: 2000, note: 'Movies & weekend out', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e1_7', date: mk(twoAgoKey, 25), categoryId: 'cat_other', amount: 3000, note: 'Misc household', type: 'variable', recurring: false, createdAt: now },

      // Month 2 (last month) -> total ₹30,000 (exact PDF basic test case!)
      { id: 'demo_e2_1', date: mk(lastKey, 2), categoryId: 'cat_rent', amount: 10000, note: 'Monthly rent', type: 'fixed', recurring: false, createdAt: now },
      { id: 'demo_e2_2', date: mk(lastKey, 7), categoryId: 'cat_food', amount: 7000, note: 'Groceries & meals', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e2_3', date: mk(lastKey, 10), categoryId: 'cat_transport', amount: 3000, note: 'Fuel & metro', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e2_4', date: mk(lastKey, 15), categoryId: 'cat_shopping', amount: 5000, note: 'Online orders', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e2_5', date: mk(lastKey, 21), categoryId: 'cat_other', amount: 5000, note: 'Household & utilities', type: 'variable', recurring: false, createdAt: now },

      // Month 3 (current month) -> total ₹34,000 (Shopping spikes to ₹8,000 -> +60% alert!)
      { id: 'demo_e3_1', date: mk(currKey, 2), categoryId: 'cat_rent', amount: 10000, note: 'Monthly rent', type: 'fixed', recurring: false, createdAt: now },
      { id: 'demo_e3_2', date: mk(currKey, 5), categoryId: 'cat_food', amount: 7000, note: 'Groceries & dining', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e3_3', date: mk(currKey, 8), categoryId: 'cat_transport', amount: 3000, note: 'Fuel & commute', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e3_4', date: mk(currKey, 11), categoryId: 'cat_shopping', amount: 8000, note: 'Sneakers & gadgets', type: 'variable', recurring: false, createdAt: now },
      { id: 'demo_e3_5', date: mk(currKey, 14), categoryId: 'cat_other', amount: 6000, note: 'Bills & misc', type: 'variable', recurring: false, createdAt: now },
    ],
    goals: [
      {
        id: 'demo_goal_gt650',
        name: 'Royal Enfield Continental GT 650',
        icon: 'bike',
        targetAmount: 400000,
        savedSoFar: 50000,
        monthlySaving: 10000,
        monthlyRunningCost: 3000,
        yearlyCosts: 0,
        oneTimeCosts: 0,
        isActive: true,
        createdAt: now,
      },
    ],
    suggestionState: [],
  };
}

export function exportBackupJson(data: AppData): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date();
  const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `smartspend-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupJson(text: string): { ok: true; data: AppData } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'File must contain a valid SmartSpend JSON object.' };
    }
    if (!parsed.settings || !Array.isArray(parsed.categories) || !Array.isArray(parsed.incomes) || !Array.isArray(parsed.expenses) || !Array.isArray(parsed.goals)) {
      return { ok: false, error: 'Backup is missing required sections (settings, categories, incomes, expenses, or goals).' };
    }
    for (const inc of parsed.incomes) {
      if (typeof inc.amount !== 'number' || !Number.isFinite(inc.amount) || inc.amount < 0 || !inc.date) {
        return { ok: false, error: 'Backup contains an invalid income record.' };
      }
    }
    for (const exp of parsed.expenses) {
      if (typeof exp.amount !== 'number' || !Number.isFinite(exp.amount) || exp.amount < 0 || !exp.date || !exp.categoryId) {
        return { ok: false, error: 'Backup contains an invalid expense record.' };
      }
    }
    const empty = createEmptyData();
    return {
      ok: true,
      data: {
        version: 1,
        settings: { ...empty.settings, ...parsed.settings, guidelines: { ...empty.settings.guidelines, ...(parsed.settings.guidelines || {}) } },
        categories: parsed.categories,
        incomes: parsed.incomes,
        expenses: parsed.expenses,
        goals: parsed.goals,
        suggestionState: Array.isArray(parsed.suggestionState) ? parsed.suggestionState : [],
      },
    };
  } catch {
    return { ok: false, error: 'Could not read JSON file. Please pick a valid SmartSpend backup.' };
  }
}
