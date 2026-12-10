import { useContent } from '@/lib/cms/ContentProvider';
import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { menuItemsQuery, siteSettingsQuery } from "@/lib/public-queries";
import { Menu, X, Landmark, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeatureFlags, usePageVisibility, flagState, pageVisible } from "@/lib/controls";
import { readColumns } from "@/components/admin/FooterColumnsEditor";
import { safeUrl } from "@/lib/phase5/rules";
import { AnnouncementPopup } from "@/components/site/AnnouncementPopup";
import { CitizenAssistant } from "@/components/site/CitizenAssistant";



export const DISCLAIMER = "আমাদের চরকেওয়ার একটি স্বাধীন নাগরিক উদ্যোগ। এটি কোনো সরকারি ওয়েবসাইট নয়।";

function useCustomMenu() {
  return useQuery(menuItemsQuery);
}

function useSiteSettings() {
  return useQuery(siteSettingsQuery);
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const text = useContent();
  const nav = [
  { to: "/complaints/new", label: text("components.site.SiteLayout.001", "অভিযোগ করুন"), flag: "complaint_submission", page: "complaints_new" },
  { to: "/track", label: text("components.site.SiteLayout.002", "অভিযোগ ট্র্যাক"), flag: "complaint_tracking", page: "track" },
  { to: "/villages", label: text("components.site.SiteLayout.003", "গ্রাম"), flag: "villages", page: "villages" },
  { to: "/representatives", label: text("components.site.SiteLayout.004", "জনপ্রতিনিধি"), flag: "representatives", page: "representatives" },
  { to: "/projects", label: text("components.site.SiteLayout.005", "উন্নয়ন প্রকল্প"), flag: "projects", page: "projects" },
  { to: "/budget", label: text("components.site.SiteLayout.006", "বাজেট"), flag: "budget", page: "budget" },
  { to: "/services", label: text("components.site.SiteLayout.007", "নাগরিক সেবা"), flag: "services", page: "services" },
  { to: "/questions", label: text("components.site.SiteLayout.008", "প্রশ্নোত্তর"), flag: "public_qa", page: "questions" },
  { to: "/notices", label: text("components.site.SiteLayout.009", "নোটিশ"), flag: "notices", page: "notices" },
  { to: "/news", label: text("components.site.SiteLayout.010", "সংবাদ"), flag: "news", page: "news" },
  { to: "/documents", label: text("components.site.SiteLayout.011", "নথি"), flag: "documents", page: "documents" },
  { to: "/emergency", label: text("components.site.SiteLayout.012", "জরুরি যোগাযোগ"), flag: "emergency", page: "emergency" },
  { to: "/my", label: text("components.site.SiteLayout.013", "আমার ড্যাশবোর্ড") },
] as const;
  const [open, setOpen] = useState(false);
  const locationHref = useLocation({ select: (location) => location.href });
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => { setOpen(false); }, [locationHref]);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeEscape); };
  }, [open]);
  const customMenu = useCustomMenu();
  const settings = useSiteSettings();
  const flags = useFeatureFlags();
  const pages = usePageVisibility();
  const siteName = text('components.site.SiteLayout.015', settings.data?.['site_name'] || "আমাদের চরকেওয়ার");
  const tagline = text('components.site.SiteLayout.016', settings.data?.['site_tagline'] || "আমার ইউনিয়ন, আমার অধিকার");
  const disclaimer = text('components.site.SiteLayout.014', settings.data?.['disclaimer'] || DISCLAIMER);
  const betaNotice = text('components.site.SiteLayout.017', settings.data?.['beta_notice'] || "বেটা সংস্করণ");
  const customItems = customMenu.data ?? [];
  const footerColumns = readColumns(settings.data?.['footer_columns']??'[]');
  const visibleNav = nav.filter((n) => {
    if (!("flag" in n)) return true;
    if (flagState(flags.data, n.flag) !== "enabled") return false;
    return pageVisible(pages.data, n.page).navVisible;
  });
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-signal px-4 py-1.5 text-center text-xs text-signal-foreground">
        {betaNotice} · {disclaimer}
      </div>
      <header ref={headerRef} className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              {settings.data?.['logo_url'] && safeUrl(settings.data['logo_url']) ? <img src={settings.data['logo_url']} alt="" className="size-8 object-contain"/> : <Landmark className="size-5" />}
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold text-primary-deep">{siteName}</span>
              <span className="block text-[11px] text-muted-foreground">{tagline}</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {visibleNav.slice(1, 7).map((n) => (
              <Link key={n.to} to={n.to} className="rounded-md px-2.5 py-1.5 text-sm text-foreground/80 hover:bg-muted" activeProps={{ className: "bg-muted text-primary-deep" }}>
                {n.label}
              </Link>
            ))}
            {customItems.slice(0, 3).map((m) => (
              <a key={m.id} href={m.url} className="rounded-md px-2.5 py-1.5 text-sm text-foreground/80 hover:bg-muted">{m.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {flagState(flags.data, "complaint_submission") === "enabled" && pageVisible(pages.data, "complaints_new").navVisible && (
              <Button asChild size="sm" variant="signal" className="hidden sm:inline-flex">
                <Link to="/complaints/new"><ShieldAlert /> {text("components.site.SiteLayout.018", " অভিযোগ করুন")}</Link>
              </Button>
            )}
            <Button size="icon" variant="ghost" aria-expanded={open} aria-controls="public-menu" aria-label={text("components.site.SiteLayout.019", "মেনু")} onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {open && (
          <nav id="public-menu" className="mx-auto grid max-w-6xl grid-cols-2 gap-1 border-t px-4 py-3 sm:grid-cols-3">
            {visibleNav.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">
                {n.label}
              </Link>
            ))}
            {customItems.map((m) => (
              <a key={m.id} href={m.url} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">{m.label}</a>
            ))}
            <Link to="/wards" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">{text("components.site.SiteLayout.020", "ওয়ার্ড")}</Link>
             <Link to="/search" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">{text("components.site.SiteLayout.021", "খুঁজুন")}</Link>
             <Link to="/about" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">{text("components.site.SiteLayout.022", "আমাদের সম্পর্কে")}</Link>
            <Link to="/contact" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">{text("components.site.SiteLayout.023", "যোগাযোগ")}</Link>
            <Link to="/admin" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted">{text("components.site.SiteLayout.024", "প্রশাসন")}</Link>
          </nav>
        )}
      </header>
      {open && <div data-testid="public-menu-backdrop" aria-hidden="true" className="fixed inset-0 z-30" onPointerDown={() => setOpen(false)} onClick={() => setOpen(false)} />}
      <main className="flex-1">{children}</main>
      <AnnouncementPopup />
      <CitizenAssistant />
      <footer className="mt-16 bg-primary-deep text-primary-foreground">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="font-display text-xl font-bold">{siteName}</p>
            <p className="mt-2 text-sm opacity-80">{text('components.site.SiteLayout.025', settings.data?.['footer_text'] || "চরকেওয়ার ইউনিয়ন, মুন্সীগঞ্জ সদর, মুন্সীগঞ্জ")}</p>
          </div>
          <div className="grid grid-cols-2 gap-1 text-sm opacity-90">
            {customItems.filter(m=>safeUrl(m.url)).map(m=><a key={m.id} href={m.url}>{m.label}</a>)}
            {footerColumns.map((c,i)=><section key={i}><h2 className="font-semibold">{c.title}</h2>{c.links.filter(l=>safeUrl(l.url)).map((l,j)=><a key={j} className="block py-1" href={l.url}>{l.label}</a>)}</section>)}
            {!footerColumns.length&&<Link to="/about">{text("components.site.SiteLayout.026", "আমাদের সম্পর্কে")}</Link>}
            <Link to="/contact">{text("components.site.SiteLayout.027", "যোগাযোগ")}</Link>
            <Link to="/privacy">{text("components.site.SiteLayout.028", "গোপনীয়তা নীতি")}</Link>
            <Link to="/terms">{text("components.site.SiteLayout.029", "ব্যবহারের শর্ত")}</Link>
            <Link to="/documents">{text("components.site.SiteLayout.030", "নথি ভাণ্ডার")}</Link>
            <Link to="/admin">{text("components.site.SiteLayout.031", "প্রশাসন")}</Link>
          </div>
          <div className="space-y-3">
            {settings.data?.['contact_email'] && <p>{settings.data['contact_email']}</p>}
            {settings.data?.['contact_phone'] && <p>{settings.data['contact_phone']}</p>}
            {settings.data?.['footer_address'] && <p>{settings.data['footer_address']}</p>}
            <p className="rounded-lg border border-primary-foreground/20 p-4 text-sm">{disclaimer}</p>
            {settings.data?.['footer_copyright'] && <p>{settings.data['footer_copyright']}</p>}
          </div>
        </div>
      </footer>
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string | undefined; children?: ReactNode }) {
  return (
    <section className="bg-hero text-primary-foreground">
      <div className="hero-grain">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl opacity-85">{subtitle}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-card p-8 text-center">
      <p className="font-semibold">{title}</p>
      {body && <p className="mt-1 text-sm text-muted-foreground">{body}</p>}
    </div>
  );
}

export function Container({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>;
}
