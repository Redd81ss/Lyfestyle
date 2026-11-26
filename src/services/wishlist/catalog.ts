import { formatMoney } from '@/services/finance/catalog';
import type { FinanceCurrencyId } from '@/services/finance/types';

import type {
  WishlistCategoryColorId,
  WishlistDesireLevel,
  WishlistStatus,
} from './types';

export interface WishlistCategoryColorPreset {
  id: WishlistCategoryColorId;
  label: string;
  /** Цвет кодирует категорию данных, а не акцент интерфейса. */
  value: string;
}

export const WISHLIST_CATEGORY_COLORS: readonly WishlistCategoryColorPreset[] = [
  { id: 'blue', label: 'Синий', value: '#3b82f6' },
  { id: 'emerald', label: 'Изумрудный', value: '#10b981' },
  { id: 'violet', label: 'Фиолетовый', value: '#8b5cf6' },
  { id: 'orange', label: 'Оранжевый', value: '#f97316' },
  { id: 'rose', label: 'Розовый', value: '#f43f5e' },
  { id: 'amber', label: 'Янтарный', value: '#f59e0b' },
  { id: 'cyan', label: 'Бирюзовый', value: '#06b6d4' },
  { id: 'slate', label: 'Графитовый', value: '#64748b' },
];

const DEFAULT_CATEGORY_COLOR = WISHLIST_CATEGORY_COLORS[0];

export function getWishlistCategoryColor(id: string): WishlistCategoryColorPreset {
  return WISHLIST_CATEGORY_COLORS.find((preset) => preset.id === id) ?? DEFAULT_CATEGORY_COLOR;
}

export interface DefaultWishlistCategory {
  id: string;
  name: string;
  color: WishlistCategoryColorId;
}

/** Стартовый набор категорий: создаётся при первом открытии модуля. */
export const DEFAULT_WISHLIST_CATEGORIES: readonly DefaultWishlistCategory[] = [
  { id: 'tech', name: 'Техника', color: 'blue' },
  { id: 'clothes', name: 'Одежда', color: 'violet' },
  { id: 'books', name: 'Книги', color: 'emerald' },
  { id: 'travel', name: 'Путешествия', color: 'cyan' },
  { id: 'home', name: 'Дом', color: 'orange' },
  { id: 'health', name: 'Здоровье', color: 'rose' },
  { id: 'gifts', name: 'Подарки', color: 'amber' },
  { id: 'other', name: 'Другое', color: 'slate' },
];

/** Категория, куда переносятся желания при удалении их категории. */
export const WISHLIST_FALLBACK_CATEGORY_ID = 'other';

export interface WishlistDesirePreset {
  level: WishlistDesireLevel;
  /** Тег желания, который видит пользователь. */
  label: string;
  hint: string;
}

/** Уровни желания: и звёзды, и человекочитаемый тег. */
export const WISHLIST_DESIRE_LEVELS: readonly WishlistDesirePreset[] = [
  {
    level: 5,
    label: 'Очень хочу',
    hint: 'Куплю, как только появится возможность.',
  },
  {
    level: 4,
    label: 'Сильно хочу',
    hint: 'Планирую покупку в ближайшее время.',
  },
  {
    level: 3,
    label: 'Хочу',
    hint: 'Приятная покупка, но можно подождать.',
  },
  {
    level: 2,
    label: 'Подумать',
    hint: 'Нужно взвесить пользу и цену.',
  },
  {
    level: 1,
    label: 'Когда-нибудь',
    hint: 'Мечта без конкретных сроков.',
  },
];

const DEFAULT_DESIRE = WISHLIST_DESIRE_LEVELS[2];

export function getWishlistDesire(level: number): WishlistDesirePreset {
  return WISHLIST_DESIRE_LEVELS.find((preset) => preset.level === level) ?? DEFAULT_DESIRE;
}

/** Пример: «4 из 5 · Сильно хочу». */
export function formatDesireLevel(level: WishlistDesireLevel): string {
  return `${level} из 5 · ${getWishlistDesire(level).label}`;
}

export const WISHLIST_STATUS_LABELS: Record<WishlistStatus, string> = {
  wanted: 'Хочу',
  purchased: 'Куплено',
};

export const WISHLIST_STATUS_OPTIONS: readonly { value: WishlistStatus; label: string }[] = [
  { value: 'wanted', label: WISHLIST_STATUS_LABELS.wanted },
  { value: 'purchased', label: WISHLIST_STATUS_LABELS.purchased },
];

export const WISHLIST_MAX_IMAGE_BYTES = 1_500_000;

const IMAGE_DATA_URL_PATTERN = /^data:image\/(png|jpe?g|webp|gif|avif|bmp);base64,/i;
const WEB_URL_PATTERN = /^https?:\/\/\S+$/i;

/** Ссылка на фото: http(s)-адрес или base64-изображение. */
export function isSupportedImageSource(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || WEB_URL_PATTERN.test(trimmed) || IMAGE_DATA_URL_PATTERN.test(trimmed);
}

/** Ссылка на магазин: только http(s), чтобы не открывать javascript:-адреса. */
export function isSupportedShopUrl(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || WEB_URL_PATTERN.test(trimmed);
}

/** Пример: «12 500 ₽» или «Цена не указана». */
export function formatWishlistPrice(price: number | null, currency: FinanceCurrencyId): string {
  return price === null ? 'Цена не указана' : formatMoney(price, currency);
}

/** Подпись количества товаров: «3 желания». */
export function formatWishlistItemCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return `${count} желание`;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return `${count} желания`;
  }

  return `${count} желаний`;
}
