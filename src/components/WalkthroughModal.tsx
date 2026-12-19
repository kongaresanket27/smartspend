import React, { useState } from 'react';
import { ArrowRight, BarChart3, CheckCircle2, PlusCircle, Wallet, X } from 'lucide-react';
import { TabKey } from '../types';

interface WalkthroughModalProps {
  open: boolean;
  onClose: () => void;
  onLoadDemo: () => void;
  onNavigate: (tab: TabKey) => void;
}

const STEPS = [
  {
    icon: Wallet,
    title: '1. Add your monthly income',
    body: 'Start on the Add tab and switch to Income. Enter your salary or allowance and turn on "Repeats monthly" if it arrives every month.',
    cta: 'Go to Add',
    tab: 'add' as TabKey,
  },
  {
    icon: PlusCircle,
    title: '2. Log your expenses',
    body: 'Record rent, food, transport, shopping, and other bills. Fixed items like rent stay separate so suggestions focus on flexible spending.',
    cta: 'Go to Add',
    tab: 'add' as TabKey,
  },
  {
    icon: BarChart3,
    title: '3. See savings & plan goals',
    body: 'Open Dashboard to track what you saved, check Analytics to compare against last month, and use Goals > Purchase Planner for big wishes like a GT 650.',
    cta: 'See Dashboard',
    tab: 'dashboard' as TabKey,
  },
];

export const WalkthroughModal: React.FC<WalkthroughModalProps> = ({
  open,
  onClose,
  onLoadDemo,
  onNavigate,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const current = STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="walkthrough-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Quick start · Step {stepIndex + 1} of {STEPS.length}
            </p>
            <h2 id="walkthrough-title" className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Welcome to SmartSpend
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip walkthrough"
            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, idx) => (
            <div
              key={s.title}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx <= stepIndex
                  ? 'bg-teal-600 dark:bg-teal-400'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-teal-600/10 dark:bg-teal-400/15 text-teal-700 dark:text-teal-400 flex items-center justify-center">
            <Icon className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {current.title}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {current.body}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              onLoadDemo();
              onClose();
            }}
            className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap py-2"
          >
            Load 3-month demo data
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
            >
              Skip
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => {
                  onNavigate('dashboard');
                  onClose();
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                Start tracking
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i + 1)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg whitespace-nowrap"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
