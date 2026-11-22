import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export const Button = React.forwardRef(
  (
    {
      className,
      variant = 'default',
      size = 'default',
      isLoading = false,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-50 select-none';

    const variants = {
      default:
        'bg-zinc-50 text-zinc-950 hover:bg-zinc-200 active:bg-zinc-300 shadow-sm',
      outline:
        'border border-zinc-800 bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50 active:bg-zinc-800',
      secondary:
        'bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800/80 hover:text-zinc-50',
      ghost:
        'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 active:bg-zinc-900',
      destructive:
        'bg-red-950/50 text-red-400 border border-red-900/50 hover:bg-red-900/40 hover:text-red-300',
      subtle:
        'bg-zinc-900/40 border border-zinc-800/60 text-zinc-300 hover:bg-zinc-800/50',
    };

    const sizes = {
      default: 'h-9 px-4 py-2',
      sm: 'h-8 px-3 text-xs rounded-md',
      lg: 'h-10 px-6 rounded-md',
      icon: 'h-9 w-9 p-0',
      'icon-sm': 'h-7 w-7 p-0',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin text-current" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
