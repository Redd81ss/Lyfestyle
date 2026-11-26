import { isRecord } from '@/lib/guards';
import { FINANCE_CURRENCIES } from '@/services/finance/catalog';
import type { FinanceCurrencyId } from '@/services/finance/types';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import {
  DEFAULT_WISHLIST_CATEGORIES,
  WISHLIST_CATEGORY_COLORS,
  WISHLIST_FALLBACK_CATEGORY_ID,
  isSupportedImageSource,
  isSupportedShopUrl,
} from './catalog';
import type {
  WishlistCategory,
  WishlistCategoryColorId,
  WishlistCategoryInput,
  WishlistCategoryRemoval,
  WishlistDesireLevel,
  WishlistItem,
  WishlistItemInput,
  WishlistStatus,
  WishlistTotal,
} from './types';

function createCategoryRepository(adapter: StorageAdapter): Repository<WishlistCategory> {
  return new Repository<WishlistCategory>(adapter, STORAGE_KEYS.wishlistCategories);
}

function createItemRepository(adapter: StorageAdapter): Repository<WishlistItem> {
  return new Repository<WishlistItem>(adapter, STORAGE_KEYS.wishlist);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pickCategoryColor(value: unknown): WishlistCategoryColorId {
  if (typeof value === 'string') {
    const found = WISHLIST_CATEGORY_COLORS.find((preset) => preset.id === value);

    if (found) {
      return found.id;
    }
  }

  return WISHLIST_CATEGORY_COLORS[0].id;
}

function pickCurrency(value: unknown): FinanceCurrencyId {
  if (typeof value === 'string') {
    const found = FINANCE_CURRENCIES.find((currency) => currency.id === value);

    if (found) {
      return found.id;
    }
  }

  return FINANCE_CURRENCIES[0].id;
}

function pickPrice(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.round(value * 100) / 100;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.replace(',', '.'));

    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.round(parsed * 100) / 100;
    }
  }

  return null;
}

/** Проверяет ISO-момент из хранилища, чтобы не рендерить Invalid Date. */
function pickTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || !value) {
    return null;
  }

  return Number.isNaN(new Date(value).getTime()) ? null : value;
}

function pickDesireLevel(value: unknown): WishlistDesireLevel {
  const parsed = typeof value === 'number' ? Math.round(value) : 3;
  return clamp(parsed, 1, 5) as WishlistDesireLevel;
}

function pickStatus(value: unknown): WishlistStatus {
  return value === 'purchased' ? 'purchased' : 'wanted';
}

function pickImageUrl(value: unknown): string {
  const url = typeof value === 'string' ? value.trim() : '';
  return isSupportedImageSource(url) ? url : '';
}

function pickShopUrl(value: unknown): string {
  const url = typeof value === 'string' ? value.trim() : '';
  return isSupportedShopUrl(url) ? url : '';
}

/** Приводит произвольные данные из хранилища к валидной категории. */
export function normalizeWishlistCategory(input: unknown): WishlistCategory | null {
  if (!isRecord(input)) {
    return null;
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';

  if (!name) {
    return null;
  }

  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : nowIso();

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    name,
    color: pickCategoryColor(input.color),
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeWishlistCategories(input: unknown): WishlistCategory[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const categories: WishlistCategory[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const category = normalizeWishlistCategory(item);

    if (category && !seen.has(category.id)) {
      seen.add(category.id);
      categories.push(category);
    }
  });

  return categories;
}

function hasCategoryName(
  categories: WishlistCategory[],
  name: string,
  excludeId?: string,
): boolean {
  const normalized = name.trim().toLowerCase();
  return categories.some(
    (category) => category.id !== excludeId && category.name.toLowerCase() === normalized,
  );
}


/** Приводит произвольные данные к валидной карточке желания. */
export function normalizeWishlistItem(input: unknown): WishlistItem | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';

  if (!title) {
    return null;
  }

  const status = pickStatus(input.status);
  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : nowIso();
  const purchasedAt = status === 'purchased' ? pickTimestamp(input.purchasedAt) : null;

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    categoryId:
      typeof input.categoryId === 'string' && input.categoryId
        ? input.categoryId
        : WISHLIST_FALLBACK_CATEGORY_ID,
    price: pickPrice(input.price),
    currency: pickCurrency(input.currency),
    imageUrl: pickImageUrl(input.imageUrl),
    shopUrl: pickShopUrl(input.shopUrl),
    desireLevel: pickDesireLevel(input.desireLevel),
    status,
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    purchasedAt,
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeWishlistItems(input: unknown): WishlistItem[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const items: WishlistItem[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const normalized = normalizeWishlistItem(item);

    if (normalized && !seen.has(normalized.id)) {
      seen.add(normalized.id);
      items.push(normalized);
    }
  });

  return items;
}

/** Поля формы желания — для перехода из карточки в редактор. */
export function toWishlistItemInput(item: WishlistItem): WishlistItemInput {
  return {
    title: item.title,
    categoryId: item.categoryId,
    price: item.price,
    currency: item.currency,
    imageUrl: item.imageUrl,
    shopUrl: item.shopUrl,
    desireLevel: item.desireLevel,
    status: item.status,
    notes: item.notes,
  };
}

/** Сначала более желанные, затем недавно добавленные. */
/** Сначала актуальные желания, внутри группы — по уровню желания. */
export function sortWishlistItems(items: WishlistItem[]): WishlistItem[] {
  return [...items].sort(
    (left, right) =>
      Number(left.status === 'purchased') - Number(right.status === 'purchased') ||
      right.desireLevel - left.desireLevel ||
      right.createdAt.localeCompare(left.createdAt) ||
      left.title.localeCompare(right.title, 'ru'),
  );
}

/** Категории создаются при первом открытии модуля и дальше живут в хранилище. */
export async function ensureWishlistCategories(
  adapter: StorageAdapter = storageAdapter,
): Promise<WishlistCategory[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.wishlistCategories);
  const stored = normalizeWishlistCategories(raw);

  if (stored.length > 0) {
    return stored;
  }

  const timestamp = nowIso();
  const seeded: WishlistCategory[] = DEFAULT_WISHLIST_CATEGORIES.map((preset) => ({
    id: preset.id,
    name: preset.name,
    color: preset.color,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  await createCategoryRepository(adapter).replaceAll(seeded);
  return seeded;
}

export async function loadWishlistCategories(
  adapter: StorageAdapter = storageAdapter,
): Promise<WishlistCategory[]> {
  return ensureWishlistCategories(adapter);
}

export async function loadWishlistItems(
  adapter: StorageAdapter = storageAdapter,
): Promise<WishlistItem[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.wishlist);
  return sortWishlistItems(normalizeWishlistItems(raw));
}

export async function createWishlistCategory(
  adapter: StorageAdapter,
  input: WishlistCategoryInput,
): Promise<WishlistCategory> {
  const name = input.name.trim();

  if (!name) {
    throw new Error('Введите название категории.');
  }

  const categories = await ensureWishlistCategories(adapter);

  if (hasCategoryName(categories, name)) {
    throw new Error('Категория с таким названием уже есть.');
  }

  const timestamp = nowIso();
  const category = normalizeWishlistCategory({
    ...input,
    name,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!category) {
    throw new Error('Не удалось создать категорию: проверьте название.');
  }

  await createCategoryRepository(adapter).create(category);
  return category;
}

export async function updateWishlistCategory(
  adapter: StorageAdapter,
  id: string,
  input: WishlistCategoryInput,
): Promise<WishlistCategory> {
  const name = input.name.trim();

  if (!name) {
    throw new Error('Введите название категории.');
  }

  const repository = createCategoryRepository(adapter);
  const categories = await ensureWishlistCategories(adapter);

  if (hasCategoryName(categories, name, id)) {
    throw new Error('Категория с таким названием уже есть.');
  }

  const current = categories.find((category) => category.id === id);

  if (!current) {
    throw new Error('Категория не найдена — возможно, она уже удалена.');
  }

  const updated = normalizeWishlistCategory({
    ...current,
    ...input,
    name,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить категорию: проверьте название.');
  }

  const saved = await repository.update(id, updated);

  if (!saved) {
    throw new Error('Не удалось сохранить категорию — попробуйте ещё раз.');
  }

  return saved;
}

/**
 * Удаляет категорию и переносит её желания в резервную категорию.
 * Последнюю категорию удалить нельзя — иначе желаниям некуда будет попасть.
 */
export async function deleteWishlistCategory(
  adapter: StorageAdapter,
  id: string,
): Promise<WishlistCategoryRemoval | null> {
  const repository = createCategoryRepository(adapter);
  const categories = await ensureWishlistCategories(adapter);
  const target = categories.find((category) => category.id === id);

  if (!target) {
    return null;
  }

  if (categories.length <= 1) {
    throw new Error('Должна остаться хотя бы одна категория.');
  }

  const remaining = categories.filter((category) => category.id !== id);
  const fallback =
    remaining.find((category) => category.id === WISHLIST_FALLBACK_CATEGORY_ID) ?? remaining[0];

  const itemRepository = createItemRepository(adapter);
  const items = normalizeWishlistItems(await itemRepository.getAll());
  const movedItems = items.map((item) =>
    item.categoryId === id ? { ...item, categoryId: fallback.id } : item,
  );
  const movedCount = movedItems.filter(
    (item, index) => item.categoryId !== items[index].categoryId,
  ).length;

  if (movedCount > 0) {
    await itemRepository.replaceAll(movedItems);
  }

  await repository.remove(id);

  return {
    categoryName: target.name,
    fallbackCategoryName: fallback.name,
    movedCount,
  };
}

export async function createWishlistItem(
  adapter: StorageAdapter,
  input: WishlistItemInput,
): Promise<WishlistItem> {
  const timestamp = nowIso();
  const item = normalizeWishlistItem({
    ...input,
    id: createEntityId(),
    purchasedAt: input.status === 'purchased' ? timestamp : null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!item) {
    throw new Error('Не удалось создать желание: проверьте название.');
  }

  await createItemRepository(adapter).create(item);
  return item;
}

export async function updateWishlistItem(
  adapter: StorageAdapter,
  id: string,
  input: WishlistItemInput,
): Promise<WishlistItem> {
  const repository = createItemRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Желание не найдено — возможно, оно уже удалено.');
  }

  const timestamp = nowIso();
  const purchasedAt =
    input.status === 'purchased'
      ? (current.purchasedAt ?? timestamp)
      : null;

  const updated = normalizeWishlistItem({
    ...input,
    id,
    purchasedAt,
    createdAt: current.createdAt,
    updatedAt: timestamp,
  });

  if (!updated) {
    throw new Error('Не удалось сохранить желание: проверьте название.');
  }

  const saved = await repository.update(id, updated);

  if (!saved) {
    throw new Error('Не удалось сохранить желание — попробуйте ещё раз.');
  }

  return saved;
}

/** Быстрое переключение статуса «Хочу» / «Куплено» из карточки. */
export async function setWishlistItemStatus(
  adapter: StorageAdapter,
  id: string,
  status: WishlistStatus,
): Promise<WishlistItem> {
  const repository = createItemRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Желание не найдено — возможно, оно уже удалено.');
  }

  const updated = await updateWishlistItem(adapter, id, {
    ...toWishlistItemInput(current),
    status,
  });

  return updated;
}

export async function deleteWishlistItem(
  adapter: StorageAdapter,
  id: string,
): Promise<boolean> {
  return createItemRepository(adapter).remove(id);
}

/** Суммы желаемых (не купленных) товаров по валютам. */
export function getWishlistTotals(items: WishlistItem[]): WishlistTotal[] {
  const totals = new Map<FinanceCurrencyId, WishlistTotal>();

  items.forEach((item) => {
    if (item.status !== 'wanted' || item.price === null) {
      return;
    }

    const current = totals.get(item.currency) ?? {
      currency: item.currency,
      amount: 0,
      count: 0,
    };

    current.amount += item.price;
    current.count += 1;
    totals.set(item.currency, current);
  });

  return [...totals.values()].sort((left, right) => right.amount - left.amount);
}

