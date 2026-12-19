export type ExpenseType = 'fixed' | 'variable';
export type ThemeMode = 'light' | 'dark';
export type TabKey = 'dashboard' | 'add' | 'analytics' | 'goals' | 'settings';
export type DateRangeKey = 'this-month' | 'last-3' | 'last-6' | 'this-year';

export type CategoryIconName =
  | 'home'
  | 'utensils'
  | 'car'
  | 'shopping-bag'
  | 'receipt'
  | 'heart-pulse'
  | 'film'
  | 'more-horizontal'
  | 'bike'
  | 'smartphone'
  | 'laptop'
  | 'gamepad-2'
  | 'plane'
  | 'graduation-cap'
  | 'coffee'
  | 'zap'
  | 'shield'
  | 'wallet';

export interface Settings {
  currency: string;
  monthStartDay: number; // 1 to 28
  name: string;
  theme: ThemeMode;
  guidelines: Record<string, number>; // categoryId -> % of income (0-100)
  walkthroughCompleted: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconName;
  colour: string;
  type: ExpenseType;
  monthlyBudget: number; // 0 means no budget set
  createdAt: string;
}

export interface Income {
  id: string;
  date: string; // YYYY-MM-DD
  source: string;
  amount: number;
  recurring: boolean;
  recurringOriginId?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  categoryId: string;
  amount: number;
  note: string;
  type: ExpenseType;
  recurring: boolean;
  recurringOriginId?: string;
  createdAt: string;
}

export type GoalIconName = 'bike' | 'phone' | 'laptop' | 'house' | 'vacation' | 'gaming' | 'other';

export interface Goal {
  id: string;
  name: string;
  icon: GoalIconName;
  targetAmount: number;
  savedSoFar: number;
  monthlySaving: number;
  targetDate?: string; // YYYY-MM-DD
  monthlyRunningCost?: number;
  yearlyCosts?: number;
  oneTimeCosts?: number;
  isActive: boolean;
  createdAt: string;
}

export interface SuggestionState {
  id: string;
  categoryId: string;
  status: 'accepted' | 'dismissed';
  until: string; // YYYY-MM-DD
  createdAt: string;
}

export interface AppData {
  version: number;
  settings: Settings;
  categories: Category[];
  incomes: Income[];
  expenses: Expense[];
  goals: Goal[];
  suggestionState: SuggestionState[];
}

export interface PurchasePlanInputs {
  name: string;
  itemType: 'Vehicle' | 'Phone' | 'Laptop' | 'Gaming PC' | 'House' | 'Vacation' | 'Other';
  price: number;
  currentSavings: number;
  monthlySaving: number;
  monthlyRunningCost: number;
  yearlyCosts: number;
  oneTimeCosts: number;
  years: number;
  useEmi: boolean;
  downPayment: number;
  annualInterestRate: number;
  tenureMonths: number;
  whatIfExtra: number;
}
