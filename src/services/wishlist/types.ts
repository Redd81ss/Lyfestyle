import type { FinanceCurrencyId } from '@/services/finance/types';

/** Уровень желания: 1 звезда — «когда-нибудь», 5 звёзд — «очень хочу». */
export type WishlistDesireLevel = 1 | 2 | 3 | 4 | 5;

/** Статус желания. */
export type WishlistStatus = 'wanted' | 'purchased';

/** Пресет цвета пользовательской категории. */
export type WishlistCategoryColorId =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'orange'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'slate';

/** Категория вишлиста: создаётся пользователем, хранится отдельной коллекцией. */
export interface WishlistCategory {
  id: string;
  name: string;
  color: WishlistCategoryColorId;
  createdAt: string;
  updatedAt: string;
}

/** Поля формы категории. */
export type WishlistCategoryInput = Pick<WishlistCategory, 'name' | 'color'>;

/** Карточка желания. */
export interface WishlistItem {
  id: string;
  title: string;
  categoryId: string;
  /** Примерная цена; null — цена ещё не известна. */
  price: number | null;
  currency: FinanceCurrencyId;
  /** URL изображения или base64 data URL, загруженный с устройства. */
  imageUrl: string;
  /** Ссылка на магазин; пустая строка — ссылки нет. */
  shopUrl: string;
  desireLevel: WishlistDesireLevel;
  status: WishlistStatus;
  notes: string;
  /** ISO-момент покупки; null — товар ещё не куплен. */
  purchasedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Поля формы желания (без служебных полей репозитория). */
export type WishlistItemInput = Pick<
  WishlistItem,
  | 'title'
  | 'categoryId'
  | 'price'
  | 'currency'
  | 'imageUrl'
  | 'shopUrl'
  | 'desireLevel'
  | 'status'
  | 'notes'
>;

/** Итог по одной валюте: сумма желаемых товаров. */
export interface WishlistTotal {
  currency: FinanceCurrencyId;
  amount: number;
  /** Сколько товаров с ценой вошло в сумму. */
  count: number;
}

/** Результат удаления категории. */
export interface WishlistCategoryRemoval {
  categoryName: string;
  fallbackCategoryName: string;
  /** Сколько желаний перенесено в резервную категорию. */
  movedCount: number;
}
