/**
 * Контракт слоя хранения. Все методы асинхронные намеренно:
 * благодаря этому IndexedDB/Dexie подключается новой реализацией адаптера
 * без изменения сервисов и UI-компонентов.
 */
export interface StorageAdapter {
  /** Человекочитаемое имя драйвера для раздела «О приложении». */
  readonly driver: string;

  read<T>(key: string): Promise<T | null>;
  write<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  /** Ключи без namespace, опционально отфильтрованные по префиксу. */
  keys(prefix?: string): Promise<string[]>;
  clear(prefix?: string): Promise<void>;
  /** Оценка занятого объёма в байтах. */
  estimateBytes(): Promise<number>;
}
