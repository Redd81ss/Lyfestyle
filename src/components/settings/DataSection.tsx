import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Database, Download, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import { formatDateTimeRu } from '@/lib/date';
import { formatBytes, pluralize } from '@/lib/format';
import {
  BACKUP_SCHEMA_VERSION,
  downloadBackup,
  getStorageStats,
  parseBackupText,
  resetAllData,
  restoreBackup,
  storageAdapter,
} from '@/services/storage';
import type { BackupFile, StorageStats } from '@/types';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

type BusyAction = 'export' | 'import' | 'reset';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function DataSection() {
  const { notify } = useToast();
  const { reloadSettings } = useSettings();
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupFile | null>(null);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [busy, setBusy] = useState<BusyAction | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await getStorageStats(storageAdapter));
    } catch {
      setStats(null);
    }
  }, []);

  useEffect(() => {
    void refreshStats();
  }, [refreshStats]);

  const handleExport = async () => {
    setBusy('export');

    try {
      const fileName = await downloadBackup(storageAdapter);
      await refreshStats();
      notify({
        variant: 'success',
        title: 'Резервная копия сохранена',
        description: `Файл ${fileName}`,
      });
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось создать резервную копию',
        description: errorMessage(error, 'Попробуйте ещё раз.'),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    try {
      const backup = parseBackupText(await file.text());
      setPendingBackup(backup);
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Импорт не выполнен',
        description: errorMessage(error, 'Файл не подходит для восстановления.'),
      });
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingBackup) {
      return;
    }

    setBusy('import');

    try {
      const keys = await restoreBackup(storageAdapter, pendingBackup);
      await reloadSettings();
      await refreshStats();
      setPendingBackup(null);
      notify({
        variant: 'success',
        title: 'Данные восстановлены',
        description: `Загружено ${keys.length} ${pluralize(keys.length, 'коллекция', 'коллекции', 'коллекций')}.`,
      });
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось восстановить данные',
        description: errorMessage(error, 'Проверьте файл и попробуйте снова.'),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmReset = async () => {
    setBusy('reset');

    try {
      await resetAllData(storageAdapter);
      await reloadSettings();
      await refreshStats();
      setIsResetOpen(false);
      notify({
        variant: 'success',
        title: 'Данные удалены',
        description: 'Приложение вернулось к состоянию первого запуска.',
      });
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось удалить данные',
        description: errorMessage(error, 'Попробуйте ещё раз.'),
      });
    } finally {
      setBusy(null);
    }
  };

  const storageSummary = stats
    ? `${stats.keyCount} ${pluralize(stats.keyCount, 'коллекция', 'коллекции', 'коллекций')} · ${formatBytes(stats.bytes)}`
    : 'Подсчёт объёма…';

  return (
    <SettingsSection
      id="data"
      title="Данные и резервные копии"
      description="Экспорт всей базы в JSON, восстановление из файла и полный сброс."
      icon={Database}
      footer={
        <p className="text-[11.5px] leading-snug text-ink-muted">
          Резервная копия содержит все данные приложения, включая настройки внешнего вида. Храните
          файл в надёжном месте: он не зашифрован.
        </p>
      }
    >
      <SettingsRow
        title="Экспорт"
        description="Скачать единый JSON-файл со всеми данными приложения."
        control={
          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            onClick={() => void handleExport()}
            disabled={busy !== null}
          >
            {busy === 'export' ? 'Готовим файл…' : 'Скачать JSON'}
          </Button>
        }
      />

      <SettingsRow
        title="Импорт"
        description="Восстановить данные из ранее сохранённой резервной копии."
        control={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(event) => void handleFileChange(event)}
              className="sr-only"
              aria-hidden
              tabIndex={-1}
            />

            <Button
              size="sm"
              variant="secondary"
              icon={Upload}
              onClick={() => fileInputRef.current?.click()}
              disabled={busy !== null}
            >
              Загрузить JSON
            </Button>
          </>
        }
      />

      <SettingsRow
        title="Хранилище"
        description="Локальная база браузера: ключи приложения и занятый объём."
        control={<span className="text-[12px] text-ink-soft tabular-nums">{storageSummary}</span>}
      />

      <SettingsRow
        title="Удаление данных"
        description="Полностью очищает локальную базу и возвращает настройки по умолчанию."
        control={
          <Button
            size="sm"
            variant="danger"
            icon={Trash2}
            onClick={() => setIsResetOpen(true)}
            disabled={busy !== null}
          >
            Удалить всё
          </Button>
        }
      />

      <Modal
        open={pendingBackup !== null}
        onClose={() => setPendingBackup(null)}
        title="Восстановить данные из файла?"
        description="Текущие данные приложения будут заменены содержимым резервной копии."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingBackup(null)}>
              Отмена
            </Button>
            <Button
              variant="primary"
              icon={Upload}
              onClick={() => void handleConfirmImport()}
              disabled={busy !== null}
            >
              {busy === 'import' ? 'Восстанавливаем…' : 'Восстановить'}
            </Button>
          </>
        }
      >
        {pendingBackup ? (
          <dl className="app-stack text-[12.5px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Файл создан</dt>
              <dd className="font-medium text-ink">
                {formatDateTimeRu(pendingBackup.meta.exportedAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Версия схемы</dt>
              <dd className="font-medium text-ink">
                v{pendingBackup.meta.schemaVersion} (поддерживается v{BACKUP_SCHEMA_VERSION})
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Коллекций в файле</dt>
              <dd className="font-medium text-ink">{Object.keys(pendingBackup.data).length}</dd>
            </div>
          </dl>
        ) : null}
      </Modal>

      <Modal
        open={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        title="Удалить все данные?"
        description="Действие необратимо. Сначала рекомендуется выгрузить резервную копию."
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsResetOpen(false)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => void handleConfirmReset()}
              disabled={busy !== null}
            >
              {busy === 'reset' ? 'Удаляем…' : 'Удалить навсегда'}
            </Button>
          </>
        }
      >
        <p className="text-[12.5px] leading-snug text-ink-soft">
          Будут удалены настройки внешнего вида, параметры уведомлений и все данные модулей
          (расписание, задачи, финансы, привычки, вишлист и заметки). Приложение вернётся к
          состоянию первого запуска.
        </p>
      </Modal>
    </SettingsSection>
  );
}

