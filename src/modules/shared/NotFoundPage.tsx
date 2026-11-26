import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <Card className="mt-6">
      <EmptyState
        icon={Compass}
        title="Раздел не найден"
        description="Возможно, ссылка устарела. Вернитесь на дашборд, чтобы продолжить работу."
        action={
          <Link
            to="/dashboard"
            className="app-control-h mt-1 inline-flex items-center gap-2 rounded-md bg-accent px-3.5 text-[13px] font-medium text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            <ArrowLeft size={15} aria-hidden />
            На дашборд
          </Link>
        }
      />
    </Card>
  );
}
