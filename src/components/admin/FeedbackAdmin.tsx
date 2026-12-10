import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bnDate, bnNum } from "@/lib/bn";

export function FeedbackAdmin() {
  const { data } = useQuery({
    queryKey: ["admin-feedback"],
    queryFn: async () =>
      (await supabase.from("complaint_feedback").select("*, complaints(tracking_no, title)").order("created_at", { ascending: false })).data ?? [],
  });

  const list = data ?? [];
  const avg = list.length ? list.reduce((a, f) => a + f.rating, 0) / list.length : 0;
  const solvedPct = list.length ? Math.round((list.filter((f) => f.resolution_satisfied).length / list.length) * 100) : 0;

  return (
    <div className="space-y-4 py-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border bg-card p-4"><p className="font-display text-3xl font-bold text-primary">{bnNum(list.length)}</p><p className="text-sm text-muted-foreground">মোট মতামত</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="font-display text-3xl font-bold text-primary">{bnNum(avg.toFixed(1))}</p><p className="text-sm text-muted-foreground">গড় রেটিং</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="font-display text-3xl font-bold text-primary">{bnNum(solvedPct)}%</p><p className="text-sm text-muted-foreground">সমাধানে সন্তুষ্ট</p></div>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {list.map((f) => (
          <li key={f.id} className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{(f.complaints as any)?.title ?? "—"}</p>
              <span className="flex items-center gap-1 text-sm">
                {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < f.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground"><span className="font-mono">{(f.complaints as any)?.tracking_no}</span> · সমাধান হয়েছে: {f.resolution_satisfied ? "হ্যাঁ" : "না"} · {bnDate(f.created_at)}</p>
            {f.feedback && <p className="mt-1 text-sm">{f.feedback}</p>}
          </li>
        ))}
        {!list.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">এখনো কোনো মতামত জমা পড়েনি।</li>}
      </ul>
    </div>
  );
}
