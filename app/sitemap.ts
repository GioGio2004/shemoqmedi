import type { MetadataRoute } from "next";
import type { PublicListing } from "@/convex-helpers-api";
import { MIN_INDEXABLE, MIN_INDEXABLE_COLLECTION, routedCollections } from "@/lib/collections";
import { SOTD_PATH, sotdWinners } from "@/lib/sotd";
import { getAwardSlugs, getCreators, getJurorSlugs, getPublicListings, getPublicSlugs } from "@/lib/listings";
import { listingImageUrls, listingVideo, pageImageUrl } from "@/lib/imageSeo";
import { absoluteUrl } from "@/lib/site";
import { escapeSitemap } from "@/lib/sitemapXml";
import { KA_PAGES, kaTwinOf } from "@/lib/kaPages";

/** hreflang for an English page and its Georgian translation (lib/kaPages.ts), on both entries. */
function pairAlternates(en: string) {
  const ka = kaTwinOf(en);
  return ka ? { alternates: { languages: { en: absoluteUrl(en), ka: absoluteUrl(ka) } } } : {};
}

// Convex reads are POST requests, which Next treats as uncacheable; force-static
// keeps the page static (ISR) and revalidate refreshes it in the background.
export const dynamic = "force-static";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [sites, creators, listings, jurors, awards] = await Promise.all([
    getPublicSlugs(),
    getCreators(),
    getPublicListings(),
    getJurorSlugs(),
    getAwardSlugs(),
  ]);

  // PublicListing has no updatedAt; publicSlugs carries it.
  const updated = new Map(sites.map((s) => [s.slug, s.updatedAt]));
  /** lastmod of a hub page: the newest change among the listings it shows. */
  const newest = (ls: PublicListing[]) =>
    ls.length ? new Date(Math.max(...ls.map((l) => updated.get(l.slug) ?? l.publishedAt))) : undefined;

  // Image sitemap: each site page lists its screenshots, each creator page
  // the covers of their sites, at the URL the page's <img src> carries
  // (lib/imageSeo.ts pageImageUrl).
  const bySlug = new Map(listings.map((l) => [l.slug, l]));
  const imagesOf = (l: PublicListing | undefined) => (l ? listingImageUrls(l).map(pageImageUrl) : []);
  // Video sitemap: the walkthrough recording on its site page (same data as
  // the page's VideoObject).
  const videosOf = (l: PublicListing | undefined) => {
    const video = l ? listingVideo(l) : null;
    return video
      ? [
          {
            title: video.name,
            description: video.description,
            thumbnail_loc: video.thumbnailUrl,
            content_loc: video.contentUrl,
            publication_date: video.uploadDate,
            family_friendly: "yes" as const,
          },
        ]
      : [];
  };
  const creatorCovers = (slug: string) =>
    listings.flatMap((l) => (l.creator?.slug === slug && l.coverUrl ? [pageImageUrl(l.coverUrl)] : []));

  // Titles and taglines are free text ("Agency & Production"): escape them all.
  return escapeSitemap([
    {
      url: absoluteUrl("/"),
      lastModified: newest(listings),
      changeFrequency: "daily",
      priority: 1,
    },
    { url: absoluteUrl("/websites"), lastModified: newest(listings), changeFrequency: "daily", priority: 0.8 },
    {
      url: absoluteUrl("/creators"),
      // A creator's updatedAt already includes their live listings' changes.
      lastModified: creators.length
        ? new Date(Math.max(...creators.map((c) => c.updatedAt)))
        : undefined,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    { url: absoluteUrl("/badges"), changeFrequency: "monthly", priority: 0.3 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/how-we-score"), changeFrequency: "monthly", priority: 0.4, ...pairAlternates("/how-we-score") },
    { url: absoluteUrl("/crow"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/jury"), changeFrequency: "monthly", priority: 0.4, ...pairAlternates("/jury") },
    { url: absoluteUrl("/jury/guide"), changeFrequency: "monthly", priority: 0.3 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.1 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.1 },
    {
      url: absoluteUrl("/ka"),
      lastModified: newest(listings.filter((l) => l.region === "georgia")),
      changeFrequency: "weekly",
      priority: 0.6,
      ...(listings.filter((l) => l.region === "georgia").length >= MIN_INDEXABLE_COLLECTION
        ? { alternates: { languages: { ka: absoluteUrl("/ka"), en: absoluteUrl("/collections/georgia") } } }
        : {}),
    },
    // The other Georgian pages (lib/kaPages.ts); translations carry their hreflang pair.
    ...KA_PAGES.filter((p) => p.ka !== "/ka").map((p) => ({
      url: absoluteUrl(p.ka),
      changeFrequency: "monthly" as const,
      priority: 0.4,
      ...(p.en ? pairAlternates(p.en) : {}),
    })),
    // Thin collections are noindex until they fill up, so they stay out.
    // The dated Site of the Day archive: indexable once it has a few winners.
    ...(() => {
      const winners = sotdWinners(listings);
      if (winners.length < MIN_INDEXABLE) return [];
      return [{ url: absoluteUrl(SOTD_PATH), lastModified: newest(winners), changeFrequency: "daily" as const, priority: 0.8 }];
    })(),
    ...routedCollections().flatMap((c) => {
      const items = listings.filter(c.match);
      if (items.length < MIN_INDEXABLE_COLLECTION) return [];
      return [
        {
          url: absoluteUrl(`/collections/${c.tag}`),
          lastModified: newest(items),
          changeFrequency: "daily" as const,
          priority: 0.7,
          // The Georgian /ka page is this collection's Georgian version.
          ...(c.tag === "georgia"
            ? { alternates: { languages: { en: absoluteUrl("/collections/georgia"), ka: absoluteUrl("/ka") } } }
            : {}),
        },
      ];
    }),
    ...sites.map((s) => ({
      url: absoluteUrl(`/sites/${s.slug}`),
      lastModified: new Date(s.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: imagesOf(bySlug.get(s.slug)),
      videos: videosOf(bySlug.get(s.slug)),
    })),
    ...creators.map((c) => ({
      url: absoluteUrl(`/creators/${c.slug}`),
      lastModified: new Date(c.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.5,
      images: creatorCovers(c.slug),
    })),
    // Public (claimed) jurors only; unclaimed profiles have no page.
    ...jurors.map((j) => ({
      url: absoluteUrl(`/jury/${j.slug}`),
      lastModified: new Date(j.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
    // One page per award (badges link here).
    ...awards.map((a) => ({
      url: absoluteUrl(`/awards/${a.slug}`),
      lastModified: new Date(a.createdAt),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ]);
}
