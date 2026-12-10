import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ImagePlus, Upload, Copy, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { mediaIsPublic, mediaPublicUrl, uploadMedia } from '@/lib/media-library';
import { MEDIA_TYPES } from '@/lib/media-rules';

export function MediaThumbnail({ path, mimeType, alt = '' }: { path: string; mimeType: string | null; alt?: string }) {
  const preview = useQuery({ queryKey: ['media-preview', path], staleTime: 240_000, queryFn: async () => {
    const { data, error } = await supabase.storage.from('media').createSignedUrl(path, 300);
    if (error) throw error;
    return data.signedUrl;
  }, enabled: !!mimeType?.startsWith('image/') });
  return <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded border bg-muted">{preview.data ? <img src={preview.data} alt={alt} className="size-full object-cover" /> : <FileText className="size-6 text-muted-foreground" />}</div>;
}

export function MediaPicker({ value, onChange, imagesOnly = true, label = 'ছবির লিংক' }: { value: string; onChange: (value: string) => void; imagesOnly?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ['media-public-status'], queryFn: mediaIsPublic });
  const library = useQuery({ queryKey: ['admin-media'], enabled: open, queryFn: async () => {
    const { data, error } = await supabase.from('media').select('*').eq('bucket', 'media').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  } });
  async function select(path: string) {
    try {
      if (!(await mediaIsPublic())) throw new Error('পাবলিক বাকেট অনুমোদন না হওয়া পর্যন্ত স্থায়ী লিংক ব্যবহার করা যাবে না।');
      onChange(mediaPublicUrl(path)); setOpen(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'ছবি বেছে নেওয়া যায়নি।'); }
  }
  async function upload(file: File) {
    setBusy(true);
    try { const media = await uploadMedia(file, imagesOnly); await qc.invalidateQueries({ queryKey: ['admin-media'] }); toast.success('আপলোড হয়েছে'); if (await mediaIsPublic()) await select(media.path); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'আপলোড হয়নি।'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2">
    <div className="flex gap-2"><Input aria-label={label} value={value} placeholder={label} onChange={e => onChange(e.target.value)} /><Button type="button" variant="outline" size="icon" title="মিডিয়া লাইব্রেরি" aria-label="মিডিয়া লাইব্রেরি" onClick={() => setOpen(true)}><ImagePlus /></Button></div>
    {value && imagesOnly && /^https?:\/\//.test(value) && <img src={value} alt="নির্বাচিত ছবি" className="h-24 max-w-full rounded border object-contain" />}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>মিডিয়া লাইব্রেরি</DialogTitle><DialogDescription>ছবি ও নথি</DialogDescription></DialogHeader>
      {status.data === false && <p role="alert" className="text-sm text-destructive">পাবলিক বাকেটের অনুমোদন বাকি। আপলোড ও প্রিভিউ চালু আছে; স্থায়ী লিংক এখন ব্যবহার করা যাবে না।</p>}
      <div className="flex gap-2"><Input aria-label="মিডিয়া খুঁজুন" placeholder="খুঁজুন…" value={search} onChange={e => setSearch(e.target.value)} /><Button disabled={busy} onClick={() => fileRef.current?.click()}><Upload />{busy ? 'আপলোড হচ্ছে…' : 'আপলোড'}</Button><input ref={fileRef} type="file" className="hidden" accept={(imagesOnly ? MEDIA_TYPES.filter(t => t.startsWith('image/')) : MEDIA_TYPES).join(',')} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }} /></div>
      {library.isError ? <Button variant="outline" onClick={() => library.refetch()}>আবার চেষ্টা করুন</Button> : library.isLoading ? <p>লোড হচ্ছে…</p> : <ul className="divide-y">{library.data?.filter(m => (!imagesOnly || m.mime_type?.startsWith('image/')) && (!search || (m.title ?? m.path).includes(search))).map(m => <li key={m.id} className="flex items-center gap-3 py-3"><MediaThumbnail path={m.path} mimeType={m.mime_type} alt={m.alt_text ?? ''} /><span className="min-w-0 flex-1 truncate">{m.title ?? m.path}</span><Button disabled={!status.data} onClick={() => select(m.path)}>নির্বাচন</Button></li>)}</ul>}
      {!library.isLoading && !library.data?.length && <p className="text-sm text-muted-foreground">কোনো ফাইল নেই।</p>}
    </DialogContent></Dialog>
  </div>;
}

export function MediaCopyLink({ path }: { path: string }) {
  const status = useQuery({ queryKey: ['media-public-status'], queryFn: mediaIsPublic });
  return <Button size="icon" variant="outline" disabled={!status.data} title={status.data ? 'পাবলিক লিংক কপি' : 'পাবলিক বাকেট অনুমোদন বাকি'} aria-label="পাবলিক লিংক কপি" onClick={async () => {
    try { if (!(await mediaIsPublic())) throw new Error('পাবলিক বাকেট অনুমোদন বাকি।'); await navigator.clipboard.writeText(mediaPublicUrl(path)); toast.success('লিংক কপি হয়েছে'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'লিংক কপি হয়নি।'); }
  }}><Copy /></Button>;
}