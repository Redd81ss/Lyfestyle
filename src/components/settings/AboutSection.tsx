import { Info } from 'lucide-react';

import { useSettings } from '@/hooks/useSettings';
import { APP_TAGLINE, APP_VERSION } from '@/lib/appInfo';
import { BACKUP_SCHEMA_VERSION, STORAGE_NAMESPACE } from '@/services/storage';
import { SettingsSection } from './SettingsSection';

export function AboutSection() {
  const { storageDriver } = useSettings();

  const rows = [
    { label: 'Версия приложения', value: APP_VERSION },
    { label: 'Драйвер хранилища', value: storageDriver },
    { label: 'Префикс ключей', value: STORAGE_NAMESPACE },
    { label: 'Схема резервной копии', value: `v${BACKUP_SCHEMA_VERSION}` },
    { label: 'Режим сборки', value: import.meta.env.DEV ? 'development' : 'production' },
  ];

  return (
    <SettingsSection
      id="about"
      title="О приложении"
      description={APP_TAGLINE}
      icon={Info}
      footer={
        <p className="text-[11.5px] leading-snug text-ink-muted">
          Все данные остаются на этом устройстве. Приложение можно установить на смартфон или ПК
          и открывать офлайн — интерфейс и иконки кэшируются Service Worker.
        </p>
      }
    >
      <dl className="app-divide">
        {rows.map((row) => (
          <div
            key={row.label}
            className="app-row-pad app-section-pad flex flex-wrap items-center justify-between gap-x-4 gap-y-1"
          >
            <dt className="text-[12.5px] text-ink-muted">{row.label}</dt>
            <dd className="text-[12.5px] font-medium text-ink tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}
