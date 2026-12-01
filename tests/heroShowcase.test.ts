import { describe, expect, it } from "vitest";
import type { PublicListing } from "@/convex-helpers-api";
import { showcaseFrames } from "@/components/listing/HeroShowcase";

const TODAY = "2026-12-01";

function site(slug: string, extra: Partial<PublicListing> = {}): PublicListing {
  return {
    slug,
    title: slug,
    awards: [],
    coverUrl: `https://ik.imagekit.io/x/${slug}.webp`,
    finalScore: 7,
    publishedAt: 1,
    showcaseRank: null,
    ...extra,
  } as unknown as PublicListing;
}

describe("home cards under the header", () => {
  it("shows two cards when there is no Best Solo Creation yet (production today)", () => {
    const sotd = site("irakli", { awards: ["SOTD", "HM"], sotdDay: TODAY } as Partial<PublicListing>);
    const frames = showcaseFrames([sotd, site("mowa", { finalScore: 7.5 }), site("karlikova")], TODAY);
    expect(frames.map((f) => f.listing.slug)).toEqual(["irakli", "mowa"]);
    expect(frames[0].label).toContain("Site of the Day");
  });

  it("uses the two sites chosen in the admin, left then right", () => {
    const frames = showcaseFrames(
      [site("a"), site("b", { showcaseRank: 2 }), site("c", { showcaseRank: 1, awards: ["HM"] })],
      TODAY,
    );
    expect(frames.map((f) => f.listing.slug)).toEqual(["c", "b"]);
    expect(frames[0].label).toBe("Honorable Mention");
    expect(frames[1].label).toBe("Featured");
  });

  it("fills an empty card automatically, never repeating a site", () => {
    const sotd = site("irakli", { awards: ["SOTD"], sotdDay: TODAY } as Partial<PublicListing>);
    const frames = showcaseFrames([sotd, site("chosen", { showcaseRank: 1 })], TODAY);
    expect(frames.map((f) => f.listing.slug)).toEqual(["chosen", "irakli"]);
  });
});
