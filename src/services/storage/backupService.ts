import { formatFileStamp } from '@/lib/date';
import { isRecord } from '@/lib/guards';
import type { BackupFile, StorageStats } from '@/types';

import { emitStorageChanged } from './events';
import type { StorageAdapter } from './types';

export const BACKUP_APP_ID = 'personal-life-os' as const;
export const BACKUP_SCHEMA_VERSION = 1;

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupValidationError';
  }
}

/** Собирает единый бэкап всех данных приложения. */
export async function createBackup(adapter: StorageAdapter): Promise<BackupFile> {
  const keys = await adapter.keys();
  const data: Record<string, unknown> = {};

  for (const key of keys) {
    const value = await adapter.read<unknown>(key);
    if (value !== null && value !== undefined) {
      data[key] = value;
    }
  }

  return {
    meta: {
      app: BACKUP_APP_ID,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      collections: keys,
    },
    data,
  };
}

/** Формирует JSON-файл и инициирует его скачивание. Возвращает имя файла. */
export async function downloadBackup(adapter: StorageAdapter): Promise<string> {
  const backup = await createBackup(adapter);
  const fileName = `life-os-backup-${formatFileStamp()}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

/** Разбирает и валидирует содержимое файла резервной копии. */
export function parseBackupText(text: string): BackupFile {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupValidationError('Файл не является корректным JSON.');
  }

  if (!isRecord(parsed)) {
    throw new BackupValidationError('Структура файла не распознана.');
  }

  const { meta, data } = parsed;

  if (!isRecord(meta) || meta.app !== BACKUP_APP_ID) {
    throw new BackupValidationError('Это не резервная копия Personal Life OS.');
  }

  const schemaVersion = meta.schemaVersion;
  if (typeof schemaVersion !== 'number' || !Number.isFinite(schemaVersion)) {
    throw new BackupValidationError('В файле отсутствует версия схемы резервной копии.');
  }

  if (schemaVersion > BACKUP_SCHEMA_VERSION) {
    throw new BackupValidationError(
      `Версия резервной копии (${schemaVersion}) новее поддерживаемой (${BACKUP_SCHEMA_VERSION}). Обновите приложение.`,
    );
  }

  if (!isRecord(data)) {
    throw new BackupValidationError('В файле нет данных приложения.');
  }

  const collections = Array.isArray(meta.collections)
    ? meta.collections.filter((item): item is string => typeof item === 'string')
    : Object.keys(data);

  return {
    meta: {
      app: BACKUP_APP_ID,
      schemaVersion,
      exportedAt: typeof meta.exportedAt === 'string' ? meta.exportedAt : new Date().toISOString(),
      collections,
    },
    data,
  };
}

/** Заменяет текущие данные содержимым бэкапа. */
export async function restoreBackup(adapter: StorageAdapter, backup: BackupFile): Promise<string[]> {
  await adapter.clear();
  const written: string[] = [];

  for (const [key, value] of Object.entries(backup.data)) {
    if (!key || value === undefined) {
      continue;
    }

    await adapter.write(key, value);
    written.push(key);
  }

  emitStorageChanged({ keys: written, reason: 'import' });
  return written;
}

/** Полностью очищает данные приложения. */
export async function resetAllData(adapter: StorageAdapter): Promise<void> {
  await adapter.clear();
  emitStorageChanged({ keys: [], reason: 'reset' });
}

export async function getStorageStats(adapter: StorageAdapter): Promise<StorageStats> {
  const [keys, bytes] = await Promise.all([adapter.keys(), adapter.estimateBytes()]);

  return { keyCount: keys.length, bytes };
}
