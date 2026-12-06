import { describe, expect, it } from 'vitest';
import { isWorldPlayerFresh } from '@/lib/world-sync';

describe('world player presence freshness', () => {
  it('uses the receiving tab clock for the freshness window', () => {
    expect(isWorldPlayerFresh(100_000, 108_499)).toBe(true);
    expect(isWorldPlayerFresh(100_000, 108_500)).toBe(false);
    expect(isWorldPlayerFresh(100_000, 99_999)).toBe(false);
  });
});
