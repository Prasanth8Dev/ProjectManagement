/** Standard working day: 8h 30m of work, excluding a 1-hour lunch. */
export const STANDARD_WORK_MINUTES = 8 * 60 + 30;
export const DEFAULT_LUNCH_MINUTES = 60;

export interface WorkBreak {
  type: string;
  start: string; // HH:mm
  end: string; // HH:mm
}

export function toMinutes(time: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m) throw new Error(`Invalid time "${time}" (expected HH:mm).`);
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

/**
 * Net worked time = (end - start) - breaks. Throws a human-readable Error on
 * invalid input (end not after start, break outside the shift, overlapping
 * breaks) so callers can surface it as a 400.
 */
export function computeWorkHours(start: string, end: string, breaks: WorkBreak[] = []) {
  const startMin = toMinutes(start);
  const endMin = toMinutes(end);
  if (endMin <= startMin) throw new Error('End time must be after start time.');

  const ranges = breaks
    .map((b) => ({ s: toMinutes(b.start), e: toMinutes(b.end) }))
    .sort((a, b) => a.s - b.s);

  let breakMinutes = 0;
  let prevEnd = startMin;
  for (const r of ranges) {
    if (r.e <= r.s) throw new Error('Each break must end after it starts.');
    if (r.s < startMin || r.e > endMin) throw new Error('Breaks must fall within working hours.');
    if (r.s < prevEnd) throw new Error('Breaks must not overlap.');
    breakMinutes += r.e - r.s;
    prevEnd = r.e;
  }

  const netMinutes = endMin - startMin - breakMinutes;
  return {
    grossMinutes: endMin - startMin,
    breakMinutes,
    netMinutes,
    netHours: Math.round((netMinutes / 60) * 100) / 100,
    differenceFromStandardMinutes: netMinutes - STANDARD_WORK_MINUTES,
  };
}
