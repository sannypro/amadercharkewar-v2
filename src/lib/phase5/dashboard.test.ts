import { describe, it, expect } from 'vitest';
import { wardStats, barWidths } from './dashboard';

describe('ward dashboard', () => {
  it('counts only verified allocations and keeps unknown as null', () => {
    const s = wardStats([
      { ward_id: 'w7', allocation: 100, verification_status: 'verified', progress_percent: 40 },
      { ward_id: 'w7', allocation: 900, verification_status: 'pending', progress_percent: 60, latitude: 1, longitude: 2 },
      { ward_id: 'w9', allocation: 50, verification_status: 'verified' },
    ], 'w7');
    expect(s).toEqual({ projects: 2, avgProgress: 50, verifiedAllocation: 100, mapped: 1 });
    expect(wardStats([], 'w7').verifiedAllocation).toBeNull();
  });
  it('scales bars to the largest known value', () => {
    expect(barWidths([50, 100, null])).toEqual([50, 100, null]);
  });
});
