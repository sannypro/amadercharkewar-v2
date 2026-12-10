export type RichBlock = { kind: "para"; text: string } | { kind: "list"; items: string[] };

/** Splits plain text into paragraphs and "- " bullet lists. Never produces HTML. */
export function parseRichText(text: string): RichBlock[] {
  const out: RichBlock[] = [];
  for (const chunk of text.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").filter((l) => l.trim());
    if (!lines.length) continue;
    if (lines.every((l) => /^\s*[-•]\s+/.test(l))) out.push({ kind: "list", items: lines.map((l) => l.replace(/^\s*[-•]\s+/, "")) });
    else out.push({ kind: "para", text: lines.join("\n") });
  }
  return out;
}
