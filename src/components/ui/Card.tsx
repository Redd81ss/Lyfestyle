import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

/** Базовая «поверхность» интерфейса: фон, бордер, радиус и тень из токенов темы. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('app-card', className)} {...rest} />;
}
