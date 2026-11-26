import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';

import { Card } from '@/components/ui/Card';

export function RouteErrorPage() {
  const error = useRouteError();

  const message = isRouteErrorResponse(error)
    ? `${error.status} — ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Неизвестная ошибка';

  return (
    <div className="flex min-h-screen items-center justify-center bg-app p-6">
      <Card className="app-card-pad w-full max-w-md text-center">
        <span
          className="mx-auto grid size-10 place-items-center rounded-lg bg-danger-soft text-danger"
          aria-hidden
        >
          <TriangleAlert size={19} />
        </span>

        <h1 className="mt-3 text-[16px] font-semibold text-ink">Что-то пошло не так</h1>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">{message}</p>

        <Link
          to="/dashboard"
          className="app-control-h mt-4 inline-flex items-center rounded-md bg-accent px-3.5 text-[13px] font-medium text-accent-contrast transition-colors hover:bg-accent-hover"
        >
          Вернуться на дашборд
        </Link>
      </Card>
    </div>
  );
}
