import { describe, expect, it } from 'vitest';
import { csvAmountCell, csvTextCell, financialReportCsv } from './finance-csv';

describe('Finance CSV untrusted text', () => {
  it.each(['=1+1', '+SUM(A1)', '-1+2', '@SUM(A1)', ' =1', '\t=1', '\r=1', '\n=1', '\x00=1', '\u00a0=1', '\x7f=1'])('neutralizes %j', value => {
    expect(csvTextCell(value)).toBe(`"'${value}"`);
  });
  it('preserves Bengali, quotes, commas and embedded line breaks', () => {
    expect(csvTextCell('বাংলা, "উৎস"\nনথি')).toBe('"বাংলা, ""উৎস""\nনথি"');
    expect(csvTextCell('')).toBe('""');
  });
});
describe('Finance CSV amounts and records', () => {
  it('keeps legitimate negative amounts numeric, not apostrophe-prefixed text', () => {
    expect(csvAmountCell(-125.5)).toBe('-125.5');
    expect(csvAmountCell('-125.50')).toBe('-125.5');
  });
  it('keeps positive amounts and zero numeric', () => {
    expect(csvAmountCell(500)).toBe('500');
    expect(csvAmountCell('0.00')).toBe('0');
  });
  it.each(['=1+1', '', '0xFF', 'NaN', 'Infinity', '1,000'])('rejects non-ledger numeric input %j', value => {
    expect(() => csvAmountCell(value)).toThrow();
  });
  it('exports only verified records with BOM and leaves inputs unchanged', () => {
    const rows = [
      { title: '=1+1', kind: 'expenditure', fiscal_year: '২০২৬', amount: -25, source_url: '@source', verification_status: 'verified' },
      { title: 'যাচাইহীন', kind: 'income', fiscal_year: '২০২৬', amount: 100, verification_status: 'unverified' },
    ];
    expect(financialReportCsv(rows)).toBe('\uFEFFশিরোনাম,ধরন,অর্থবছর,পরিমাণ,উৎস\n"\'=1+1","expenditure","২০২৬",-25,"\'@source"');
    expect(rows[0]?.title).toBe('=1+1');
    expect(rows[0]?.amount).toBe(-25);
  });
});