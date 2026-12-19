import React from 'react';
import {
  Bike,
  Car,
  Coffee,
  Film,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  Plane,
  Receipt,
  Shield,
  ShoppingBag,
  Smartphone,
  Target,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';
import { CategoryIconName, GoalIconName } from '../types';

export const CATEGORY_ICON_OPTIONS: Array<{ value: CategoryIconName; label: string }> = [
  { value: 'home', label: 'Home' },
  { value: 'utensils', label: 'Food' },
  { value: 'car', label: 'Transport' },
  { value: 'shopping-bag', label: 'Shopping' },
  { value: 'receipt', label: 'Bills' },
  { value: 'heart-pulse', label: 'Health' },
  { value: 'film', label: 'Entertainment' },
  { value: 'bike', label: 'Bike' },
  { value: 'smartphone', label: 'Phone' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'gamepad-2', label: 'Gaming' },
  { value: 'plane', label: 'Travel' },
  { value: 'graduation-cap', label: 'Education' },
  { value: 'coffee', label: 'Coffee' },
  { value: 'zap', label: 'Utilities' },
  { value: 'shield', label: 'Insurance' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'more-horizontal', label: 'Other' },
];

export const CATEGORY_COLOR_OPTIONS = [
  '#0F766E',
  '#059669',
  '#0284C7',
  '#6366F1',
  '#9333EA',
  '#D97706',
  '#DC2626',
  '#475569',
  '#64748B',
  '#0891B2',
];

export const CategoryIcon: React.FC<{ name: CategoryIconName; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  switch (name) {
    case 'home': return <Home className={className} />;
    case 'utensils': return <Utensils className={className} />;
    case 'car': return <Car className={className} />;
    case 'shopping-bag': return <ShoppingBag className={className} />;
    case 'receipt': return <Receipt className={className} />;
    case 'heart-pulse': return <HeartPulse className={className} />;
    case 'film': return <Film className={className} />;
    case 'bike': return <Bike className={className} />;
    case 'smartphone': return <Smartphone className={className} />;
    case 'laptop': return <Laptop className={className} />;
    case 'gamepad-2': return <Gamepad2 className={className} />;
    case 'plane': return <Plane className={className} />;
    case 'graduation-cap': return <GraduationCap className={className} />;
    case 'coffee': return <Coffee className={className} />;
    case 'zap': return <Zap className={className} />;
    case 'shield': return <Shield className={className} />;
    case 'wallet': return <Wallet className={className} />;
    default: return <MoreHorizontal className={className} />;
  }
};

export const GoalIcon: React.FC<{ name: GoalIconName; className?: string }> = ({
  name,
  className = 'w-5 h-5',
}) => {
  switch (name) {
    case 'bike': return <Bike className={className} />;
    case 'phone': return <Smartphone className={className} />;
    case 'laptop': return <Laptop className={className} />;
    case 'house': return <Home className={className} />;
    case 'vacation': return <Plane className={className} />;
    case 'gaming': return <Gamepad2 className={className} />;
    default: return <Target className={className} />;
  }
};
