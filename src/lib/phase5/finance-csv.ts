export type FinanceCsvRecord = {
  title: string;
  kind: string;
  fiscal_year: string;
  amount: number | string;
  source_url?: string | null;
  verification_status: string;
};

/** Text only: quotes alone do not prevent spreadsheet formula execution. */
export function csvTextCell(value: string): string {
  // Also protect leading whitespace/control characters that spreadsheets may discard.
  const safe = /^[=+\-@\s\x00-\x1f\x7f]/u.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function csvAmountCell(value: number | string): string {
  // Numeric strings from numeric database columns are valid, but arbitrary text is not.
  if (typeof value === 'string' && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) {
    throw new Error('আর্থিক পরিমাণ সঠিক নয়।');
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) throw new Error('আর্থিক পরিমাণ সঠিক নয়।');
  return String(amount);
}

export function financialReportCsv(rows: readonly FinanceCsvRecord[]): string {
  const header = 'শিরোনাম,ধরন,অর্থবছর,পরিমাণ,উৎস';
  return '\uFEFF' + [header, ...rows.filter(row => row.verification_status === 'verified').map(row => [
    csvTextCell(row.title), csvTextCell(row.kind), csvTextCell(row.fiscal_year),
    csvAmountCell(row.amount), csvTextCell(row.source_url ?? ''),
  ].join(','))].join('\n');
}