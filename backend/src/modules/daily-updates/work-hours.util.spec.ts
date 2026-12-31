import { computeWorkHours, STANDARD_WORK_MINUTES } from './work-hours.util';

describe('computeWorkHours', () => {
  it('9:30-19:00 with a 1h lunch is exactly the standard 8h30m', () => {
    const r = computeWorkHours('09:30', '19:00', [{ type: 'LUNCH', start: '13:00', end: '14:00' }]);
    expect(r.netMinutes).toBe(STANDARD_WORK_MINUTES);
    expect(r.netHours).toBe(8.5);
    expect(r.differenceFromStandardMinutes).toBe(0);
  });

  it('subtracts multiple breaks', () => {
    const r = computeWorkHours('09:00', '18:00', [
      { type: 'LUNCH', start: '13:00', end: '14:00' },
      { type: 'BREAK', start: '16:00', end: '16:15' },
    ]);
    expect(r.breakMinutes).toBe(75);
    expect(r.netMinutes).toBe(540 - 75);
  });

  it('reports shortfall against the standard day', () => {
    const r = computeWorkHours('10:00', '17:00', [{ type: 'LUNCH', start: '13:00', end: '14:00' }]);
    expect(r.differenceFromStandardMinutes).toBe(360 - STANDARD_WORK_MINUTES);
  });

  it('rejects end before start', () => {
    expect(() => computeWorkHours('18:00', '09:00')).toThrow('End time must be after start time.');
  });

  it('rejects breaks outside the shift', () => {
    expect(() =>
      computeWorkHours('09:00', '12:00', [{ type: 'LUNCH', start: '13:00', end: '14:00' }]),
    ).toThrow('Breaks must fall within working hours.');
  });

  it('rejects overlapping breaks', () => {
    expect(() =>
      computeWorkHours('09:00', '18:00', [
        { type: 'LUNCH', start: '13:00', end: '14:00' },
        { type: 'BREAK', start: '13:30', end: '13:45' },
      ]),
    ).toThrow('Breaks must not overlap.');
  });
});
