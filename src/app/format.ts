import { DEMO_CONFIG, type Inspection } from '../data';

// Date anchor computed once at load [A·F2].
const ANCHOR = new Date();
ANCHOR.setHours(12, 0, 0, 0);

export function dateFromOffset(offset: number): Date {
  const d = new Date(ANCHOR);
  d.setDate(d.getDate() + offset);
  return d;
}

export const formatDay = (offset: number) =>
  offset === 0 ? 'Today' : offset === -1 ? 'Yesterday'
    : dateFromOffset(offset).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export const formatLongDate = (offset: number) =>
  dateFromOffset(offset).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const inspectionTime = (i: Inspection) => i.signedOffAt ?? DEMO_CONFIG.TIME_SLOTS[(i.timeSlot ?? 1) - 1];
