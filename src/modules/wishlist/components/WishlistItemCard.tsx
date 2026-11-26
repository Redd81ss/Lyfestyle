import { useEffect, useState } from 'react';
import { Check, ExternalLink, Gift, Pencil, Star, Trash2, Undo2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { formatDateLong } from '@/lib/date';
import {
  formatDesireLevel,
  formatWishlistPrice,
  getWishlistCategoryColor,
  getWishlistDesire,
} from '@/services/wishlist/catalog';
import type { WishlistCategory, WishlistItem } from '@/services/wishlist/types';

import { getCategoryFallbackColor } from '../utils';

interface WishlistItemCardProps {
  item: WishlistItem;
  categories: WishlistCategory[];
  isProcessing: boolean;
  onEdit: (item: WishlistItem) => void;
  onDelete: (item: WishlistItem) => void;
  onToggleStatus: (item: WishlistItem) => void;
}

/** Карточка желания: фото, цена, ссылка на магазин, звёзды и статус. */
export function WishlistItemCard({
  item,
  categories,
  isProcessing,
  onEdit,
  onDelete,
  onToggleStatus,
}: WishlistItemCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const category = categories.find((entry) => entry.id === item.categoryId);
  const categoryColor = category
    ? getWishlistCategoryColor(category.color).value
    : getCategoryFallbackColor();
  const categoryName = category?.name ?? 'Без категории';
  const desire = getWishlistDesire(item.desireLevel);
  const isPurchased = item.status === 'purchased';
  const showImage = item.imageUrl !== '' && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [item.imageUrl]);

  return (
    <Card
      className={cn(
        'flex flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-popover)]',
        isPurchased && 'opacity-90',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-subtle">
        {showImage ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            className="size-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="grid size-full place-items-center text-ink-muted" aria-hidden>
            <Gift size={38} strokeWidth={1.4} />
          </div>
        )}

        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-2">
          <span
            className="app-overlay inline-flex max-w-[70%] items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm"
          >
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: categoryColor }}
              aria-hidden
            />
            <span className="truncate">{categoryName}</span>
          </span>

          <StatusBadge
            tone={isPurchased ? 'success' : 'accent'}
            icon={isPurchased ? Check : undefined}
            className="shadow-sm"
          >
            {isPurchased ? 'Куплено' : 'Хочу'}
          </StatusBadge>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <h3 className="line-clamp-2 text-[13.5px] leading-snug font-medium text-ink">
            {item.title}
          </h3>

          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-0.5"
              aria-label={formatDesireLevel(item.desireLevel)}
            >
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  size={12}
                  strokeWidth={1.8}
                  fill={index < item.desireLevel ? 'currentColor' : 'none'}
                  className={index < item.desireLevel ? 'text-warning' : 'text-ink-muted'}
                  aria-hidden
                />
              ))}
            </span>

            <span className="text-[11px] text-ink-muted">{desire.label}</span>
          </div>
        </div>

        <p className="text-[15px] leading-tight font-semibold text-ink">
          {formatWishlistPrice(item.price, item.currency)}
        </p>

        {item.notes ? (
          <p className="line-clamp-2 text-[12px] leading-snug text-ink-muted">{item.notes}</p>
        ) : null}

        {isPurchased && item.purchasedAt ? (
          <p className="text-[11px] text-ink-muted">
            Куплено {formatDateLong(new Date(item.purchasedAt))}
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-1 pt-1">
          <Button
            size="sm"
            variant="secondary"
            icon={isPurchased ? Undo2 : Check}
            className="flex-1 justify-center"
            disabled={isProcessing}
            onClick={() => onToggleStatus(item)}
          >
            {isPurchased ? 'Вернуть в хочу' : 'Куплено'}
          </Button>

          {item.shopUrl ? (
            <a
              href={item.shopUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Открыть магазин для «${item.title}»`}
              title="Открыть магазин"
              className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-accent"
            >
              <ExternalLink size={14} aria-hidden />
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={`Изменить «${item.title}»`}
            title="Редактировать"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Pencil size={14} aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => onDelete(item)}
            aria-label={`Удалить «${item.title}»`}
            title="Удалить"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 size={14} aria-hidden />
          </button>
        </div>
      </div>
    </Card>
  );
}
