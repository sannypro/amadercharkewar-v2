import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Search, Save, Send, History, ArrowLeft, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { getContentInventory, saveContent, restoreContent } from '@/lib/cms/content.functions';
import { contentManifest } from '@/lib/cms/content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { bnDate, bnNum } from '@/lib/bn';

export function AllContentAdmin() {
  const get = useServerFn(getContentInventory), save = useServerFn(saveContent), restore = useServerFn(restoreContent);
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['all-website-content'], queryFn: () => get() });
  const [search, setSearch] = useState(''), [page, setPage] = useState(''), [selected, setSelected] = useState('');
  const [value, setValue] = useState(''), [busy, setBusy] = useState(false), [preview, setPreview] = useState(false);
  if (query.isLoading) return <p role="status">লোড হচ্ছে…</p>;
  if (query.isError || !query.data) return <div role="alert"><p>কনটেন্ট লোড হয়নি।</p><Button onClick={() => query.refetch()}>আবার চেষ্টা করুন</Button></div>;
  const data = query.data;
  const liveValue = (item: typeof data.items[number]) => {
    if (item.source_kind === 'setting') return data.settings.find(s => s.key === item.source_key)?.value ?? item.published_value;
    if (item.source_kind === 'contact' && Array.isArray(data.contact?.blocks)) {
      const b = data.contact.blocks.find(b => b && typeof b === 'object' && !Array.isArray(b) && b['id'] === item.source_key);
      if (b && typeof b === 'object' && !Array.isArray(b) && typeof b['text'] === 'string') return b['text'];
    }
    return item.published_value;
  };
  const item = data.items.find(i => i.key === selected);
  const previewRoutes: Record<string,string> = { SiteLayout: '/', home: '/', __root: '/', CivicViews: '/projects', OwnConversation: '/my', PublishedList: '/documents', PageBlocks: '/about', AnnouncementPopup: '/', my: '/my', 'complaints.new': '/complaints/new', 'complaints.home': '/complaints', 'villages.home': '/villages' };
  const previewPath = item ? previewRoutes[item.page] ?? (item.page.includes('$') || item.page.includes('_') ? '/' : `/${item.page}`) : '/';
  const rows = data.items.filter(i => (!page || i.page === page) && (!search || [i.label, liveValue(i), i.key].join(' ').toLowerCase().includes(search.toLowerCase())));
  async function submit(publish: boolean) {
    if (!item) return;
    setBusy(true);
    try {
      await save({ data: { key: item.key, value, publish } });
      await query.refetch();
      if (publish) await qc.invalidateQueries();
      toast.success(publish ? 'প্রকাশিত হয়েছে।' : 'খসড়া সংরক্ষিত হয়েছে।');
      return true;
    } catch (e) { toast.error(e instanceof Error ? e.message : 'সংরক্ষণ হয়নি।'); return false; }
    finally { setBusy(false); }
  }
  if (item) return <section className="space-y-4">
    <Button variant="ghost" onClick={() => { setSelected(''); setPreview(false); }}><ArrowLeft />সব কনটেন্ট</Button>
    <h2 className="text-xl font-bold break-words">{item.label}</h2>
    <p className="text-sm text-muted-foreground">{item.page} · {item.section} · {bnDate(item.updated_at)}</p>
    <p className="text-xs text-muted-foreground">{data.profiles.find(p => p.id === item.updated_by)?.display_name ?? data.profiles.find(p => p.id === item.updated_by)?.email ?? 'বিদ্যমান ওয়েবসাইট কনটেন্ট'}</p>
    <label className="block text-sm font-medium">বর্তমান প্রকাশিত লেখা<p className="mt-2 whitespace-pre-wrap rounded-lg border bg-muted p-3 font-normal">{liveValue(item)}</p></label>
    <label className="block text-sm font-medium">সম্পাদনা<Textarea aria-label="কনটেন্ট সম্পাদনা" className="mt-2 min-h-36" maxLength={10000} value={value} onChange={e => setValue(e.target.value)} /></label>
    <div className="flex flex-wrap gap-2"><Button disabled={busy || !value.trim()} onClick={() => submit(false)}><Save />খসড়া সংরক্ষণ</Button><Button disabled={busy || !value.trim()} variant="signal" onClick={() => submit(true)}><Send />প্রকাশ করুন</Button><Button disabled={busy || !value.trim()} variant="outline" onClick={async () => { if(await submit(false)) setPreview(!preview); }}><Eye />প্রিভিউ</Button></div>
    {preview && <iframe title="পাতার প্রিভিউ" key={value} src={`${previewPath}?content-preview=1`} className="h-[750px] w-full border" />}
    <h3 className="flex items-center gap-2 font-semibold"><History className="size-4" />সংস্করণ ইতিহাস</h3>
    <ul className="divide-y">{data.revisions.filter(r => r.content_id === item.id).map(r => <li key={r.id} className="space-y-2 py-3"><p className="text-xs text-muted-foreground">{bnDate(r.created_at)} · {r.action === 'before_publish' ? 'প্রকাশের আগের সংস্করণ' : 'আগের খসড়া'}</p><p className="whitespace-pre-wrap text-sm">{r.value}</p><Button size="sm" variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { await restore({ data: { id: r.id } }); setValue(r.value); await query.refetch(); toast.success('খসড়া হিসেবে পুনরুদ্ধার হয়েছে।'); } catch { toast.error('পুনরুদ্ধার হয়নি।'); } finally { setBusy(false); } }}>খসড়া হিসেবে ফিরিয়ে আনুন</Button></li>)}</ul>
  </section>;
  return <section className="space-y-4">
    <h2 className="text-xl font-bold">সব ওয়েবসাইট কনটেন্ট</h2>
    <p className="text-sm text-muted-foreground">সংরক্ষিত {bnNum(data.items.length)} · তালিকাভুক্ত {bnNum(contentManifest.length)} · অনুপস্থিত {bnNum(contentManifest.filter(m => !data.items.some(i => i.key === m.key)).length)}</p>
    <div className="grid gap-3 sm:grid-cols-2"><div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="কনটেন্ট খুঁজুন" placeholder="কনটেন্ট খুঁজুন…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div><select aria-label="পাতা নির্বাচন" className="rounded-md border bg-background px-3 py-2 text-sm" value={page} onChange={e => setPage(e.target.value)}><option value="">সব পাতা</option>{[...new Set(data.items.map(i => i.page))].sort().map(p => <option key={p}>{p}</option>)}</select></div>
    <ul className="divide-y">{rows.map(i => <li key={i.id} className="flex items-start justify-between gap-3 py-3"><div className="min-w-0"><p className="break-words font-medium">{i.label}</p><p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-muted-foreground">{liveValue(i)}</p><p className="mt-1 text-xs text-muted-foreground">{i.page} · {i.section} · {data.drafts.some(d => d.content_id === i.id) ? 'খসড়া আছে' : 'প্রকাশিত'} · {bnDate(i.updated_at)}</p></div><Button size="sm" variant="outline" onClick={() => { setSelected(i.key); setValue(data.drafts.find(d => d.content_id === i.id)?.value ?? liveValue(i)); }}>সম্পাদনা</Button></li>)}</ul>
  </section>;
}