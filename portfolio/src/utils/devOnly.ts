export const IS_DEV = import.meta.env.DEV;

/** Returns true when a string is empty or contains a "To add" placeholder marker. */
export function isPlaceholder(value?: string | null): boolean {
  if (!value) return true;
  return /to add/i.test(value);
}

/**
 * Returns true only when a field has real, non-empty, non-placeholder content.
 * Use this everywhere in UI components to avoid rendering empty sub-blocks,
 * stray "·" separators, or "To add" rows in production.
 */
export function isFilled(value?: string | null): boolean {
  if (!value || !value.trim()) return false;
  return !isPlaceholder(value);
}

/**
 * In development, always show fields (including "To add" markers so the author sees them).
 * In production, hide empty or "To add" strings completely.
 */
export function shouldShowText(value?: string | null): boolean {
  if (!value || !value.trim()) return false;
  return IS_DEV || !isPlaceholder(value);
}

/** Filters a list of strings to hide empty / "To add" items in production. */
export function visibleItems(items: string[] = []): string[] {
  return items.filter((item) => shouldShowText(item));
}
