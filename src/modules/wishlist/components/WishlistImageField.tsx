import { useEffect, useRef, useState } from 'react';
import { ImageOff, ImagePlus, Upload, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { isSupportedImageSource } from '@/services/wishlist/catalog';

import { readWishlistImageFile } from '../utils';
import { WISHLIST_FIELD_CLASSES } from './WishlistField';

interface WishlistImageFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Фото желания: ссылка на изображение или загрузка файла в base64. */
export function WishlistImageField({ value, onChange }: WishlistImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasError, setHasError] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);

  const isValid = isSupportedImageSource(value);
  const showPreview = value.trim() !== '' && isValid && !hasError;

  useEffect(() => {
    setHasError(false);
  }, [value]);

  const handleFile = async (file: File | undefined): Promise<void> => {
    if (!file) {
      return;
    }

    setIsReading(true);
    setReadError(null);

    try {
      const dataUrl = await readWishlistImageFile(file);
      onChange(dataUrl);
    } catch (error) {
      setReadError(
        error instanceof Error && error.message
          ? error.message
          : 'Не удалось загрузить изображение.',
      );
    } finally {
      setIsReading(false);

      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-ink-soft">Фото</p>
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger"
          >
            <X size={12} aria-hidden />
            Убрать фото
          </button>
        ) : null}
      </div>

      <div className="grid gap-2 sm:grid-cols-[7rem_minmax(0,1fr)]">
        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border border-line bg-subtle">
          {showPreview ? (
            <img
              src={value}
              alt="Предпросмотр фото желания"
              className="size-full object-cover"
              onError={() => setHasError(true)}
            />
          ) : (
            <ImageOff size={22} className="text-ink-muted" aria-hidden />
          )}
        </div>

        <div className="space-y-2">
          <input
            id="wishlist-image-url"
            className={WISHLIST_FIELD_CLASSES}
            type="url"
            aria-label="Ссылка на фото"
            value={value.startsWith('data:') ? '' : value}
            placeholder={
              value.startsWith('data:') ? 'Загружен файл с устройства' : 'https://…'
            }
            onChange={(event) => onChange(event.target.value)}
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />

            <Button
              size="sm"
              variant="secondary"
              icon={isReading ? ImagePlus : Upload}
              disabled={isReading}
              onClick={() => inputRef.current?.click()}
            >
              {isReading ? 'Читаем файл…' : 'Загрузить файл'}
            </Button>

            <span className="text-[11px] text-ink-muted">
              PNG, JPEG, WebP, GIF · до 1,5 МБ
            </span>
          </div>
        </div>
      </div>

      {!isValid ? (
        <p className="text-[11px] leading-snug text-danger">
          Укажите http(s)-ссылку на изображение или загрузите файл.
        </p>
      ) : null}

      {readError ? (
        <p role="alert" className="text-[11px] leading-snug text-danger">
          {readError}
        </p>
      ) : null}
    </div>
  );
}
