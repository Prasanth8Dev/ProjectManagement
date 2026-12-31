'use client';
import { Plus, Trash2, Coffee, UtensilsCrossed } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import type { WorkBreak } from '@/types/daily-update.types';
import {
  computeWorkHours,
  formatMinutes,
  DEFAULT_LUNCH,
  STANDARD_WORK_MINUTES,
} from '@/lib/utils/work-hours';

interface Props {
  startTime: string;
  endTime: string;
  breaks: WorkBreak[];
  onChange: (v: { startTime: string; endTime: string; breaks: WorkBreak[] }) => void;
}

export function WorkTimeSection({ startTime, endTime, breaks, onChange }: Props) {
  const result = computeWorkHours(startTime, endTime, breaks);
  const set = (patch: Partial<Props>) => onChange({ startTime, endTime, breaks, ...patch });

  const updateBreak = (i: number, patch: Partial<WorkBreak>) =>
    set({ breaks: breaks.map((b, idx) => (idx === i ? { ...b, ...patch } : b)) });

  const hasLunch = breaks.some((b) => b.type === 'LUNCH');
  const pct = result.ok
    ? Math.min(100, Math.round((result.netMinutes / STANDARD_WORK_MINUTES) * 100))
    : 0;

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div>
        <p className="text-sm font-medium">Work Log Timing</p>
        <p className="text-xs text-muted-foreground">
          Standard day is 8h 30m of work, excluding a 1-hour lunch.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Start time</label>
          <Input type="time" value={startTime} onChange={(e) => set({ startTime: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">End time</label>
          <Input type="time" value={endTime} onChange={(e) => set({ endTime: e.target.value })} />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground">Breaks</label>
          <div className="flex gap-2">
            {!hasLunch && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => set({ breaks: [...breaks, { ...DEFAULT_LUNCH }] })}
              >
                <UtensilsCrossed className="w-3.5 h-3.5 mr-1" /> Add lunch
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => set({ breaks: [...breaks, { type: 'BREAK', start: '16:00', end: '16:15' }] })}
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add break
            </Button>
          </div>
        </div>

        {breaks.length === 0 && (
          <p className="text-xs text-muted-foreground">No breaks added.</p>
        )}
        {breaks.map((b, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-xs w-16 shrink-0 text-muted-foreground">
              {b.type === 'LUNCH' ? (
                <UtensilsCrossed className="w-3.5 h-3.5" />
              ) : (
                <Coffee className="w-3.5 h-3.5" />
              )}
              {b.type === 'LUNCH' ? 'Lunch' : 'Break'}
            </span>
            <Input
              type="time"
              className="h-8"
              value={b.start}
              onChange={(e) => updateBreak(i, { start: e.target.value })}
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="time"
              className="h-8"
              value={b.end}
              onChange={(e) => updateBreak(i, { end: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => set({ breaks: breaks.filter((_, idx) => idx !== i) })}
              aria-label="Remove break"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>

      {/* Live summary */}
      {result.ok ? (
        <div className="space-y-2 rounded-md bg-muted/50 p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {formatMinutes(result.grossMinutes)} total − {formatMinutes(result.breakMinutes)} breaks
            </span>
            <span className="font-semibold tabular-nums">{formatMinutes(result.netMinutes)} worked</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                result.diffMinutes < 0 ? 'bg-amber-500' : 'bg-green-500'
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p
            className={cn(
              'text-xs',
              result.diffMinutes < 0 ? 'text-amber-600' : 'text-green-600'
            )}
          >
            {result.diffMinutes === 0
              ? 'Meets the 8h 30m standard.'
              : result.diffMinutes < 0
                ? `${formatMinutes(result.diffMinutes)} short of the 8h 30m standard.`
                : `${formatMinutes(result.diffMinutes)} over the 8h 30m standard.`}
          </p>
        </div>
      ) : result.error ? (
        <p className="text-xs text-destructive">{result.error}</p>
      ) : null}
    </div>
  );
}
