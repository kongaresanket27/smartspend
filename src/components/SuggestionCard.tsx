import React from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { SmartSuggestion, formatMoney } from '../lib/calculations';
import { CategoryIcon } from './CategoryIcon';

interface SuggestionCardProps {
  suggestion: SmartSuggestion;
  currency: string;
  onAccept: (categoryId: string, suggestedBudget: number) => void;
  onDismiss: (categoryId: string) => void;
  onChangeReduction?: (categoryId: string, pct: number) => void;
}

export const SuggestionCard: React.FC<SuggestionCardProps> = ({
  suggestion,
  currency,
  onAccept,
  onDismiss,
  onChangeReduction,
}) => {
  const {
    category,
    reason,
    currentAmount,
    suggestedAmount,
    monthlySaving,
    yearlySaving,
    activeGoalName,
    monthsSooner,
    reductionPct,
  } = suggestion;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white"
              style={{ backgroundColor: category.colour }}
            >
              <CategoryIcon name={category.icon} className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {category.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {reason}
              </p>
            </div>
          </div>
          <span className="text-sm font-semibold font-mono-num text-teal-700 dark:text-teal-400 whitespace-nowrap shrink-0">
            +{formatMoney(monthlySaving, currency)}/mo
          </span>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {category.name} is{' '}
          <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatMoney(currentAmount, currency)}
          </span>
          . You could consider lowering it to{' '}
          <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatMoney(suggestedAmount, currency)}
          </span>{' '}
          to save{' '}
          <span className="font-semibold tabular-nums text-teal-700 dark:text-teal-400">
            {formatMoney(monthlySaving, currency)}
          </span>{' '}
          a month ({formatMoney(yearlySaving, currency)} a year)
          {activeGoalName && monthsSooner > 0 ? (
            <>
              {' '}and reach your <span className="font-medium text-slate-900 dark:text-slate-100">{activeGoalName}</span> goal{' '}
              <span className="font-semibold text-teal-700 dark:text-teal-400">
                {monthsSooner} {monthsSooner === 1 ? 'month' : 'months'} sooner
              </span>
            </>
          ) : null}
          .
        </p>

        {onChangeReduction && (
          <div className="pt-1">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <span>Adjustment option</span>
              <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">{reductionPct}% cut</span>
            </div>
            <input
              type="range"
              min={10}
              max={30}
              step={5}
              value={reductionPct}
              aria-label={`Adjust reduction percentage for ${category.name}`}
              onChange={(e) => onChangeReduction(category.id, Number(e.target.value))}
              className="smart-slider"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              <span>Gentle (10%)</span>
              <span>Balanced (20%)</span>
              <span>Bigger cut (30%)</span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAccept(category.id, suggestedAmount)}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            Set {formatMoney(suggestedAmount, currency)} budget
          </button>
          <button
            type="button"
            onClick={() => onDismiss(category.id)}
            className="min-h-[40px] inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Dismiss
          </button>
        </div>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          Set budget updates this category limit · Dismiss hides it for 30 days
        </p>
      </div>
    </div>
  );
};

export const SuggestionsDisclaimer: React.FC = () => (
  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
    <Sparkles className="w-3.5 h-3.5 shrink-0 text-slate-400" />
    Suggestions are estimates to help you decide, not financial advice.
  </p>
);
