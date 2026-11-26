import { WISHLIST_CATEGORY_COLORS, WISHLIST_MAX_IMAGE_BYTES } from '@/services/wishlist/catalog';
import type {
  WishlistCategory,
  WishlistItem,
  WishlistItemInput,
  WishlistStatus,
} from '@/services/wishlist/types';

const SUPPORTED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
]);

/** Черновик желания для формы создания. */
export function createWishlistDraft(categories: WishlistCategory[]): WishlistItemInput {
  return {
    title: '',
    categoryId: categories[0]?.id ?? 'other',
    price: null,
    currency: 'RUB',
    imageUrl: '',
    shopUrl: '',
    desireLevel: 3,
    status: 'wanted',
    notes: '',
  };
}

/** Сколько желаний в каждой категории — для счётчиков в фильтрах. */
export function countWishlistItemsByCategory(items: WishlistItem[]): Record<string, number> {
  const counts: Record<string, number> = {};

  items.forEach((item) => {
    counts[item.categoryId] = (counts[item.categoryId] ?? 0) + 1;
  });

  return counts;
}

export interface WishlistStatusCounts {
  wanted: number;
  purchased: number;
  total: number;
}

export function countWishlistItemsByStatus(items: WishlistItem[]): WishlistStatusCounts {
  const counts: WishlistStatusCounts = { wanted: 0, purchased: 0, total: items.length };

  items.forEach((item) => {
    counts[item.status] += 1;
  });

  return counts;
}

/** Фильтр по категории и статусу; 'all' означает «без ограничения». */
export function filterWishlistItems(
  items: WishlistItem[],
  categoryId: string | 'all',
  status: WishlistStatus | 'all',
): WishlistItem[] {
  return items.filter(
    (item) =>
      (categoryId === 'all' || item.categoryId === categoryId) &&
      (status === 'all' || item.status === status),
  );
}


/**
 * Читает выбранный файл как base64 data URL.
 * Ограничение по размеру защищает localStorage/JSON-бэкап от переполнения.
 */
export function readWishlistImageFile(file: File): Promise<string> {
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    return Promise.reject(new Error('Выберите изображение PNG, JPEG, WebP, GIF, AVIF или BMP.'));
  }

  if (file.size > WISHLIST_MAX_IMAGE_BYTES) {
    const megabytes = (WISHLIST_MAX_IMAGE_BYTES / (1024 * 1024)).toFixed(1);
    return Promise.reject(new Error(`Файл слишком большой — максимум ${megabytes} МБ.`));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }

      reject(new Error('Не удалось прочитать изображение.'));
    };

    reader.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
    reader.readAsDataURL(file);
  });
}

/** Запасной цвет для категории, которая могла быть удалена. */
export function getCategoryFallbackColor(): string {
  return WISHLIST_CATEGORY_COLORS[WISHLIST_CATEGORY_COLORS.length - 1].value;
}
