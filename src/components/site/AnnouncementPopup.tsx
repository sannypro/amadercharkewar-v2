import { useContent } from '@/lib/cms/ContentProvider';
import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Megaphone, AlertTriangle, Info, Wrench, BellRing } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type Announcement = {
  id: string;
  title_bn: string;
  title_en: string | null;
  body: string | null;
  type: "info" | "notice" | "warning" | "emergency" | "maintenance";
  image_url: string | null;
  cta_label: string | null;
  cta_link: string | null;
  frequency: "once_visitor" | "once_session" | "every_visit" | "interval";
  interval_hours: number | null;
  priority: number;
};

const typeIcon = { info: Info, notice: Megaphone, warning: AlertTriangle, emergency: BellRing, maintenance: Wrench } as const;
const typeStyle: Record<string, string> = {
  info: "text-primary",
  notice: "text-primary",
  warning: "text-warning",
  emergency: "text-destructive",
  maintenance: "text-muted-foreground",
};

function dismissed(a: Announcement): boolean {
  try {
    if (a.frequency === "every_visit") return false;
    if (a.frequency === "once_session") return !!sessionStorage.getItem(`ann-${a.id}`);
    const raw = localStorage.getItem(`ann-${a.id}`);
    if (!raw) return false;
    if (a.frequency === "once_visitor") return true;
    const at = Number(raw);
    return Date.now() - at < (a.interval_hours ?? 24) * 3600_000;
  } catch {
    return false;
  }
}

function dismiss(a: Announcement) {
  try {
    if (a.frequency === "once_session") sessionStorage.setItem(`ann-${a.id}`, "1");
    else if (a.frequency !== "every_visit") localStorage.setItem(`ann-${a.id}`, String(Date.now()));
  } catch { /* storage unavailable */ }
}

export function AnnouncementPopup() { const text = useContent(); 
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = pathname.startsWith("/admin");
  const { data } = useQuery({
    queryKey: ["announcements-active"],
    staleTime: 60_000,
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data } = await supabase.from("announcements")
        .select("id, title_bn, title_en, body, type, image_url, cta_label, cta_link, frequency, interval_hours, priority")
        .eq("status", "published")
        .or(`start_at.is.null,start_at.lte.${now}`)
        .or(`end_at.is.null,end_at.gte.${now}`)
        .order("priority", { ascending: false });
      return data as Announcement[] | null;
    },
  });
  const [current, setCurrent] = useState<Announcement | null>(null);

  useEffect(() => {
    const next = isAdmin ? null : (data ?? []).find((a) => !dismissed(a)) ?? null;
    setCurrent(next);
  }, [data, isAdmin]);

  if (!current) return null;
  const Icon = typeIcon[current.type] ?? Info;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) { dismiss(current); setCurrent(null); } }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className={`size-5 shrink-0 ${typeStyle[current.type]}`} />
            <span>{current.title_bn}</span>
          </DialogTitle>
          {current.title_en && <DialogDescription>{current.title_en}</DialogDescription>}
        </DialogHeader>
        {current.image_url && <img src={current.image_url} alt="" className="w-full rounded-lg" />}
        {current.body && <p className="whitespace-pre-wrap text-sm text-foreground/90">{current.body}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {current.cta_label && current.cta_link && (
            <Button asChild size="sm" onClick={() => dismiss(current)}>
              <a href={current.cta_link}>{current.cta_label}</a>
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => { dismiss(current); setCurrent(null); }}>{text("components.site.AnnouncementPopup.001", "বন্ধ করুন")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
