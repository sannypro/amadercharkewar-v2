// Pure helpers for ward dashboards and finance charts. Only published rows reach here;
// unknown values stay null instead of becoming zero.
type P = { ward_id?: string | null; progress_percent?: number | null; allocation?: number | null; verification_status?: string | null; latitude?: number | null; longitude?: number | null };

export function wardStats(projects: P[], wardId: string) {
  const rows = projects.filter((p) => p.ward_id === wardId);
  const prog = rows.map((p) => p.progress_percent).filter((v): v is number => typeof v === 'number');
  const alloc = rows.filter((p) => p.verification_status === 'verified' && p.allocation != null);
  return {
    projects: rows.length,
    avgProgress: prog.length ? Math.round(prog.reduce((a, b) => a + b, 0) / prog.length) : null,
    verifiedAllocation: alloc.length ? alloc.reduce((a, p) => a + Number(p.allocation), 0) : null,
    mapped: rows.filter((p) => p.latitude != null && p.longitude != null).length,
  };
}

/** Bar widths (0–100) relative to the largest known value; null stays null. */
export function barWidths(values: (number | null)[]) {
  const max = Math.max(0, ...values.filter((v): v is number => v != null));
  return values.map((v) => (v == null ? null : max ? Math.round((v / max) * 100) : 0));
}
