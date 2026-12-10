import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  LayoutDashboard, ShieldAlert, MessageSquareQuote, HeartHandshake, Home, FileText, Menu as MenuIcon,
  Newspaper, Image, MapPin, Users, Landmark, UserCog, KeyRound, History, ScrollText, Settings, Search,
  ToggleLeft, Eye, Megaphone, LogOut, PanelLeftClose, PanelLeftOpen, FolderKanban, Wallet, HandHeart, FolderOpen,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { meta } from "@/components/site/StaticPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { NextPhase, OverviewAdmin, SeoAdmin, SettingsAdmin, WardsAdmin } from "@/components/admin/AdminSections";
import { ComplaintsAdmin } from "@/components/admin/ComplaintsAdmin";
import { QuestionsAdmin } from "@/components/admin/QuestionsAdmin";
import { FeedbackAdmin } from "@/components/admin/FeedbackAdmin";
import { NotificationsBell, useAdminBadges } from "@/components/admin/NotificationsBell";
import { HomepageAdmin } from "@/components/admin/HomepageAdmin";
import { PagesAdmin } from "@/components/admin/PagesAdmin";
import { MenusAdmin } from "@/components/admin/MenusAdmin";
import { RepsAdmin } from "@/components/admin/RepsAdmin";
import { NewsAdmin } from "@/components/admin/NewsAdmin";
import { MediaAdmin } from "@/components/admin/MediaAdmin";
import { TeamAdmin } from "@/components/admin/TeamAdmin";
import { PermissionsAdmin } from "@/components/admin/PermissionsAdmin";
import { VersionsAdmin } from "@/components/admin/VersionsAdmin";
import { DashboardHome } from "@/components/admin/DashboardHome";
import { AuditAdmin } from "@/components/admin/AuditAdmin";
import { WebsiteControlsAdmin } from "@/components/admin/WebsiteControlsAdmin";
import { PageVisibilityAdmin } from "@/components/admin/PageVisibilityAdmin";
import { AnnouncementsAdmin } from "@/components/admin/AnnouncementsAdmin";
import { ContactContentEditor } from "@/components/admin/ContactContentEditor";
import { AllContentAdmin } from "@/components/admin/AllContentAdmin";
import { CivicAdmin, ContentSettingsAdmin } from "@/components/admin/CivicAdmin";
import { bnDate, bnNum } from "@/lib/bn";
import { canAccessAdminSection } from '@/lib/admin-section-access';

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => meta("প্রশাসন", "আমাদের চরকেওয়ার প্রশাসনিক প্যানেল।"),
  component: Admin,
});

type Section = { id: string; label: string; icon: any };
type Group = { label: string; sections: Section[] };

const GROUPS: Group[] = [
  {
    label: "ড্যাশবোর্ড",
    sections: [
      { id: "home", label: "সারসংক্ষেপ", icon: LayoutDashboard },
      { id: "overview", label: "পরিসংখ্যান", icon: LayoutDashboard },
    ],
  },
  {
    label: "নাগরিক ব্যবস্থাপনা",
    sections: [
      { id: "complaints", label: "অভিযোগ", icon: ShieldAlert },
      { id: "questions", label: "প্রশ্নোত্তর", icon: MessageSquareQuote },
      { id: "feedback", label: "নাগরিক মতামত", icon: HeartHandshake },
    ],
  },
  {
    label: "ওয়েবসাইট কনটেন্ট",
    sections: [
      { id: "all-content", label: "সব ওয়েবসাইট কনটেন্ট", icon: FileText },
      { id: "homepage", label: "হোমপেজ", icon: Home },
      { id: "footer", label: "ফুটার", icon: FileText },
      { id: "contact-content", label: "যোগাযোগ পাতা", icon: FileText },
      { id: "terms", label: "ঐতিহাসিক মেয়াদ", icon: History },
      { id: "progress", label: "প্রকল্প অগ্রগতি", icon: FolderKanban },
      { id: "categories", label: "প্রকল্প বিভাগ", icon: FolderKanban },
      { id: "years", label: "অর্থবছর", icon: Wallet },
      { id: "pages", label: "পেজ", icon: FileText },
      { id: "menus", label: "মেনু", icon: MenuIcon },
      { id: "news", label: "সংবাদ ও নোটিশ", icon: Newspaper },
      { id: "media", label: "মিডিয়া", icon: Image },
    ],
  },
  {
    label: "ইউনিয়ন তথ্য",
    sections: [
      { id: "wards", label: "ওয়ার্ড", icon: MapPin },
      { id: "villages", label: "গ্রাম", icon: Landmark },
      { id: "reps", label: "জনপ্রতিনিধি", icon: Users },
    ],
  },
  {
    label: "টিম ও নিরাপত্তা",
    sections: [
      { id: "team", label: "টিম", icon: UserCog },
      { id: "permissions", label: "অনুমতি", icon: KeyRound },
      { id: "versions", label: "সংস্করণ ইতিহাস", icon: History },
      { id: "audit", label: "অডিট লগ", icon: ScrollText },
    ],
  },
  {
    label: "সেটিংস",
    sections: [
      { id: "controls", label: "ওয়েবসাইট নিয়ন্ত্রণ", icon: ToggleLeft },
      { id: "visibility", label: "পেজ দৃশ্যমানতা", icon: Eye },
      { id: "announcements", label: "ঘোষণা ও পপআপ", icon: Megaphone },
      { id: "settings", label: "সেটিংস", icon: Settings },
      { id: "seo", label: "SEO", icon: Search },
    ],
  },
  {
    label: "উন্নয়ন ও অর্থ",
    sections: [
      { id: "projects", label: "প্রকল্প", icon: FolderKanban },
      { id: "finance", label: "আর্থিক", icon: Wallet },
      { id: "services", label: "নাগরিক সেবা", icon: HandHeart },
      { id: "documents", label: "নথি", icon: FolderOpen },
    ],
  },
];

function Admin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [section, setSection] = useState("home");
  const [drawer, setDrawer] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [search, setSearch] = useState("");
  const roles = useQuery({
    queryKey: ["my-roles"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user?.id ?? "");
      const { data: exists } = await supabase.rpc("super_admin_exists");
      const userRoles = (data ?? []).map(r => r.role);
      const grants = userRoles.length ? await supabase.from('role_permissions').select('permission').in('role', userRoles) : null;
      if (grants?.error) throw grants.error;
      return { roles: userRoles.map(String), permissions: (grants?.data ?? []).map(p => p.permission), adminExists: !!exists, email: u.user?.email, id: u.user?.id ?? "" };
    },
  });

  const isSuper = !!roles.data?.roles.includes("super_admin");
  const badges = useAdminBadges(roles.data?.id, isSuper);

  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (roles.isLoading) return <div className="grid min-h-screen place-items-center"><p className="text-muted-foreground">লোড হচ্ছে…</p></div>;
  const r = roles.data;
  if (!r) return <p>অ্যাকাউন্টের তথ্য লোড হয়নি।</p>;
  const isStaff = isSuper || r.roles.some((x) => ["moderator", "editor", "content_editor", "complaint_reviewer"].includes(x));
  if (!isStaff)
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-6 text-center">
          <p>{r.email} হিসেবে লগইন করা আছেন। আপনার কোনো প্রশাসনিক অনুমতি নেই।</p>
          {!r.adminExists && (
            <Button onClick={async () => {
              const { data } = await supabase.rpc("claim_super_admin");
              if (data) { toast.success("আপনি এখন প্রধান প্রশাসক।"); roles.refetch(); } else toast.error("সম্ভব হয়নি।");
            }}>প্রকল্পের মালিক হিসেবে প্রধান প্রশাসক হোন</Button>
          )}
          <Button variant="outline" onClick={signOut}>লগআউট</Button>
        </div>
      </div>
    );

  const badgeFor = (id: string) => {
    const n = id === "complaints" ? badges.data?.complaints : id === "questions" ? badges.data?.questions : 0;
    return n ? <span className="ml-auto rounded-full bg-signal px-1.5 py-0.5 text-[10px] font-bold text-signal-foreground">{bnNum(n)}</span> : null;
  };

  const canOpen = (id: string) => canAccessAdminSection(id, isSuper, r.permissions);
  const activeSection = canOpen(section) ? section : 'home';

  const visibleGroups = GROUPS.map((g) => ({
    ...g,
    sections: g.sections.filter((s) => canOpen(s.id) && (!search || s.label.includes(search))),
  })).filter((g) => g.sections.length);

  const currentLabel = GROUPS.flatMap((g) => g.sections).find((s) => s.id === section)?.label ?? "";

  const navContent = (
    <nav className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="মডিউল খুঁজুন…" className="h-9" aria-label="মডিউল খুঁজুন" />
      {visibleGroups.map((g) => (
        <div key={g.label}>
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.label}</p>
          <ul className="space-y-0.5">
            {g.sections.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => { setSection(s.id); setDrawer(false); }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm ${section === s.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                  aria-current={section === s.id ? "page" : undefined}
                >
                  <s.icon className="size-4 shrink-0" />
                  <span className="min-w-0 truncate">{s.label}</span>
                  {badgeFor(s.id)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
          <Button size="icon" variant="ghost" className="lg:hidden" aria-label="মেনু" onClick={() => setDrawer(true)}><MenuIcon className="size-5" /></Button>
          <Button size="icon" variant="ghost" className="hidden lg:inline-flex" aria-label="সাইডবার" onClick={() => setSidebar(!sidebar)}>
            {sidebar ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold text-primary-deep">প্রশাসন{currentLabel ? ` · ${currentLabel}` : ""}</p>
          </div>
          <NotificationsBell userId={r.id} onNavigate={() => { if (canOpen("complaints")) setSection("complaints"); }} />
          <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:inline">{r.email}</span>
          <Button size="icon" variant="ghost" aria-label="লগআউট" onClick={signOut}><LogOut className="size-4" /></Button>
        </div>
      </header>

      <div className="flex flex-1">
        {sidebar && (
          <aside className="sticky top-[53px] hidden h-[calc(100vh-53px)] w-60 shrink-0 border-r bg-sidebar lg:block">
            {navContent}
          </aside>
        )}
        <Sheet open={drawer} onOpenChange={setDrawer}>
          <SheetContent side="left" className="w-72 p-0" onPointerDownOutside={() => setDrawer(false)}>
            <SheetHeader className="border-b px-4 py-3"><SheetTitle>প্রশাসন মেনু</SheetTitle></SheetHeader>
            <div className="h-[calc(100%-57px)]">{navContent}</div>
          </SheetContent>
        </Sheet>

        <main className="min-w-0 flex-1 px-3 py-4 sm:px-6">
          <div className="mx-auto max-w-5xl">
            {activeSection === "home" && <DashboardHome userId={r.id} isSuper={isSuper} email={r.email} onOpen={(id) => { if (canOpen(id)) setSection(id); }} />}
            {activeSection === "all-content" && canOpen("all-content") && <AllContentAdmin />}
            {activeSection === "footer" && canOpen("footer") && <ContentSettingsAdmin section="footer" />}
            {activeSection === "contact-content" && canOpen("contact-content") && <ContactContentEditor />}
            {activeSection === "terms" && canOpen("terms") && <CivicAdmin table="representative_terms" />}
            {activeSection === "progress" && canOpen("progress") && <CivicAdmin table="project_progress_updates" />}
            {activeSection === "categories" && canOpen("categories") && <CivicAdmin table="project_categories" />}
            {activeSection === "years" && canOpen("years") && <CivicAdmin table="financial_years" />}
            {activeSection === "overview" && canOpen("overview") && <OverviewAdmin />}
            {activeSection === "complaints" && <ComplaintsAdmin isSuper={isSuper} myId={r.id} />}
            {activeSection === "questions" && <QuestionsAdmin isSuper={isSuper} myId={r.id} />}
            {activeSection === "feedback" && canOpen("feedback") && <FeedbackAdmin />}
            {activeSection === "homepage" && canOpen("homepage") && <HomepageAdmin />}
            {activeSection === "pages" && canOpen("pages") && <PagesAdmin />}
            {activeSection === "menus" && canOpen("menus") && <MenusAdmin />}
            {activeSection === "news" && canOpen("news") && <NewsAdmin />}
            {activeSection === "media" && canOpen("media") && <MediaAdmin />}
            {activeSection === "wards" && canOpen("wards") && <WardsAdmin />}
            {activeSection === "villages" && canOpen("villages") && <VillagesAdmin />}
            {activeSection === "reps" && canOpen("reps") && <CivicAdmin table="representatives" />}
            {activeSection === "team" && canOpen("team") && <TeamAdmin />}
            {activeSection === "permissions" && canOpen("permissions") && <PermissionsAdmin />}
            {activeSection === "versions" && canOpen("versions") && <VersionsAdmin />}
            {activeSection === "audit" && canOpen("audit") && <AuditAdmin />}
            {activeSection === "controls" && canOpen("controls") && <WebsiteControlsAdmin />}
            {activeSection === "visibility" && canOpen("visibility") && <PageVisibilityAdmin />}
            {activeSection === "announcements" && canOpen("announcements") && <AnnouncementsAdmin />}
            {activeSection === "settings" && canOpen("settings") && <SettingsAdmin />}
            {activeSection === "seo" && canOpen("seo") && <SeoAdmin />}
            {activeSection === "projects" && canOpen("projects") && <CivicAdmin table="projects" />}
            {activeSection === "finance" && canOpen("finance") && <CivicAdmin table="financial_records" />}
            {activeSection === "services" && canOpen("services") && <PagesAdmin />}
            {activeSection === "documents" && canOpen("documents") && <CivicAdmin table="documents" />}
          </div>
        </main>
      </div>
    </div>
  );
}

function VillagesAdmin() {
  const qc = useQueryClient();
  const wardsList = useQuery({ queryKey: ['admin-wards-list'], queryFn: async () => { const {data,error} = await supabase.from('wards').select('id,number,name_bn').order('number'); if(error) throw error; return data ?? []; } });
  const { data, refetch } = useQuery({
    queryKey: ["admin-villages"],
    queryFn: async () => (await supabase.from("villages").select("*, wards(number)").order("name_bn")).data ?? [],
  });
  const [edit, setEdit] = useState<any>(null);
  const [q, setQ] = useState("");
  if (edit)
    return (
      <div className="space-y-3 py-4">
        <Input aria-label="গ্রামের বাংলা নাম" placeholder="গ্রামের বাংলা নাম" value={edit.name_bn} onChange={(e) => setEdit({ ...edit, name_bn: e.target.value })} />
        <Input aria-label="গ্রামের স্লাগ" placeholder="অনন্য স্লাগ" value={edit.slug ?? ''} onChange={e => setEdit({ ...edit, slug: e.target.value })} />
        <select aria-label="গ্রামের ওয়ার্ড" value={edit.ward_id ?? ''} onChange={e => setEdit({ ...edit, ward_id: e.target.value })} className="h-9 w-full rounded-md border bg-background px-2"><option value="">ওয়ার্ড নির্বাচন করুন</option>{wardsList.data?.map(w => <option key={w.id} value={w.id}>ওয়ার্ড {bnNum(w.number)} — {w.name_bn}</option>)}</select>
        <Input value={edit.name_en ?? ""} placeholder="ইংরেজি নাম" onChange={(e) => setEdit({ ...edit, name_en: e.target.value })} />
        {(["description", "public_facilities", "education", "health", "infrastructure"] as const).map((k) => (
          <Textarea key={k} value={edit[k] ?? ""} placeholder={k} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
        ))}
        <Input value={edit.source_url ?? ""} placeholder="তথ্যসূত্র URL" onChange={(e) => setEdit({ ...edit, source_url: e.target.value })} />
        <select value={edit.verification_status} onChange={(e) => setEdit({ ...edit, verification_status: e.target.value })} className="h-9 rounded-md border bg-background px-2">
          <option value="unverified">যাচাই করা হয়নি</option><option value="preliminary">প্রাথমিক</option><option value="verified">যাচাইকৃত</option>
        </select>
        <div className="flex gap-2">
          <Button onClick={async () => {
            const { wards, id, created_at, updated_at, ...rest } = edit;
            if (!rest.name_bn?.trim() || !rest.slug?.trim() || !rest.ward_id) { toast.error('নাম, অনন্য স্লাগ ও ওয়ার্ড দিন।'); return; }
            const row = { ...rest, name_bn: rest.name_bn.trim(), slug: rest.slug.trim() };
            const { data: saved, error } = id ? await supabase.from("villages").update(row).eq("id", id).select('id') : await supabase.from('villages').insert(row).select('id');
            if (error || !saved?.length) { toast.error(error?.message ?? "সংরক্ষণ হয়নি"); return; }
            toast.success("সংরক্ষিত"); setEdit(null); refetch(); qc.invalidateQueries({queryKey:['civic-public']}); qc.invalidateQueries({queryKey:['villages']});
          }}>সংরক্ষণ</Button>
          <Button variant="outline" onClick={() => setEdit(null)}>বাতিল</Button>
        </div>
      </div>
    );
  const list = (data ?? []).filter((v) => !q || v.name_bn.includes(q) || (v.name_en ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="py-4">
      <Button className="mb-3" onClick={() => setEdit({name_bn:'',name_en:'',slug:'',ward_id:'',verification_status:'unverified'})}>নতুন গ্রাম যোগ করুন</Button>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="গ্রাম খুঁজুন…" className="mb-3 max-w-xs" />
      <ul className="divide-y">
        {list.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0 truncate">{v.name_bn} <span className="text-xs text-muted-foreground">ও. {v.wards?.number} · {v.slug}</span></span>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setEdit(v)}>সম্পাদনা</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

