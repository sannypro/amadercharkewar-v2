import { RouteLoadError } from "@/components/site/RouteLoadError";
import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ShieldAlert, FileSearch, MapPin, Users, HardHat, MessageCircleQuestion, Megaphone, ArrowRight } from "lucide-react";
import heroImg from "@/assets/hero-char.jpg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Container, EmptyState } from "@/components/site/SiteLayout";
import { bnNum, bnDate, statusLabel } from "@/lib/bn";
import { preload, siteSettingsQuery, homepageSectionsQuery } from "@/lib/public-queries";
import { villagesQuery, statsQuery, publishedQuery, publicComplaintsQuery } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: text("routes.index.001", "আমাদের চরকেওয়ার — আমার ইউনিয়ন, আমার অধিকার") },
      { name: "description", content: text("routes.index.002", "চরকেওয়ার ইউনিয়নের নাগরিকদের অভিযোগ, উন্নয়ন প্রকল্প, বাজেট ও গ্রামভিত্তিক তথ্যের স্বাধীন প্ল্যাটফর্ম।") },
      { property: "og:title", content: text("routes.index.003", "আমাদের চরকেওয়ার") },
      { property: "og:description", content: text("routes.index.004", "চরকেওয়ার ইউনিয়নের স্বাধীন নাগরিক জবাবদিহি প্ল্যাটফর্ম।") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }); },
  loader: ({ context }) => preload([context.queryClient.ensureQueryData(statsQuery), context.queryClient.ensureQueryData(villagesQuery), context.queryClient.ensureQueryData(publishedQuery("notices", 4)), context.queryClient.ensureQueryData(publishedQuery("projects", 3)), context.queryClient.ensureQueryData(publicComplaintsQuery()), context.queryClient.ensureQueryData(siteSettingsQuery), context.queryClient.ensureQueryData(homepageSectionsQuery)]),
  errorComponent: RouteLoadError,
  notFoundComponent: RouteLoadError,
  component: Index,
});

function Index() {
  const text = useContent();

  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const stats = useSuspenseQuery(statsQuery);
  const villages = useSuspenseQuery(villagesQuery);
  const notices = useSuspenseQuery(publishedQuery("notices", 4));
  const projects = useSuspenseQuery(publishedQuery("projects", 3));
  const complaints = useSuspenseQuery(publicComplaintsQuery());
  const settings = useSuspenseQuery(siteSettingsQuery);
  const customSections = useSuspenseQuery(homepageSectionsQuery);
  const hero = {
    location: text('routes.index.005', settings.data?.['hero_location'] || "চরকেওয়ার ইউনিয়ন · মুন্সীগঞ্জ সদর"),
    title: text('routes.index.006', settings.data?.['hero_title'] || "আমাদের চরকেওয়ার"),
    subtitle: text('routes.index.007', settings.data?.['hero_subtitle'] || "আমার ইউনিয়ন, আমার অধিকার"),
    intro: text('routes.index.008', settings.data?.['hero_intro'] || "অভিযোগ জানান, অগ্রগতি দেখুন, উন্নয়নের হিসাব জানুন — নাগরিকদের জন্য, নাগরিকদের দ্বারা।"),
    image: settings.data?.['hero_image'] || "",
  };

  const statItems = [
    { label: text("routes.index.009", "ওয়ার্ড"), v: stats.data?.wards },
    { label: text("routes.index.010", "গ্রাম (তালিকাভুক্ত)"), v: stats.data?.villages },
    { label: text("routes.index.011", "মোট অভিযোগ জমা"), v: stats.data?.complaints_total },
    { label: text("routes.index.012", "সমাধান হয়েছে"), v: stats.data?.complaints_resolved },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-primary-deep text-primary-foreground">
        <img src={hero.image || heroImg} alt={text("routes.index.013", "চরকেওয়ারের নদীতীরের গ্রাম")} width={1600} height={912} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-hero opacity-80" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-sm tracking-wide opacity-80">{hero.location}</p>
          <h1 className="mt-2 text-4xl font-bold sm:text-6xl">{hero.title}</h1>
          <p className="mt-3 text-xl sm:text-2xl opacity-90">{hero.subtitle}</p>
          <p className="mt-4 max-w-xl opacity-85">{hero.intro}</p>
          <form
            className="mt-6 flex max-w-lg gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/search", search: { q } });
            }}
          >
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={text("routes.index.014", "গ্রাম, প্রকল্প বা তথ্য খুঁজুন…")} className="h-11 bg-background text-foreground" />
            <Button type="submit" variant="hero" size="lg" className="h-11" aria-label={text("routes.index.015", "খুঁজুন")}><Search /></Button>
          </form>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="signal" size="lg"><Link to="/complaints/new"><ShieldAlert /> {text("routes.index.016", " অভিযোগ করুন")}</Link></Button>
            <Button asChild variant="heroOutline" size="lg"><Link to="/track"><FileSearch /> {text("routes.index.017", " অভিযোগ ট্র্যাক করুন")}</Link></Button>
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-8 grid max-w-6xl grid-cols-2 gap-3 px-4 sm:grid-cols-4">
        {statItems.map((s) => (
          <div key={s.label} className="relative rounded-xl border bg-card p-4 shadow-soft">
            <p className="font-display text-3xl font-bold text-primary">{s.v === undefined ? "…" : bnNum(s.v)}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Container>
        <section className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold">{text("routes.index.018", "চরকেওয়ার ইউনিয়ন")}</h2>
            <p className="mt-2 text-muted-foreground">
              {text("routes.index.019", "মুন্সীগঞ্জ সদর উপজেলার চরকেওয়ার ইউনিয়ন ৯টি ওয়ার্ড নিয়ে গঠিত। এই প্ল্যাটফর্মে প্রকাশিত প্রতিটি তথ্যের উৎস ও যাচাই অবস্থা উল্লেখ করা হয়। কোনো তথ্য বানানো হয় না।")}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { to: "/representatives", icon: Users, label: text("routes.index.020", "জনপ্রতিনিধি") },
              { to: "/projects", icon: HardHat, label: text("routes.index.021", "উন্নয়ন প্রকল্প") },
              { to: "/questions", icon: MessageCircleQuestion, label: text("routes.index.022", "প্রশ্ন করুন") },
              { to: "/notices", icon: Megaphone, label: text("routes.index.023", "নোটিশ") },
            ].map((c) => (
              <Link key={c.to} to={c.to} className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary">
                <c.icon className="size-5 text-primary" /> <span className="font-medium">{c.label}</span>
              </Link>
            ))}
          </div>
        </section>

        <Section title={text("routes.index.024", "গ্রাম পরিচিতি")} to="/villages">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(villages.data ?? []).map((v) => (
              <Link key={v.id} to="/villages/$slug" params={{ slug: v.slug }} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-sm hover:border-primary">
                <MapPin className="size-4 shrink-0 text-primary" />
                <span className="truncate">{v.name_bn}</span>
                <span className="ml-auto text-xs text-muted-foreground">{text("routes.index.025", "ও. ")}{bnNum(v.wards?.number)}</span>
              </Link>
            ))}
          </div>
        </Section>

        <div className="grid gap-8 md:grid-cols-2">
          <Section title={text("routes.index.026", "সাম্প্রতিক প্রকাশিত অভিযোগ")} to="/complaints">
            {complaints.data?.length ? (
              <ul className="space-y-2">
                {complaints.data.slice(0, 4).map((c) => (
                  <li key={c.id} className="rounded-lg border bg-card p-3">
                    <p className="font-medium">{c.title}</p>
                    <p className="text-xs text-muted-foreground">{c.villages?.name_bn} · {statusLabel[c.status]} · {bnDate(c.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={text("routes.index.027", "এখনো কোনো অভিযোগ প্রকাশিত হয়নি")} body={text("routes.index.028", "যাচাই ও মডারেশনের পরেই অভিযোগ প্রকাশিত হয়।")} />
            )}
          </Section>
          <Section title={text("routes.index.029", "সর্বশেষ নোটিশ")} to="/notices">
            {notices.data?.length ? (
              <ul className="space-y-2">
                {notices.data.map((n) => (
                  <li key={n.id} className="rounded-lg border bg-card p-3">
                    <p className="font-medium">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{bnDate(n.published_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={text("routes.index.030", "এখনো কোনো নোটিশ নেই")} />
            )}
          </Section>
        </div>

        {(customSections.data ?? []).map((s) => (
          <section key={s.id} className="mt-12 rounded-2xl border bg-card p-6 sm:p-8">
            {s.image_url && <img src={s.image_url} alt={s.heading ?? ""} className="mb-4 max-h-64 w-full rounded-xl object-cover" loading="lazy" />}
            {s.heading && <h2 className="text-2xl font-bold">{s.heading}</h2>}
            {s.body && <p className="mt-2 whitespace-pre-line text-muted-foreground">{s.body}</p>}
            {s.cta_label && s.cta_link && (
              <Button asChild className="mt-4">
                {s.cta_link.startsWith("/") ? <Link to={s.cta_link}>{s.cta_label}</Link> : <a href={s.cta_link} target="_blank" rel="noopener noreferrer">{s.cta_label}</a>}
              </Button>
            )}
          </section>
        ))}

        <Section title={text("routes.index.031", "উন্নয়ন প্রকল্প")} to="/projects">
          {projects.data?.length ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {projects.data.map((p) => (
                <div key={p.id} className="rounded-lg border bg-card p-4"><p className="font-medium">{p.title}</p><p className="text-xs text-muted-foreground">{p.status}</p></div>
              ))}
            </div>
          ) : (
            <EmptyState title={text("routes.index.032", "যাচাইকৃত প্রকল্পের তথ্য শীঘ্রই যুক্ত হবে")} body={text("routes.index.033", "শুধুমাত্র নথিভুক্ত ও উৎসসহ প্রকল্প প্রকাশ করা হবে।")} />
          )}
        </Section>
      </Container>
    </>
  );
}

function Section({ title, to, children }: { title: string; to: string; children: React.ReactNode }) {
  const text = useContent();

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-2xl font-bold">{title}</h2>
        <Link to={to} className="flex items-center gap-1 text-sm text-primary">{text("routes.index.034", "সব দেখুন ")}<ArrowRight className="size-4" /></Link>
      </div>
      {children}
    </section>
  );
}
