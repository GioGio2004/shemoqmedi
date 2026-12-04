import { cache } from "react";
import { fetchQuery } from "convex/nextjs";
import { unstable_cache } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import {
  api,
  type CreatorSummary,
  type JurorPage,
  type JurorPublic,
  type JuryReview,
  type PublicCreator,
  type PublicListing,
  type PublicAward,
} from "@/convex-helpers-api";
import { allCollections } from "@/lib/collections";
import { AWARD_RULES, type AwardRules } from "@/lib/taxonomy";

// Server-side reads for the public pages. Pages using these must export
// `dynamic = "force-static"` + `revalidate` (Convex reads are POST requests,
// which Next would otherwise treat as uncacheable).
//
// Failures throw, at build time too (SEO audit, 4 Dec 2026). A build that
// could not read Convex used to publish empty directories, a sitemap without
// sites and 404s for real listings; now that build fails and Vercel keeps the
// last good deployment live. At runtime (first render or ISR revalidation) a
// throw makes Next keep serving the last good page. A genuine "not found" is a
// null result, not an error, and still returns null.

async function safe<T>(label: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error);
    console.error(`${label} failed:`, error);
    throw error;
  }
}

// cache(): generateMetadata and the page share one read per render (fetchQuery
// is a POST, which Next does not dedupe).

const PUBLIC_STATUSES = ["in_voting", "awarded", "archived"] as const;

/**
 * Every public listing, newest first, a page at a time (SEO audit, 4 Dec
 * 2026: the old single read stopped at 200, which would drop older sites'
 * screenshots from the image sitemap and their links from the directory).
 */
async function readAllPublicListings(): Promise<PublicListing[]> {
  const all: PublicListing[] = [];
  for (const status of PUBLIC_STATUSES) {
    let cursor: string | null = null;
    for (;;) {
      const res: { page: PublicListing[]; isDone: boolean; continueCursor: string } = await fetchQuery(
        api.listings.listPublicPage,
        { status, paginationOpts: { numItems: 100, cursor } },
      );
      all.push(...res.page);
      if (res.isDone) break;
      cursor = res.continueCursor;
    }
  }
  return all.sort((a, b) => b.publishedAt - a.publishedAt);
}

/** Every public listing, newest first. Filter in code. */
export const getPublicListings = cache(
  (): Promise<PublicListing[]> => safe("listings.listPublicPage", readAllPublicListings),
);

export const getListing = cache((slug: string): Promise<PublicListing | null> =>
  safe("listings.getPublicBySlug", () => fetchQuery(api.listings.getPublicBySlug, { slug })),
);

export function getPublicSlugs() {
  return safe("listings.publicSlugs", () => fetchQuery(api.listings.publicSlugs, {}));
}

/**
 * Jury reviews for a listing page. Unlike the reads above this never throws:
 * the reviews are one section of the page, so a failed read renders the page
 * without them rather than failing the whole listing.
 */
export const getJuryReviews = cache(async (slug: string): Promise<JuryReview[]> => {
  try {
    return await fetchQuery(api.jury.reviewsForListing, { slug });
  } catch (error) {
    unstable_rethrow(error);
    console.error("jury.reviewsForListing failed:", error);
    return [];
  }
});

export function getJurors(): Promise<(JurorPublic & { evaluations: number })[]> {
  return safe("jury.listPublic", () => fetchQuery(api.jury.listPublic, {}));
}

/** Public jurors (claimed and on the jury), for static params and the sitemap. */
export function getJurorSlugs(): Promise<{ slug: string; updatedAt: number }[]> {
  return safe("jury.publicSlugs", () => fetchQuery(api.jury.publicSlugs, {}));
}

/** /jury/<slug>; null for unclaimed or removed jurors. */
export const getJurorPage = cache((slug: string): Promise<JurorPage | null> =>
  safe("jury.getBySlug", () => fetchQuery(api.jury.getBySlug, { slug })),
);

export const getCreator = cache(
  (slug: string): Promise<{ creator: PublicCreator; listings: PublicListing[]; awards?: PublicAward[] } | null> =>
    safe("creators.getBySlug", () => fetchQuery(api.creators.getBySlug, { slug })),
);

export function getCreators(): Promise<CreatorSummary[]> {
  return safe("creators.listPublic", () => fetchQuery(api.creators.listPublic, {}));
}

/**
 * Listings per collection tag, for the footer. The footer renders on every
 * public page, so this is cached across requests for an hour instead of adding
 * a full listings read to each page render. It throws on a Convex error (the
 * error is not cached); the caller picks the fallback.
 */
export const getCollectionCounts = unstable_cache(
  async (): Promise<Record<string, number>> => {
    const listings = await readAllPublicListings();
    return Object.fromEntries(
      allCollections().map((c) => [c.tag, listings.filter(c.match).length]),
    );
  },
  ["collection-counts"],
  { revalidate: 3600 },
);

/** The live URL with our referral marker, so creators see where visits come from. */
export function withRef(url: string) {
  try {
    const u = new URL(url);
    u.searchParams.set("ref", "shemoqmedi.space");
    return u.toString();
  } catch {
    return url;
  }
}

/** The latest Best Solo Creation, for the home hero (today's site comes from lib/sotd). */
export function latestBsc(listings: PublicListing[]) {
  return (
    listings.filter((l) => l.awards.includes("BSC")).sort((a, b) => (b.awardedAt ?? 0) - (a.awardedAt ?? 0))[0] ??
    null
  );
}

/** An active award (/awards/<slug>); null when revoked or unknown. */
export const getAward = cache((slug: string): Promise<PublicAward | null> =>
  safe("awards.getBySlug", () => fetchQuery(api.awards.getBySlug, { slug })),
);

/**
 * A site's award history for its page. Like the jury reviews it never
 * throws: a failed read renders the page without the history.
 */
export const getListingAwards = cache(async (slug: string): Promise<PublicAward[]> => {
  try {
    return await fetchQuery(api.awards.forListing, { slug });
  } catch (error) {
    unstable_rethrow(error);
    console.error("awards.forListing failed:", error);
    return [];
  }
});

/** Award slugs for the sitemap and static params. */
export function getAwardSlugs(): Promise<{ slug: string; createdAt: number }[]> {
  return safe("awards.publicSlugs", () => fetchQuery(api.awards.publicSlugs, {}));
}

/**
 * The First 100 giveaway counter for the badges page. Never throws: a failed
 * read shows the page without the count.
 */
export async function getFirst100Count(): Promise<{ given: number; limit: number } | null> {
  try {
    return await fetchQuery(api.awards.first100Count, {});
  } catch (error) {
    unstable_rethrow(error);
    console.error("awards.first100Count failed:", error);
    return null;
  }
}

/**
 * The live award rules (weights, thresholds, rounds) from the backend, for
 * every page that states a number. Never throws: if the backend is
 * unreachable, or older than awards.publicRules, the page uses the defaults in
 * lib/taxonomy.ts, which match the backend's default settings.
 */
export const getAwardRules = cache(async (): Promise<AwardRules> => {
  try {
    return { ...AWARD_RULES, ...(await fetchQuery(api.awards.publicRules, {})) };
  } catch (error) {
    unstable_rethrow(error);
    console.error("awards.publicRules failed:", error);
    return AWARD_RULES;
  }
});
