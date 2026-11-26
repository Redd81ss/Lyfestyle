import type { ButtonHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-contrast hover:bg-accent-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-surface-hover',
  ghost: 'text-ink-soft hover:bg-surface-hover hover:text-ink',
  danger: 'border border-transparent bg-danger-soft text-danger hover:border-danger',
};

const BASE_CLASSES =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium transition-colors select-none disabled:pointer-events-none disabled:opacity-50';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  fullWidth = false,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <button
      type={type}
      className={cn(
        BASE_CLASSES,
        VARIANT_CLASSES[variant],
        size === 'md' ? 'app-control-h px-3.5 text-sm' : 'h-8 px-2.5 text-[12.5px]',
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {Icon && iconPosition === 'left' ? <Icon size={iconSize} aria-hidden /> : null}
      {children}
      {Icon && iconPosition === 'right' ? <Icon size={iconSize} aria-hidden /> : null}
    </button>
  );
}
