import { useContent } from '@/lib/cms/ContentProvider';
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { safeUrl } from "@/lib/phase5/rules";
import { parseRichText } from "@/lib/phase5/richtext";

export type PageBlock = {
  type: "heading" | "paragraph" | "image" | "button" | "faq" | "gallery" | "video" | "document" | "notice" | "card" | "statistics" | "divider" | "columns" | "contact" | "map" | "reusable" | "rich_text" | "link" | "highlight";
  text?: string; url?: string; alt?: string; label?: string; id?: string; enabled?: boolean;
  items?: { text?: string; url?: string; alt?: string; label?: string }[];
};

/** Safe formatted text: **bold**, *italic*, "- " bullet lists, blank-line paragraphs. No raw HTML. */
function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-3">
      {parseRichText(text).map((blk, i) =>
        blk.kind === "list"
          ? <ul key={i} className="list-disc space-y-1 pl-6">{blk.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>
          : <p key={i} className="whitespace-pre-line">{renderInline(blk.text)}</p>,
      )}
    </div>
  );
}

function renderInline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    return <span key={i}>{part}</span>;
  });
}

function Block({ b }: { b: PageBlock }) { const text = useContent(); 
  const url = safeUrl(b.url ?? "");
  switch (b.type) {
    case "heading": return <h2 className="text-2xl font-bold">{b.text}</h2>;
    case "rich_text": case "reusable": return <RichText text={b.text ?? ""} />;
    case "paragraph": case "contact": return <p className="whitespace-pre-line">{b.text}</p>;
    case "divider": return <hr />;
    case "faq": return <details className="border-b py-3"><summary className="cursor-pointer font-medium">{b.label}</summary><p className="mt-2 whitespace-pre-line">{b.text}</p></details>;
    case "image": return url ? <figure><img src={url} alt={b.alt ?? ""} className="w-full rounded-lg" loading="lazy" />{b.text && <figcaption className="mt-1 text-sm text-muted-foreground">{b.text}</figcaption>}</figure> : null;
    case "gallery": return <div className="grid gap-3 sm:grid-cols-2">{b.items?.map((x, j) => { const u = safeUrl(x.url ?? ""); return u ? <img key={j} src={u} alt={x.alt ?? ""} loading="lazy" className="rounded-lg" /> : null; })}</div>;
    case "columns": return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(b.items ?? []).map((x, j) => <div key={j} className="rounded-xl border bg-card p-4">{x.label && <h3 className="mb-2 font-semibold">{x.label}</h3>}<RichText text={x.text ?? ""} /></div>)}
      </div>
    );
    case "statistics": return (
      <div>
        {b.label && <h2 className="mb-2 font-bold">{b.label}</h2>}
        {b.items?.length
          ? <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{b.items.map((x, j) => <div key={j} className="rounded-xl border bg-card p-4 text-center"><dt className="text-xs text-muted-foreground">{x.label}</dt><dd className="text-2xl font-bold text-primary">{x.text || text("components.site.PageBlocks.001", "তথ্য পাওয়া যায়নি")}</dd></div>)}</dl>
          : <p className="whitespace-pre-line">{b.text}</p>}
      </div>
    );
    case "highlight": return <aside className="rounded-xl border-2 border-primary/40 bg-primary/5 p-4"><p className="font-semibold">{b.label}</p><RichText text={b.text ?? ""} /></aside>;
    case "button": case "document": case "link": return url ? <Button asChild><a href={url} rel="noopener noreferrer">{b.label}</a></Button> : null;
    case "video": case "map": {
      let allowed = false;
      try { const u = new URL(url); allowed = u.protocol === "https:" && (b.type === "video" ? ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"] : ["www.google.com", "www.openstreetmap.org"]).includes(u.hostname); } catch { /* invalid */ }
      return allowed ? <iframe title={b.label ?? b.type} src={url} className="aspect-video w-full border" loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation" /> : null;
    }
    default: return <section className="border-l-2 border-primary bg-muted p-4"><h2 className="font-bold">{b.label}</h2><p className="whitespace-pre-line">{b.text}</p></section>;
  }
}

export function PageBlocks({ blocks }: { blocks: PageBlock[] }) {
  return <div className="space-y-5">{blocks.filter((b) => b.enabled !== false).map((b, i) => <Block key={b.id ?? String(i)} b={b} />)}</div>;
}
