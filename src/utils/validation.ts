export const BLUEPRINT_LIMITS = {
  ID_MAX_LEN: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  STORE_NAME_MAX: 80,
  SELLER_NAME_MAX: 80,
  SELLER_SHORT_NAME_MAX: 40,
  SELLER_CODE_MAX: 4,
  SELLER_COLOR_MAX: 40,
  PAUSE_REASON_MAX: 80,
  LOSS_REASON_MAX: 120,
  ADMIN_CRED_MAX: 40,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MAX: 100,
  PAUSE_TYPES_MAX_ITEMS: 30,
  LOSS_REASONS_MAX_ITEMS: 30,
} as const;

export function isValidEntityId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.ID_MAX_LEN &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(id)
  );
}

export function sanitizeEntityId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.ID_MAX_LEN);
  if (cleaned.length >= 1 && BLUEPRINT_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

export function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export function sanitizeStringArray(
  items: string[],
  maxItems: number,
  maxItemLen: number
): string[] {
  const unique: string[] = [];
  for (const item of items) {
    const cleaned = clampString(item, maxItemLen);
    if (cleaned && !unique.includes(cleaned)) {
      unique.push(cleaned);
    }
    if (unique.length >= maxItems) break;
  }
  return unique;
}
