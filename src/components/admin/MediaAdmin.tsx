import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bnDate } from "@/lib/bn";
import { MEDIA_TYPES as ALLOWED } from '@/lib/media-rules';
import { mediaIsPublic, uploadMedia } from '@/lib/media-library';
import { MediaThumbnail, MediaCopyLink } from './MediaPicker';

export function MediaAdmin() {
  const { data, refetch } = useQuery({
    queryKey: ["admin-media"],
    queryFn: async () => { const { data, error } = await supabase.from("media").select("*").eq('bucket', 'media').order("created_at", { ascending: false }); if (error) throw error; return data ?? []; },
  });
  const status = useQuery({ queryKey: ['media-public-status'], queryFn: mediaIsPublic });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setUploading(true);
    try { await uploadMedia(file); toast.success("আপলোড সম্পন্ন"); await refetch(); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'আপলোড ব্যর্থ হয়েছে।'); }
    finally { setUploading(false); }
  }

  async function signedUrl(path: string) {
    const { data } = await supabase.storage.from("media").createSignedUrl(path, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
    else toast.error("প্রিভিউ খোলা যায়নি।");
  }

  const list = (data ?? []).filter((m) => (!q || (m.title ?? "").includes(q) || m.path.includes(q)) && (!cat || m.category === cat));
  const cats = [...new Set((data ?? []).map((m) => m.category).filter(Boolean))] as string[];

  return (
    <div className="space-y-3 py-4">
      {status.data === false && <p role="alert" className="text-sm text-destructive">পাবলিক বাকেট অনুমোদন বাকি; স্থায়ী লিংক এখন ব্যবহার করা যাবে না।</p>}
      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept={ALLOWED.join(",")} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
        <Button size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? "আপলোড হচ্ছে…" : "ফাইল আপলোড"}</Button>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="খুঁজুন…" className="max-w-xs" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm">
          <option value="">সব ক্যাটাগরি</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {list.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <MediaThumbnail path={m.path} mimeType={m.mime_type} alt={m.alt_text ?? ''} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{m.title || m.path}</p>
              <p className="text-xs text-muted-foreground">
                {m.mime_type} · {m.file_size ? `${(m.file_size / 1024).toFixed(0)} KB` : ""} · {m.category ?? "ক্যাটাগরি নেই"} · {bnDate(m.created_at)}
              </p>
            </div>
            <Input className="max-w-40" defaultValue={m.alt_text ?? ""} placeholder="Alt লেখা" onBlur={async (e) => {
              if (e.target.value !== (m.alt_text ?? "")) { const { error } = await supabase.from("media").update({ alt_text: e.target.value || null }).eq("id", m.id); if (error) toast.error("হালনাগাদ হয়নি।"); else toast.success("সংরক্ষিত হয়েছে"); refetch(); }
            }} />
            <Input className="max-w-32" defaultValue={m.category ?? ""} placeholder="ক্যাটাগরি" onBlur={async (e) => {
              if (e.target.value !== (m.category ?? "")) { const { error } = await supabase.from("media").update({ category: e.target.value || null }).eq("id", m.id); if (error) toast.error("হালনাগাদ হয়নি।"); else toast.success("সংরক্ষিত হয়েছে"); refetch(); }
            }} />
            <Button size="sm" variant="outline" onClick={() => signedUrl(m.path)}>প্রিভিউ</Button>
            <MediaCopyLink path={m.path} />
            <Button size="sm" variant="destructive" onClick={async () => {
              if (!confirm("ফাইলটি স্থায়ীভাবে মুছে ফেলবেন?")) return;
              const { error: rmErr } = await supabase.storage.from("media").remove([m.path]);
              if (rmErr) { toast.error("ফাইল মোছা যায়নি।"); return; }
              const { error: delErr } = await supabase.from("media").delete().eq("id", m.id);
              refetch();
              if (delErr) { toast.error("তথ্য মোছা যায়নি।"); return; }
              toast.success("মুছে ফেলা হয়েছে");
            }}>মুছুন</Button>
          </li>
        ))}
        {!list.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">কোনো ফাইল নেই।</li>}
      </ul>
    </div>
  );
}
