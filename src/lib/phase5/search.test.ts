import { describe, expect, it } from 'vitest';
import { paginate, searchMatch } from './search';

describe('search', () => {
  it('matches both ফুলতলা villages', () => {
    const v = ['ফুলতলা', 'ফুলতলা', 'চরকেওয়ার'];
    expect(v.filter((x) => searchMatch(x, 'ফুলতলা'))).toHaveLength(2);
  });
  it('empty query matches nothing', () => expect(searchMatch('abc', '  ')).toBe(false));
  it('paginates 10 per page and clamps page', () => {
    const rows = Array.from({ length: 23 }, (_, i) => i);
    expect(paginate(rows, 3, 10)).toEqual({ items: [20, 21, 22], pages: 3, current: 3 });
    expect(paginate(rows, 99, 10).current).toBe(3);
  });
});
