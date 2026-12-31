import type { WorkBreak } from '@/types/daily-update.types';

/** Standard working day: 8h 30m of work, excluding a 1-hour lunch. */
export const STANDARD_WORK_MINUTES = 8 * 60 + 30;
export const DEFAULT_LUNCH: WorkBreak = { type: 'LUNCH', start: '13:00', end: '14:00' };

export function toMinutes(t: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(t);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
}

export function formatMinutes(mins: number): string {
  const abs = Math.abs(Math.round(mins));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export type WorkHoursResult =
  | { ok: true; grossMinutes: number; breakMinutes: number; netMinutes: number; netHours: number; diffMinutes: number }
  | { ok: false; error: string | null };

/** Mirrors the backend rules so the form can validate live. */
export function computeWorkHours(start: string, end: string, breaks: WorkBreak[]): WorkHoursResult {
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s === null || e === null) return { ok: false, error: null };
  if (e <= s) return { ok: false, error: 'End time must be after start time.' };

  const ranges: { s: number; e: number }[] = [];
  for (const b of breaks) {
    const bs = toMinutes(b.start);
    const be = toMinutes(b.end);
    if (bs === null || be === null) return { ok: false, error: 'Fill in all break times.' };
    if (be <= bs) return { ok: false, error: 'Each break must end after it starts.' };
    if (bs < s || be > e) return { ok: false, error: 'Breaks must fall within working hours.' };
    ranges.push({ s: bs, e: be });
  }
  ranges.sort((a, b) => a.s - b.s);
  for (let i = 1; i < ranges.length; i++) {
    if (ranges[i].s < ranges[i - 1].e) return { ok: false, error: 'Breaks must not overlap.' };
  }

  const breakMinutes = ranges.reduce((sum, r) => sum + (r.e - r.s), 0);
  const netMinutes = e - s - breakMinutes;
  return {
    ok: true,
    grossMinutes: e - s,
    breakMinutes,
    netMinutes,
    netHours: Math.round((netMinutes / 60) * 100) / 100,
    diffMinutes: netMinutes - STANDARD_WORK_MINUTES,
  };
}

export function formatTime12h(t?: string | null): string {
  const m = t ? toMinutes(t) : null;
  if (m === null) return '';
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}
