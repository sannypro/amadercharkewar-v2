import { describe, expect, it } from "vitest";
import { parseRichText } from "./richtext";

describe("parseRichText", () => {
  it("splits paragraphs and bullet lists", () => {
    expect(parseRichText("প্রথম\n\n- এক\n- দুই")).toEqual([{ kind: "para", text: "প্রথম" }, { kind: "list", items: ["এক", "দুই"] }]);
  });
  it("keeps html-like text as plain text", () => {
    expect(parseRichText("<script>x</script>")).toEqual([{ kind: "para", text: "<script>x</script>" }]);
  });
});
