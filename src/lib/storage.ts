import type { ServiceId } from '../data/site';

export const BOOKING_STORAGE_KEY = 'teplo-karpat-demo-bookings';

export type SavedBooking = {
  id: string;
  serviceId: ServiceId;
  date: string;
  startHour: number;
  duration: number;
  guests: number;
  total: number;
  createdAt: string;
};

function isSavedBooking(value: unknown): value is SavedBooking {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<SavedBooking>;
  return (
    (item.serviceId === 'chan' || item.serviceId === 'sauna') &&
    typeof item.id === 'string' &&
    typeof item.date === 'string' &&
    typeof item.startHour === 'number' &&
    typeof item.duration === 'number' &&
    typeof item.guests === 'number' &&
    typeof item.total === 'number' &&
    typeof item.createdAt === 'string'
  );
}

export function loadBookings(): SavedBooking[] {
  try {
    const raw = localStorage.getItem(BOOKING_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isSavedBooking);
  } catch {
    return [];
  }
}

/** Додає один запис без контактних даних. Виклик має бути один на підтвердження. */
export function persistBooking(entry: SavedBooking): SavedBooking[] {
  const next = [...loadBookings(), entry];
  localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(next));
  return next;
}
