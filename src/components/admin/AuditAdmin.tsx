import { useQuery } from '@tanstack/react-query';
import { loadAudit } from '@/lib/audit-query';
import { auditChanges, auditLabel, auditRole, auditSummary, auditValue } from '@/lib/audit-display';
import { Loading, ErrorState } from '@/components/site/States';
import { bnDate } from '@/lib/bn';

export function AuditAdmin() {
  const query = useQuery({ queryKey: ['audit'], queryFn: () => loadAudit() });
  if (query.isLoading) return <Loading rows={4} />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return <ul className="divide-y py-4 text-sm">{query.data?.map(a => <li key={a.id} className="space-y-2 py-4">
    <div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{auditSummary(a.action, a.table_name)}</p><time className="text-muted-foreground">{bnDate(a.created_at)} · {new Date(a.created_at).toLocaleTimeString('bn-BD')}</time></div>
    <p className="break-words text-muted-foreground">{a.actor.name || a.actor.email || (a.actor_id ? 'পুরোনো ব্যবহারকারী (পরিচয় অনুপলব্ধ)' : 'স্বয়ংক্রিয় সিস্টেম / অতিথি')}{a.actor.name && a.actor.email ? ` · ${a.actor.email}` : ''}{a.actor.roles.length ? ` · ${a.actor.roles.map(auditRole).join(', ')}` : ''}</p>
    <details><summary className="cursor-pointer text-primary">পরিবর্তনের বিস্তারিত</summary><dl className="mt-2 space-y-2">{auditChanges(a.details).map(change => <div key={change.key} className="grid gap-1 border-l-2 pl-3"><dt className="font-medium">{auditLabel(change.key)}</dt><dd className="whitespace-pre-wrap break-all text-muted-foreground">{'before' in change && <>আগে: {auditValue(change.before)}<br /></>}পরে / তথ্য: {auditValue(change.after)}</dd></div>)}{!auditChanges(a.details).length && <p className="text-muted-foreground">এই পুরোনো রেকর্ডে বিস্তারিত সংরক্ষিত নেই।</p>}</dl></details>
  </li>)}{!query.data?.length && <li>এখনো কোনো কার্যক্রম নেই।</li>}</ul>;
}