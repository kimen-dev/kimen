import type { NavigationIntent } from '../../utils/keyboard-intent';
import { rovingFocusIndex } from '../../utils/roving-focus';
import type { Appointment, AppointmentDay } from './ki-time-slot-picker.schedule';

const isAvailable = ({ available }: Appointment): boolean => available;

export function selectedAppointment(
  days: readonly AppointmentDay[],
  value: string,
): Appointment | undefined {
  return days
    .flatMap(({ slots }) => slots)
    .find(({ start, available }) => start === value && available);
}

export function appointmentDay(
  days: readonly AppointmentDay[],
  value: string,
  previous: string | undefined,
): AppointmentDay | undefined {
  const selected = days.find(({ slots }) =>
    slots.some(({ start, available }) => start === value && available),
  );
  return (
    selected ??
    days.find(({ id, slots }) => id === previous && slots.some(isAvailable)) ??
    days.find(({ slots }) => slots.some(isAvailable)) ??
    days[0]
  );
}

export function appointmentSelection(
  days: readonly AppointmentDay[],
  start: string,
  value: string,
): Appointment | undefined {
  return start !== value ? selectedAppointment(days, start) : undefined;
}

export function appointmentFocus(
  slots: readonly Appointment[],
  index: number,
  intent: NavigationIntent,
): Appointment | undefined {
  const target = rovingFocusIndex(slots, index, intent, { isFocusable: isAvailable, wrap: true });
  return target === null ? undefined : slots[target];
}
