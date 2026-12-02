import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { imagekitOriginal, optimizedImageUrl } from "@/lib/imageLoader";
import { MEDIA_QUALITY } from "@/components/site/MediaImage";
import nextConfig from "../next.config";

const IK = "https://ik.imagekit.io/shemoqmedi/listings/floema/floema-website-cover-mockup_ab12.webp";

describe("listing images are fetched as uploaded and shown at quality 90", () => {
  it("asks ImageKit for the uploaded file itself (no default re-compression)", () => {
    expect(imagekitOriginal(IK)).toBe(`${IK}?tr=orig-true`);
    // A URL that already carries a transformation, or isn't ours, is left alone.
    expect(imagekitOriginal(`${IK}?tr=w-640`)).toBe(`${IK}?tr=w-640`);
    expect(imagekitOriginal("https://example.com/a.webp")).toBe("https://example.com/a.webp");
    expect(imagekitOriginal("/icons/crow-192.png")).toBe("/icons/crow-192.png");
  });

  it("hand-built optimiser URLs use the original and quality 90", () => {
    const url = new URL(optimizedImageUrl(IK, 1920), "https://www.shemoqmedi.space");
    expect(url.pathname).toBe("/_next/image");
    expect(url.searchParams.get("url")).toBe(`${IK}?tr=orig-true`);
    expect(url.searchParams.get("q")).toBe("90");
    expect(url.searchParams.get("w")).toBe("1920");
  });

  it("90 is an allowed optimiser quality, and MediaImage uses it unless told otherwise", () => {
    expect(MEDIA_QUALITY).toBe(90);
    expect(nextConfig.images?.qualities).toContain(MEDIA_QUALITY);
    const src = readFileSync("components/site/MediaImage.tsx", "utf8");
    expect(src).toContain("quality={quality ?? MEDIA_QUALITY}");
    expect(src).toContain("imagekitOriginal(src)");
  });
});
