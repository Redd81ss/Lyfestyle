export type ClassValue = string | number | false | null | undefined;

/** Склеивает список классов, отбрасывая ложные значения. */
export function cn(...values: ClassValue[]): string {
  return values.filter((value): value is string | number => Boolean(value)).join(' ');
}
