import React from 'react';
import { cn } from '../../lib/utils';

export function Badge({ className, variant = 'default', children, ...props }) {
  const variants = {
    default: 'border-zinc-800 bg-zinc-900 text-zinc-300',
    outline: 'border-zinc-800 bg-transparent text-zinc-400',
    secondary: 'border-zinc-700 bg-zinc-800 text-zinc-200',
    success: 'border-emerald-900/60 bg-emerald-950/40 text-emerald-400',
    warning: 'border-amber-900/60 bg-amber-950/40 text-amber-400',
    danger: 'border-red-900/60 bg-red-950/40 text-red-400',
    accent: 'border-zinc-700 bg-zinc-100 text-zinc-950 font-semibold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-mono font-medium transition-colors',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
