import type { ReactNode } from 'react';

export const WISHLIST_FIELD_CLASSES =
  'app-control-h w-full rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]';

export const WISHLIST_TEXTAREA_CLASSES =
  'min-h-20 w-full resize-y rounded-md border border-line bg-surface px-2.5 py-2 text-[13px] text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]';

export const WISHLIST_LABEL_CLASSES = 'text-[12px] font-medium text-ink-soft';

interface WishlistFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}

/** Обёртка поля формы вишлиста: подпись, контрол и подсказка. */
export function WishlistField({ label, htmlFor, hint, children }: WishlistFieldProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className={WISHLIST_LABEL_CLASSES}>
        {label}
      </label>
      {children}
      {hint ? <p className="text-[11px] leading-snug text-ink-muted">{hint}</p> : null}
    </div>
  );
}
