import { formatPublishedDate } from '../shared/utils/formatDate';

describe('formatPublishedDate', () => {
  it('formats a valid ISO timestamp in UTC', () => {
    expect(formatPublishedDate('2026-12-11T23:30:00Z')).toBe('11 Dec 2026');
  });

  it('returns the fallback for missing or invalid input', () => {
    expect(formatPublishedDate(undefined)).toBe('Unknown date');
    expect(formatPublishedDate('not-a-date')).toBe('Unknown date');
    expect(formatPublishedDate('', 'n/a')).toBe('n/a');
  });
});
