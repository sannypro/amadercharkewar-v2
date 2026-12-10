import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageBlocks, type PageBlock } from "@/components/site/PageBlocks";
import { bnDate } from "@/lib/bn";

const statusBn: Record<string, string> = { draft: "খসড়া", published: "প্রকাশিত", archived: "আর্কাইভ" };

export function PagesAdmin() {
  const { data, refetch } = useQuery({
    queryKey: ["admin-pages"],
    queryFn: async () => (await supabase.from("pages").select("*").order("updated_at", { ascending: false })).data ?? [],
  });
  const [edit, setEdit] = useState<any>(null);

  if (edit) return <PageEditor page={edit} onDone={() => { setEdit(null); refetch(); }} />;

  return (
    <div className="space-y-3 py-4">
      <Button size="sm" onClick={() => setEdit({ slug: "", title_bn: "", title_en: "", blocks: [], status: "draft", seo_title: "", seo_description: "", og_image: "" })}>
        নতুন পেজ তৈরি করুন
      </Button>
      <ul className="divide-y rounded-xl border bg-card">
        {data?.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="font-medium">{p.title_bn}</p>
              <p className="text-xs text-muted-foreground">/p/{p.slug} · {statusBn[p.status]} · {bnDate(p.updated_at)}</p>
            </div>
            <div className="flex gap-2">
              {p.status === "published" && <Button asChild size="sm" variant="ghost"><a href={`/p/${p.slug}`} target="_blank" rel="noreferrer">দেখুন</a></Button>}
              <Button size="sm" variant="outline" onClick={() => setEdit(p)}>সম্পাদনা</Button>
            </div>
          </li>
        ))}
        {!data?.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">এখনো কোনো পেজ নেই।</li>}
      </ul>
    </div>
  );
}

function PageEditor({ page, onDone }: { page: any; onDone: () => void }) {
  const [p, setP] = useState<any>({ ...page, ...(page.draft_content ?? {}), blocks: (page.draft_content?.blocks ?? page.blocks ?? []) as PageBlock[] });
  const [preview, setPreview] = useState(false);
  const isNew = !page.id;

  function setBlock(i: number, b: PageBlock) {
    const blocks = [...p.blocks]; blocks[i] = b; setP({ ...p, blocks });
  }
  function addBlock(type: PageBlock["type"]) {
    const b: PageBlock = { type, text: "", label: "", url: "", id: crypto.randomUUID(), enabled: true };
    setP({ ...p, blocks: [...p.blocks, b] });
  }

  async function save(status?: string) {
    if (!p.title_bn.trim() || !/^[\p{L}\p{N}-]+$/u.test(p.slug)) { toast.error("শিরোনাম ও ইংরেজি slug (a-z, 0-9, -) দিন।"); return; }
    const row: any = {
      route_path: p.route_path || null, slug: p.slug, title_bn: p.title_bn, title_en: p.title_en || null, blocks: p.blocks,
      seo_title: p.seo_title || null, seo_description: p.seo_description || null, og_image: p.og_image || null,
      status: status ?? p.status,
    };
    if (row.status === "published" && !page.published_at) row.published_at = new Date().toISOString();
    const { data: u } = await supabase.auth.getUser();
    const publish = status === "published";
    const saved = !isNew && page.status === "published" && !status ? { draft_content: row, updated_by: u.user?.id } : { ...row, draft_content: publish ? null : row, updated_by: u.user?.id };
    const q = isNew
      ? supabase.from("pages").insert({ ...row, draft_content: publish ? null : row, created_by: u.user?.id, updated_by: u.user?.id })
      : supabase.from("pages").update(saved).eq("id", page.id);
    const { error } = await q;
    if (error) { toast.error(error.code === "23505" ? "এই slug আগেই ব্যবহৃত হয়েছে।" : "সংরক্ষণ হয়নি।"); return; }
    toast.success("সংরক্ষিত হয়েছে"); onDone();
  }

  if (preview)
    return (
      <div className="space-y-4 py-4">
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setPreview(false)}>সম্পাদনায় ফিরুন</Button>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <h1 className="font-display text-3xl font-bold text-primary-deep">{p.title_bn}</h1>
          <div className="mt-4"><PageBlocks blocks={p.blocks} /></div>
        </div>
      </div>
    );

  return (
    <div className="space-y-4 py-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><p className="text-sm font-medium">শিরোনাম (বাংলা)</p><Input value={p.title_bn} onChange={(e) => setP({ ...p, title_bn: e.target.value })} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">শিরোনাম (ইংরেজি, ঐচ্ছিক)</p><Input value={p.title_en ?? ""} onChange={(e) => setP({ ...p, title_en: e.target.value })} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">বিদ্যমান পাতার ঠিকানা (ঐচ্ছিক)</p><Input value={p.route_path??""} placeholder="/about" onChange={e=>setP({...p,route_path:e.target.value})}/></div>
        <div className="space-y-1"><p className="text-sm font-medium">URL slug</p><Input value={p.slug} placeholder="example-page" onChange={(e) => setP({ ...p, slug: e.target.value.toLowerCase() })} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">অবস্থা</p>
          <select value={p.status} onChange={(e) => setP({ ...p, status: e.target.value })} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
            {Object.entries(statusBn).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">কনটেন্ট ব্লক</p>
        {p.blocks.map((b: PageBlock, i: number) => (
          <div key={i} className="flex items-start gap-2 rounded-lg border bg-card p-3">
            <span className="mt-2 rounded bg-muted px-2 py-0.5 text-xs">{b.type}</span>
            <div className="flex-1 space-y-2">
              {(!["image","button"].includes(b.type)) && (
                b.type === "heading"
                  ? <Input value={b.text ?? ""} onChange={(e) => setBlock(i, { ...b, text: e.target.value })} placeholder="শিরোনাম লিখুন" />
                  : <Textarea value={b.text ?? ""} onChange={(e) => setBlock(i, { ...b, text: e.target.value })} placeholder="লেখা লিখুন" />
              )}
              {b.type === "image" && (<>
                <Input value={b.url ?? ""} onChange={(e) => setBlock(i, { ...b, url: e.target.value })} placeholder="ছবির URL" />
                <Input value={b.alt ?? ""} onChange={(e) => setBlock(i, { ...b, alt: e.target.value })} placeholder="বিকল্প লেখা (alt)" />
              </>)}
              {!["paragraph","heading","divider"].includes(b.type) && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input value={b.label ?? ""} onChange={(e) => setBlock(i, { ...b, label: e.target.value })} placeholder="বাটনের লেখা" />
                  <Input value={b.url ?? ""} onChange={(e) => setBlock(i, { ...b, url: e.target.value })} placeholder="লিংক" />
                </div>
              )}
            {["rich_text","reusable","highlight","columns"].includes(b.type) && <p className="text-xs text-muted-foreground">ফরম্যাট: **মোটা**, *বাঁকা*, লাইনের শুরুতে "- " দিলে তালিকা, ফাঁকা লাইনে নতুন অনুচ্ছেদ।</p>}
            {(b.type==="columns"||b.type==="statistics") && (
              <div className="space-y-2 rounded border p-2">
                <p className="text-xs font-medium">{b.type==="columns"?"কলাম":"পরিসংখ্যান"} (শুধু যাচাইকৃত তথ্য দিন)</p>
                {(b.items??[]).map((x,j)=>(
                  <div key={j} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                    <Input value={x.label??""} placeholder={b.type==="columns"?"কলামের শিরোনাম":"বিষয়"} onChange={e=>setBlock(i,{...b,items:(b.items??[]).map((y,k)=>k===j?{...y,label:e.target.value}:y)})}/>
                    {b.type==="columns"
                      ? <Textarea value={x.text??""} placeholder="কলামের লেখা" onChange={e=>setBlock(i,{...b,items:(b.items??[]).map((y,k)=>k===j?{...y,text:e.target.value}:y)})}/>
                      : <Input value={x.text??""} placeholder="মান (যেমন ৯টি ওয়ার্ড)" onChange={e=>setBlock(i,{...b,items:(b.items??[]).map((y,k)=>k===j?{...y,text:e.target.value}:y)})}/>}
                    <Button size="sm" variant="ghost" onClick={()=>setBlock(i,{...b,items:(b.items??[]).filter((_,k)=>k!==j)})}>সরান</Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" disabled={(b.items?.length??0)>=8} onClick={()=>setBlock(i,{...b,items:[...(b.items??[]),{label:"",text:""}]})}>+ যোগ করুন</Button>
              </div>
            )}
            {b.type=== "gallery" && <Textarea placeholder="ছবির লিংক: প্রতি লাইনে একটি" value={(b.items??[]).map(x=>x.url).join("\n")} onChange={e=>setBlock(i,{...b,items:e.target.value.split("\n").map(url=>({url,alt:b.alt??""}))})}/>}
            </div>
            <Button size="icon" variant="outline" aria-label="উপরে নিন" disabled={i===0} onClick={()=>{const blocks=[...p.blocks];[blocks[i-1],blocks[i]]=[blocks[i],blocks[i-1]];setP({...p,blocks});}}>↑</Button>
            <label><input type="checkbox" checked={b.enabled!==false} onChange={e=>setBlock(i,{...b,enabled:e.target.checked})}/>দেখান</label>
            <Button size="sm" variant="ghost" onClick={() => setP({ ...p, blocks: p.blocks.filter((_: any, j: number) => j !== i) })}>মুছুন</Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => addBlock("heading")}>+ শিরোনাম</Button>
          <Button size="sm" variant="outline" onClick={() => addBlock("paragraph")}>+ অনুচ্ছেদ</Button>
          <Button size="sm" variant="outline" onClick={() => addBlock("image")}>+ ছবি</Button>
          <Button size="sm" variant="outline" onClick={() => addBlock("button")}>+ বাটন</Button>
          <select aria-label="ব্লক যোগ করুন" className="rounded border bg-background px-2" value="" onChange={e=>addBlock(e.target.value as PageBlock["type"])}><option value="">আরও ব্লক</option>{["faq","notice","card","statistics","divider","contact","rich_text","highlight","gallery","video","document","columns","map","reusable","link"].map(t=><option key={t} value={t}>{t}</option>)}</select>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <p className="text-sm font-semibold sm:col-span-2">SEO তথ্য</p>
        <Input value={p.seo_title ?? ""} placeholder="SEO শিরোনাম" onChange={(e) => setP({ ...p, seo_title: e.target.value })} />
        <Input value={p.og_image ?? ""} placeholder="OG ছবির URL" onChange={(e) => setP({ ...p, og_image: e.target.value })} />
        <Textarea className="sm:col-span-2" value={p.seo_description ?? ""} placeholder="মেটা বিবরণ" onChange={(e) => setP({ ...p, seo_description: e.target.value })} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => save()}>সংরক্ষণ</Button>
        {<Button variant="signal" onClick={() => save("published")}>প্রকাশ করুন</Button>}
        {p.status === "published" && <Button variant="outline" onClick={() => save("draft")}>আনপাবলিশ</Button>}
        {p.status !== "archived" && <Button variant="outline" onClick={() => save("archived")}>আর্কাইভ</Button>}
        {p.status === "archived" && <Button variant="outline" onClick={() => save("draft")}>পুনরুদ্ধার</Button>}
        <Button variant="outline" onClick={() => setPreview(true)}>প্রিভিউ</Button>
        <Button variant="ghost" onClick={onDone}>বাতিল</Button>
      </div>
    </div>
  );
}
