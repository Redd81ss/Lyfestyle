import { PageHeader } from '@/components/layout/PageHeader';
import { AboutSection } from '@/components/settings/AboutSection';
import { AppearanceSection } from '@/components/settings/AppearanceSection';
import { DataSection } from '@/components/settings/DataSection';
import { NotificationsSection } from '@/components/settings/NotificationsSection';

export function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Настройки"
        description="Внешний вид, уведомления и резервные копии. Всё хранится только на этом устройстве и сохраняется автоматически."
      />

      <div className="app-stack mt-5">
        <AppearanceSection />
        <NotificationsSection />
        <DataSection />
        <AboutSection />
      </div>
    </>
  );
}
