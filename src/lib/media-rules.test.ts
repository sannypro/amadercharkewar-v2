import { describe, expect, it } from 'vitest';
import { validateMedia } from './media-rules';
describe('site media validation', () => {
  it('accepts images up to 10 MB', () => { expect(() => validateMedia({ type: 'image/png', size: 10 * 1024 * 1024 }, true)).not.toThrow(); expect(() => validateMedia({ type: 'image/png', size: 10 * 1024 * 1024 + 1 })).toThrow(); });
  it('allows PDF documents but not in image fields', () => { expect(() => validateMedia({ type: 'application/pdf', size: 100 })).not.toThrow(); expect(() => validateMedia({ type: 'application/pdf', size: 100 }, true)).toThrow(); });
  it('rejects executable and SVG uploads', () => { expect(() => validateMedia({ type: 'image/svg+xml', size: 100 })).toThrow(); expect(() => validateMedia({ type: 'application/javascript', size: 100 })).toThrow(); });
});