export function searchMatch(text: string | null | undefined, q: string): boolean {
  const needle = q.normalize('NFC').trim().toLowerCase();
  if (!needle) return false;
  return (text ?? '').normalize('NFC').toLowerCase().includes(needle);
}

export function paginate<T>(rows: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: rows.slice((current - 1) * size, current * size), pages, current };
}
