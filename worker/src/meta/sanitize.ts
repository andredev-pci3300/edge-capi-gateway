import { sha256Hex } from '../utils/crypto';

const MAX_EVENT_NAME_LENGTH = 64;
const MAX_EVENT_ID_LENGTH = 128;

export function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

export function sanitizePlainText(value: string | undefined, maxLength: number): string | undefined {
  if (!value) return undefined;
  const compact = value.trim().replace(/\s+/g, ' ');
  return compact.length > 0 ? compact.slice(0, maxLength) : undefined;
}

export function sanitizeEventName(eventName: string): string {
  return sanitizePlainText(eventName, MAX_EVENT_NAME_LENGTH) ?? 'CustomEvent';
}

export function sanitizeEventId(eventId: string): string {
  const sanitized = sanitizePlainText(eventId, MAX_EVENT_ID_LENGTH);
  if (!sanitized) {
    throw new Error('event_id is required');
  }
  return sanitized;
}

export function sanitizeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeCurrency(currency: string | undefined): string | undefined {
  if (!currency) return undefined;
  const normalized = currency.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(normalized) ? normalized : undefined;
}

export function sanitizeValue(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined;
  return Number(value.toFixed(2));
}

export async function hashEmail(email: string | undefined): Promise<string | undefined> {
  const normalized = email ? normalizeText(email) : undefined;
  return normalized && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    ? sha256Hex(normalized)
    : undefined;
}

export async function hashPhone(phone: string | undefined): Promise<string | undefined> {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 ? sha256Hex(digits) : undefined;
}

export async function hashExternalId(externalId: string | undefined): Promise<string | undefined> {
  const normalized = externalId ? normalizeText(externalId) : undefined;
  return normalized ? sha256Hex(normalized) : undefined;
}
