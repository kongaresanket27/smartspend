import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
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
import { AppData, Goal, GoalIconName, PurchasePlanInputs } from '../types';
import {
  calculateGoalMetrics,
  calculatePurchasePlan,
  formatCompactINR,
  formatMoney,
  formatMonthYearFromDate,
  getMonthTotals,
} from '../lib/calculations';
import { GoalIcon } from './CategoryIcon';
import { ConfirmModal } from './ConfirmModal';

interface GoalsViewProps {
  data: AppData;
  monthKey: string;
  onAddGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onSetActiveGoal: (id: string) => void;
  onAddSavingsToGoal: (id: string, amount: number) => void;
}

const GOAL_ICON_OPTIONS: Array<{ value: GoalIconName; label: string }> = [
  { value: 'bike', label: 'Bike' },
  { value: 'phone', label: 'Phone' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'gaming', label: 'Gaming' },
  { value: 'house', label: 'House' },
  { value: 'vacation', label: 'Vacation' },
  { value: 'other', label: 'Other' },
];

const ProgressRing: React.FC<{ pct: number; isComplete: boolean }> = ({ pct, isComplete }) => {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, pct));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-slate-100 dark:text-slate-800"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={
            isComplete
              ? 'text-emerald-600 dark:text-emerald-400 transition-all duration-300'
              : 'text-teal-600 dark:text-teal-400 transition-all duration-300'
          }
        />
      </svg>
      <span className="absolute text-xs font-bold font-mono-num text-slate-900 dark:text-slate-100">
        {Math.round(clamped)}%
      </span>
    </div>
  );
};

export const GoalsView: React.FC<GoalsViewProps> = ({
  data,
  monthKey,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onSetActiveGoal,
  onAddSavingsToGoal,
}) => {
  const currency = data.settings.currency || '₹';
  const isDark = data.settings.theme === 'dark';
  const monthTotals = useMemo(() => getMonthTotals(data, monthKey), [data, monthKey]);

  const [subTab, setSubTab] = useState<'goals' | 'planner'>('goals');

  // --- Goal Modal state ---
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [gName, setGName] = useState('');
  const [gIcon, setGIcon] = useState<GoalIconName>('bike');
  const [gTarget, setGTarget] = useState('');
  const [gSaved, setGSaved] = useState('0');
  const [gMonthly, setGMonthly] = useState('');
  const [gTargetDate, setGTargetDate] = useState('');
  const [gError, setGError] = useState<string | null>(null);

  // Add savings quick prompt modal
  const [addingToGoal, setAddingToGoal] = useState<Goal | null>(null);
  const [addAmountStr, setAddAmountStr] = useState('');
  const [deleteGoalTarget, setDeleteGoalTarget] = useState<Goal | null>(null);

  // --- Purchase Planner state (pre-filled with GT 650 illustrative example!) ---
  const [plan, setPlan] = useState<PurchasePlanInputs>({
    name: 'Royal Enfield Continental GT 650',
    itemType: 'Vehicle',
    price: 400000,
    currentSavings: 50000,
    monthlySaving: 10000,
    monthlyRunningCost: 3000,
    yearlyCosts: 0,
    oneTimeCosts: 0,
    years: 5,
    useEmi: false,
    downPayment: 100000,
    annualInterestRate: 9,
    tenureMonths: 36,
    whatIfExtra: 2000,
  });
  const [savedPlanNotice, setSavedPlanNotice] = useState<string | null>(null);

  const planResult = useMemo(
    () => calculatePurchasePlan(plan, monthTotals.income),
    [plan, monthTotals.income]
  );

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGName('');
    setGIcon('bike');
    setGTarget('');
    setGSaved('0');
    setGMonthly('');
    setGTargetDate('');
    setGError(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: Goal) => {
    setEditingGoal(g);
    setGName(g.name);
    setGIcon(g.icon);
    setGTarget(String(g.targetAmount));
    setGSaved(String(g.savedSoFar));
    setGMonthly(String(g.monthlySaving));
    setGTargetDate(g.targetDate || '');
    setGError(null);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = () => {
    const target = Number(gTarget.replace(/,/g, '').trim());
    const saved = Number(gSaved.replace(/,/g, '').trim() || '0');
    const monthly = Number(gMonthly.replace(/,/g, '').trim() || '0');

    if (!gName.trim()) {
      setGError('Enter a name for your goal.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setGError('Target amount must be greater than 0.');
      return;
    }
    if (!Number.isFinite(saved) || saved < 0) {
      setGError('Already saved cannot be negative.');
      return;
    }
    if (!Number.isFinite(monthly) || monthly < 0) {
      setGError('Monthly saving cannot be negative.');
      return;
    }

    if (editingGoal) {
      onUpdateGoal({
        ...editingGoal,
        name: gName.trim(),
        icon: gIcon,
        targetAmount: Math.round(target),
        savedSoFar: Math.round(saved),
        monthlySaving: Math.round(monthly),
        targetDate: gTargetDate || undefined,
      });
    } else {
      onAddGoal({
        name: gName.trim(),
        icon: gIcon,
        targetAmount: Math.round(target),
        savedSoFar: Math.round(saved),
        monthlySaving: Math.round(monthly),
        targetDate: gTargetDate || undefined,
        isActive: data.goals.length === 0,
      });
    }
    setGoalModalOpen(false);
  };

  const handleSavePlanAsGoal = () => {
    const iconMap: Record<PurchasePlanInputs['itemType'], GoalIconName> = {
      Vehicle: 'bike',
      Phone: 'phone',
      Laptop: 'laptop',
      'Gaming PC': 'gaming',
      House: 'house',
      Vacation: 'vacation',
      Other: 'other',
    };
    const totalTarget = Math.max(1, Math.round((plan.price || 0) + (plan.oneTimeCosts || 0)));
    onAddGoal({
      name: plan.name.trim() || 'Planned Purchase',
      icon: iconMap[plan.itemType],
      targetAmount: totalTarget,
      savedSoFar: Math.max(0, Math.round(plan.currentSavings || 0)),
      monthlySaving: Math.max(0, Math.round(plan.monthlySaving || 0)),
      monthlyRunningCost: Math.max(0, Math.round(plan.monthlyRunningCost || 0)),
      yearlyCosts: Math.max(0, Math.round(plan.yearlyCosts || 0)),
      oneTimeCosts: Math.max(0, Math.round(plan.oneTimeCosts || 0)),
      isActive: true,
    });
    setSavedPlanNotice(`Saved "${plan.name.trim() || 'Planned Purchase'}" as your active goal.`);
    window.setTimeout(() => setSavedPlanNotice(null), 4000);
  };

  const updateNum = (field: keyof PurchasePlanInputs, raw: string) => {
    const clean = raw.replace(/,/g, '');
    const num = clean === '' ? 0 : Math.max(0, Number(clean));
    if (Number.isFinite(num)) {
      setPlan((prev) => ({ ...prev, [field]: num }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation: Goals | Purchase Planner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 gap-1"
          role="tablist"
          aria-label="Goals view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'goals'}
            onClick={() => setSubTab('goals')}
            className={`min-h-[48px] px-4 py-1.5 rounded-lg flex flex-col items-center justify-center leading-tight transition-colors whitespace-nowrap ${
              subTab === 'goals'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-sm font-semibold">Goals ({data.goals.length})</span>
            <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500 mt-0.5">
              Track saving targets
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'planner'}
            onClick={() => setSubTab('planner')}
            className={`min-h-[48px] px-4 py-1.5 rounded-lg flex flex-col items-center justify-center leading-tight transition-colors whitespace-nowrap ${
              subTab === 'planner'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-sm font-semibold">Purchase Planner</span>
            <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500 mt-0.5">
              True cost & EMI check
            </span>
          </button>
        </div>

        {subTab === 'goals' && (
          <button
            type="button"
            onClick={openCreateGoal}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create goal
          </button>
        )}
      </div>

      {/* --- TAB 1: SAVINGS GOALS --- */}
      {subTab === 'goals' && (
        <>
          {data.goals.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No savings goals yet
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Create a goal to see how long it will take—or open the Purchase Planner to calculate the true cost of owning a bike, phone, or laptop.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={openCreateGoal}
                  className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white"
                >
                  Create your first goal
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('planner')}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Open Purchase Planner
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.goals.map((goal) => {
                const m = calculateGoalMetrics(goal);
                return (
                  <article
                    key={goal.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-6 flex flex-col justify-between gap-5 ${
                      goal.isActive
                        ? 'border-teal-500/70 dark:border-teal-400/50'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <ProgressRing pct={m.progressPct} isComplete={m.isComplete} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <GoalIcon name={goal.icon} className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                                {goal.name}
                              </h3>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              {goal.isActive ? 'Active goal · ' : ''}
                              {formatMoney(goal.savedSoFar, currency)} saved of {formatMoney(goal.targetAmount, currency)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {m.isComplete ? (
                        <div className="flex items-center gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl px-4 py-3">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Goal reached! You saved the full amount.</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/40 rounded-xl p-3.5 tabular-nums">
                          <div>
                            <p className="text-slate-500 dark:text-slate-400">Remaining</p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              {formatMoney(m.remaining, currency)}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500 dark:text-slate-400">Monthly saving</p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              {formatMoney(goal.monthlySaving, currency)}
                            </p>
                          </div>
                          <div className="col-span-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-slate-600 dark:text-slate-300">
                              {m.monthsNeeded !== null && m.completionDate ? (
                                <>
                                  Est. <strong>{m.monthsNeeded} {m.monthsNeeded === 1 ? 'month' : 'months'}</strong> ({formatMonthYearFromDate(m.completionDate)})
                                </>
                              ) : (
                                'Set a monthly saving to see a date'
                              )}
                            </span>
                            {m.requiredMonthlyForTargetDate !== null && goal.targetDate && (
                              <span className="text-teal-700 dark:text-teal-400 font-medium">
                                Need {formatMoney(m.requiredMonthlyForTargetDate, currency)}/mo by {formatMonthYearFromDate(goal.targetDate)}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setAddingToGoal(goal);
                          setAddAmountStr('');
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add savings
                      </button>

                      <div className="flex items-center gap-1">
                        {!goal.isActive && (
                          <button
                            type="button"
                            onClick={() => onSetActiveGoal(goal.id)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Star className="w-3.5 h-3.5" />
                            Make active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditGoal(goal)}
                          aria-label={`Edit ${goal.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteGoalTarget(goal)}
                          aria-label={`Delete ${goal.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* --- TAB 2: PURCHASE PLANNER (SIGNATURE FEATURE) --- */}
      {subTab === 'planner' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Inputs */}
          <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Purchase Planner
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                See when you can afford it and the true cost of owning it over time
              </p>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="pp-name" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                  Item name
                </label>
                <input
                  id="pp-name"
                  type="text"
                  value={plan.name}
                  onChange={(e) => setPlan((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Royal Enfield Continental GT 650"
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="pp-type" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Item type
                  </label>
                  <select
                    id="pp-type"
                    value={plan.itemType}
                    onChange={(e) =>
                      setPlan((p) => ({ ...p, itemType: e.target.value as PurchasePlanInputs['itemType'] }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Vehicle">Vehicle</option>
                    <option value="Phone">Phone</option>
                    <option value="Laptop">Laptop</option>
                    <option value="Gaming PC">Gaming PC</option>
                    <option value="House">House</option>
                    <option value="Vacation">Vacation</option>
                    <option value="Other">Other</option>
                  </select>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Type of purchase</p>
                </div>

                <div className="space-y-1">
                  <label htmlFor="pp-years" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Years to evaluate
                  </label>
                  <input
                    id="pp-years"
                    type="number"
                    min={1}
                    max={20}
                    value={plan.years}
                    onChange={(e) => updateNum('years', e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">How long you plan to keep it</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="pp-price" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Price ({currency})
                  </label>
                  <input
                    id="pp-price"
                    type="text"
                    inputMode="numeric"
                    value={plan.price}
                    onChange={(e) => updateNum('price', e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Base or on-road price</p>
                </div>
                <div className="space-y-1">
                  <label htmlFor="pp-savings" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Current savings ({currency})
                  </label>
                  <input
                    id="pp-savings"
                    type="text"
                    inputMode="numeric"
                    value={plan.currentSavings}
                    onChange={(e) => updateNum('currentSavings', e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Money already saved for this</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="pp-monthly" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Monthly saving ({currency})
                  </label>
                  <input
                    id="pp-monthly"
                    type="text"
                    inputMode="numeric"
                    value={plan.monthlySaving}
                    onChange={(e) => updateNum('monthlySaving', e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Amount kept aside monthly</p>
                </div>
                <div className="space-y-1">
                  <label htmlFor="pp-running" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Monthly running ({currency})
                  </label>
                  <input
                    id="pp-running"
                    type="text"
                    inputMode="numeric"
                    value={plan.monthlyRunningCost}
                    onChange={(e) => updateNum('monthlyRunningCost', e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Fuel, service, parking, bills</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="pp-yearly" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Yearly costs ({currency})
                  </label>
                  <input
                    id="pp-yearly"
                    type="text"
                    inputMode="numeric"
                    value={plan.yearlyCosts}
                    onChange={(e) => updateNum('yearlyCosts', e.target.value)}
                    placeholder="Insurance, tyres"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Insurance, tyres, renewal</p>
                </div>
                <div className="space-y-1">
                  <label htmlFor="pp-onetime" className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    One-time costs ({currency})
                  </label>
                  <input
                    id="pp-onetime"
                    type="text"
                    inputMode="numeric"
                    value={plan.oneTimeCosts}
                    onChange={(e) => updateNum('oneTimeCosts', e.target.value)}
                    placeholder="Gear, taxes"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Helmet, gear, extra tax</p>
                </div>
              </div>

              {/* EMI Toggle */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex flex-col leading-tight">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      Pay by EMI mode
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      See monthly loan payment, total interest, and total paid
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={plan.useEmi}
                    onChange={(e) => setPlan((p) => ({ ...p, useEmi: e.target.checked }))}
                    className="w-4 h-4 accent-teal-600 rounded shrink-0"
                  />
                </label>

                {plan.useEmi && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <label htmlFor="pp-down" className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                        Down payment
                      </label>
                      <input
                        id="pp-down"
                        type="text"
                        inputMode="numeric"
                        value={plan.downPayment}
                        onChange={(e) => updateNum('downPayment', e.target.value)}
                        className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Paid upfront</p>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="pp-rate" className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                        Interest % / yr
                      </label>
                      <input
                        id="pp-rate"
                        type="number"
                        step="0.1"
                        min={0}
                        max={40}
                        value={plan.annualInterestRate}
                        onChange={(e) => updateNum('annualInterestRate', e.target.value)}
                        className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Yearly loan rate</p>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="pp-tenure" className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                        Months
                      </label>
                      <input
                        id="pp-tenure"
                        type="number"
                        min={1}
                        max={360}
                        value={plan.tenureMonths}
                        onChange={(e) => updateNum('tenureMonths', e.target.value)}
                        className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Loan duration</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={handleSavePlanAsGoal}
                className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors"
              >
                Save as active goal
              </button>
              {savedPlanNotice && (
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400 text-center" role="status">
                  {savedPlanNotice}
                </p>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Prices and costs are your own estimates, not a quotation.
              </p>
            </div>
          </section>

          {/* Right: Live Results */}
          <section className="xl:col-span-7 space-y-5">
            {/* Key outputs grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">Remaining target</p>
                <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
                  {formatMoney(planResult.remainingTarget, currency)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Price + one-time costs minus savings
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">Time to buy</p>
                <p className="text-2xl font-bold font-mono-num text-teal-700 dark:text-teal-400">
                  {planResult.monthsToBuy === null
                    ? '—'
                    : planResult.monthsToBuy === 0
                      ? 'Ready now'
                      : `${planResult.monthsToBuy} ${planResult.monthsToBuy === 1 ? 'month' : 'months'}`}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {planResult.purchaseDate
                    ? `Affordable by ${formatMonthYearFromDate(planResult.purchaseDate)}`
                    : 'Set a monthly saving to see a date'}
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">Monthly cost of owning</p>
                <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
                  {formatMoney(planResult.monthlyCostOfOwnership, currency)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Running cost + yearly costs ÷ 12
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  True cost over {plan.years} {plan.years === 1 ? 'year' : 'years'}
                </p>
                <p className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
                  {formatMoney(planResult.trueCostOfOwnership, currency)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Includes {formatMoney(planResult.totalRunningOverYears, currency)} upkeep
                </p>
              </div>
            </div>

            {/* Affordability Check */}
            <div
              className={`rounded-xl border p-5 flex flex-wrap items-center justify-between gap-3 ${
                planResult.affordabilityStatus === 'comfortable'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60'
                  : planResult.affordabilityStatus === 'care'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60'
                    : planResult.affordabilityStatus === 'risky'
                      ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-1 flex-1 min-w-[200px]">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Affordability check
                  {planResult.affordabilityPct !== null
                    ? ` · ${planResult.affordabilityPct.toFixed(1).replace(/\.0$/, '')}% of monthly income`
                    : ''}
                </p>
                <p className="text-sm text-slate-800 dark:text-slate-200">
                  {planResult.affordabilityMessage}
                </p>
              </div>
              {planResult.affordabilityStatus !== 'unknown' && (
                <span
                  className={`text-sm font-bold whitespace-nowrap ${
                    planResult.affordabilityStatus === 'comfortable'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : planResult.affordabilityStatus === 'care'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {planResult.affordabilityStatus === 'comfortable'
                    ? 'Comfortable'
                    : planResult.affordabilityStatus === 'care'
                      ? 'Needs care'
                      : 'Risky'}
                </span>
              )}
            </div>

            {/* What-if Slider */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="pp-whatif" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  What if I save {formatMoney(plan.whatIfExtra, currency)} more each month?
                </label>
                <span className="text-xs font-semibold font-mono-num text-teal-700 dark:text-teal-400">
                  {planResult.whatIfMonthsToBuy !== null && planResult.whatIfPurchaseDate
                    ? `${planResult.whatIfMonthsToBuy} months · ${formatMonthYearFromDate(planResult.whatIfPurchaseDate)}`
                    : '—'}
                </span>
              </div>
              <input
                id="pp-whatif"
                type="range"
                min={0}
                max={25000}
                step={500}
                value={plan.whatIfExtra}
                onChange={(e) => setPlan((p) => ({ ...p, whatIfExtra: Number(e.target.value) }))}
                className="smart-slider"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>+{currency}0</span>
                <span>+{currency}12,500/mo</span>
                <span>+{currency}25,000/mo</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {planResult.whatIfMonthsSaved > 0
                  ? `Saving ${formatMoney(plan.monthlySaving + plan.whatIfExtra, currency)}/month gets you there ${planResult.whatIfMonthsSaved} ${planResult.whatIfMonthsSaved === 1 ? 'month' : 'months'} sooner.`
                  : 'Drag the slider right to see how extra monthly savings pull your purchase date closer.'}
              </p>
            </div>

            {/* EMI Breakdown Panel (if enabled) */}
            {plan.useEmi && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  EMI estimate
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Loan amount</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatMoney(planResult.emiLoanAmount, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Monthly EMI</p>
                    <p className="text-sm font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                      {formatMoney(Math.round(planResult.emiMonthly), currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Total interest</p>
                    <p className="text-sm font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                      {formatMoney(Math.round(planResult.emiTotalInterest), currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Total paid</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatMoney(Math.round(planResult.emiTotalPaid), currency)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Price vs Running Costs Stacked Chart */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Price vs running costs over {plan.years} {plan.years === 1 ? 'year' : 'years'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Year 1 includes upfront purchase price; every year adds estimated upkeep
                </p>
              </div>
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={planResult.yearlyBreakdown} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactINR(Number(v), currency)}
                      tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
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
                    <Bar dataKey="purchaseCost" name="Purchase & one-time" stackId="a" fill="#0d9488" radius={[0, 0, 0, 0]} maxBarSize={44} />
                    <Bar dataKey="runningCost" name="Annual running cost" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="goal-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {editingGoal ? 'Edit goal' : 'Create savings goal'}
              </h3>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {gError && (
              <p className="text-xs text-red-600 dark:text-red-400">{gError}</p>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="g-name" className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
                  Goal name
                </label>
                <input
                  id="g-name"
                  type="text"
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="e.g. Royal Enfield GT 650"
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                  Icon
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {GOAL_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setGIcon(opt.value)}
                      aria-label={opt.label}
                      title={opt.label}
                      className={`min-h-[40px] rounded-lg border flex items-center justify-center transition-colors ${
                        gIcon === opt.value
                          ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <GoalIcon name={opt.value} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="g-target" className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
                    Target ({currency})
                  </label>
                  <input
                    id="g-target"
                    type="text"
                    inputMode="numeric"
                    value={gTarget}
                    onChange={(e) => setGTarget(e.target.value)}
                    placeholder="400000"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="g-saved" className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
                    Already saved ({currency})
                  </label>
                  <input
                    id="g-saved"
                    type="text"
                    inputMode="numeric"
                    value={gSaved}
                    onChange={(e) => setGSaved(e.target.value)}
                    placeholder="50000"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="g-monthly" className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
                    Monthly saving ({currency})
                  </label>
                  <input
                    id="g-monthly"
                    type="text"
                    inputMode="numeric"
                    value={gMonthly}
                    onChange={(e) => setGMonthly(e.target.value)}
                    placeholder="10000"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="g-date" className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
                    Target date (optional)
                  </label>
                  <input
                    id="g-date"
                    type="date"
                    value={gTargetDate}
                    onChange={(e) => setGTargetDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveGoal}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
              >
                {editingGoal ? 'Save changes' : 'Create goal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Savings Quick Modal */}
      {addingToGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-sav-title"
        >
          <div className="w-full max-w-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4">
            <h3 id="add-sav-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              Add savings
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Top up <strong className="text-slate-800 dark:text-slate-200">{addingToGoal.name}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={addAmountStr}
              onChange={(e) => setAddAmountStr(e.target.value)}
              placeholder="e.g. 5000"
              className="w-full min-h-[44px] px-3 py-2 text-base font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddingToGoal(null)}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = Number(addAmountStr.replace(/,/g, '').trim());
                  if (Number.isFinite(val) && val > 0) {
                    onAddSavingsToGoal(addingToGoal.id, Math.round(val));
                  }
                  setAddingToGoal(null);
                }}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
              >
                Add amount
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteGoalTarget)}
        title="Delete goal?"
        description={
          deleteGoalTarget
            ? `Remove "${deleteGoalTarget.name}" from your goals list?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteGoalTarget(null)}
        onConfirm={() => {
          if (deleteGoalTarget) onDeleteGoal(deleteGoalTarget.id);
          setDeleteGoalTarget(null);
        }}
      />
    </div>
  );
};
