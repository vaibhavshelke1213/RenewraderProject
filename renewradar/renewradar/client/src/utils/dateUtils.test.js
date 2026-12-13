import { describe, expect, it } from 'vitest';
import {
  calculateDaysUntilRenewal,
  formatDateOnly,
  getRenewalStatus,
  getTodayDateString,
  isRenewalOverdue,
  isValidDateString,
  parseDateOnly,
} from './dateUtils.js';

describe('date-only utilities', () => {
  it('accepts real calendar dates and rejects malformed or impossible dates', () => {
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2023-02-29')).toBe(false);
    expect(isValidDateString('2024-13-01')).toBe(false);
    expect(isValidDateString('2024-2-01')).toBe(false);
    expect(isValidDateString('2024-01-01T00:00:00Z')).toBe(false);
  });

  it('parses and formats calendar dates consistently', () => {
    expect(parseDateOnly('2024-02-29').toISOString()).toBe('2024-02-29T00:00:00.000Z');
    expect(formatDateOnly('2024-12-31T23:59:59.000Z')).toBe('2024-12-31');
    expect(formatDateOnly(new Date('2025-01-01T00:00:00.000Z'))).toBe('2025-01-01');
    expect(getTodayDateString(new Date('2025-01-01T00:30:00.000Z'))).toBe('2025-01-01');
  });

  it('calculates calendar days across month, year, leap-year, and DST boundaries', () => {
    expect(calculateDaysUntilRenewal('2025-01-31', '2025-01-30')).toBe(1);
    expect(calculateDaysUntilRenewal('2025-01-01', '2024-12-31')).toBe(1);
    expect(calculateDaysUntilRenewal('2024-03-01', '2024-02-29')).toBe(1);
    expect(calculateDaysUntilRenewal('2024-03-11', '2024-03-09')).toBe(2);
    expect(calculateDaysUntilRenewal('2024-11-04', '2024-11-02')).toBe(2);
  });

  it('reports due today, future, and overdue renewals', () => {
    expect(getRenewalStatus('2025-04-15', '2025-04-15')).toBe('today');
    expect(getRenewalStatus('2025-04-16', '2025-04-15')).toBe('upcoming');
    expect(getRenewalStatus('2025-04-14', '2025-04-15')).toBe('overdue');
    expect(isRenewalOverdue('2025-04-14', '2025-04-15')).toBe(true);
    expect(isRenewalOverdue('2025-04-15', '2025-04-15')).toBe(false);
  });

  it('does not silently accept invalid renewal dates', () => {
    expect(() => calculateDaysUntilRenewal('2025-02-29', '2025-02-28')).toThrow(RangeError);
  });
});
