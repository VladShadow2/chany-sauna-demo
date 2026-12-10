import { demoBusy, schedule, type ServiceId } from '../data/site';
import { dayOffset, type KyivNow } from './kyiv';
import type { SavedBooking } from './storage';

export type Interval = { start: number; end: number };
export type SlotState = 'free' | 'past' | 'busy';

export function isPastStart(date: string, startHour: number, now: KyivNow): boolean {
  if (date < now.isoDate) return true;
  if (date > now.isoDate) return false;
  if (startHour < now.hour) return true;
  if (startHour > now.hour) return false;
  return now.minute > 0;
}

export function busyIntervals(
  serviceId: ServiceId,
  date: string,
  todayIso: string,
  bookings: readonly SavedBooking[],
): Interval[] {
  const offset = dayOffset(todayIso, date);
  const simulated = demoBusy[serviceId]
    .filter((rule) => rule.dayOffset === offset)
    .map((rule) => ({ start: rule.start, end: rule.end }));
  const saved = bookings
    .filter((item) => item.serviceId === serviceId && item.date === date)
    .map((item) => ({ start: item.startHour, end: item.startHour + item.duration }));
  return [...simulated, ...saved];
}

function overlaps(start: number, end: number, interval: Interval): boolean {
  return start < interval.end && interval.start < end;
}

export function startHours(duration: number): number[] {
  const hours: number[] = [];
  for (
    let hour = schedule.openHour;
    hour + duration <= schedule.closeHour;
    hour += schedule.slotStepHours
  ) {
    hours.push(hour);
  }
  return hours;
}

export function slotState(
  serviceId: ServiceId,
  date: string,
  duration: number,
  startHour: number,
  now: KyivNow,
  bookings: readonly SavedBooking[],
): SlotState {
  if (startHour < schedule.openHour || startHour + duration > schedule.closeHour) return 'busy';
  if (isPastStart(date, startHour, now)) return 'past';
  const end = startHour + duration;
  const busy = busyIntervals(serviceId, date, now.isoDate, bookings);
  if (busy.some((interval) => overlaps(startHour, end, interval))) return 'busy';
  return 'free';
}

export function isSlotFree(
  serviceId: ServiceId,
  date: string,
  duration: number,
  startHour: number,
  now: KyivNow,
  bookings: readonly SavedBooking[],
): boolean {
  return slotState(serviceId, date, duration, startHour, now, bookings) === 'free';
}
