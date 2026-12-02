import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pageImageUrl } from "@/lib/imageSeo";

// The image sitemap and the ImageObject data must name the exact URL the
// page's <img src> carries, or Google sees two different images.
describe("pageImageUrl", () => {
  it("matches the src MediaImage renders for an ImageKit upload", () => {
    expect(pageImageUrl("https://ik.imagekit.io/shemoqmedi/listings/x/x-website-cover_ab.webp")).toBe(
      "https://www.shemoqmedi.space/_next/image?url=https%3A%2F%2Fik.imagekit.io%2Fshemoqmedi%2Flistings%2Fx%2Fx-website-cover_ab.webp%3Ftr%3Dorig-true&w=2560&q=90",
    );
  });

  it("uses the widest deviceSize, which next/image puts in src", () => {
    const config = readFileSync("next.config.ts", "utf8");
    const sizes = config.match(/deviceSizes:\s*\[([^\]]+)\]/)?.[1].split(",").map((n) => Number(n.trim()));
    expect(sizes?.at(-1)).toBe(2560);
    expect(config).toMatch(/contentDispositionType:\s*"inline"/);
  });
});
