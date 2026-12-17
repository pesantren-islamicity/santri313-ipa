import React from 'react';
import {
  Atom,
  Award,
  Crown,
  FlaskConical,
  Leaf,
  Lock,
  Star,
  Timer,
  Trophy,
} from 'lucide-react';
import { AchievementBadgeDefinition } from '../data/achievements';

interface BadgeEmblemProps {
  badge: AchievementBadgeDefinition;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BadgeEmblem: React.FC<BadgeEmblemProps> = ({
  badge,
  unlocked,
  size = 'md',
}) => {
  const dimensionClass =
    size === 'sm' ? 'h-10 w-10' : size === 'lg' ? 'h-16 w-16' : 'h-12 w-12';
  const iconClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  const palette = !unlocked
    ? {
        ring: 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500',
        innerRing: 'border-slate-200/80 dark:border-slate-700',
      }
    : badge.accent === 'amber'
    ? {
        ring: 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300',
        innerRing: 'border-amber-200 dark:border-amber-800/70',
      }
    : badge.accent === 'sky'
    ? {
        ring: 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-700/70 dark:bg-sky-950/60 dark:text-sky-300',
        innerRing: 'border-sky-200 dark:border-sky-800/70',
      }
    : badge.accent === 'indigo'
    ? {
        ring: 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700/70 dark:bg-indigo-950/60 dark:text-indigo-300',
        innerRing: 'border-indigo-200 dark:border-indigo-800/70',
      }
    : {
        ring: 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-300',
        innerRing: 'border-emerald-200 dark:border-emerald-800/70',
      };

  const renderGlyph = () => {
    if (!unlocked) {
      return <Lock className={iconClass} />;
    }
    switch (badge.motif) {
      case 'star':
        return <Star className={iconClass} />;
      case 'leaf':
        return <Leaf className={iconClass} />;
      case 'flask':
        return <FlaskConical className={iconClass} />;
      case 'atom':
        return <Atom className={iconClass} />;
      case 'timer':
        return <Timer className={iconClass} />;
      case 'medal':
        return <Award className={iconClass} />;
      case 'crown':
        return <Crown className={iconClass} />;
      case 'trophy':
        return <Trophy className={iconClass} />;
      default:
        return <Award className={iconClass} />;
    }
  };

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full border-2 ${dimensionClass} ${palette.ring}`}
      aria-hidden="true"
    >
      <div
        className={`flex h-[82%] w-[82%] items-center justify-center rounded-full border ${palette.innerRing}`}
      >
        {renderGlyph()}
      </div>
    </div>
  );
};
