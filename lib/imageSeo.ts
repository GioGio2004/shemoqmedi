import type { PublicListing } from "@/convex-helpers-api";
import { optimizedImageUrl } from "@/lib/imageLoader";
import { absoluteUrl } from "@/lib/site";

// Screenshots are the main content of the site, so Google Images gets told
// about every one: in the image sitemap (app/sitemap.ts) and as ImageObject
// data on the listing page. Both give the exact URL the page's <img src>
// carries (pageImageUrl), so the sitemap, the structured data and the page
// all name one image instead of three. Google Images indexes the URL it finds
// in the page; a sitemap URL that never appears there is a separate image
// with no page text (alt, caption) around it.

/**
 * Widest size in images.deviceSizes (next.config.ts). next/image puts the
 * widest generated size in the fallback `src`, so this plus MediaImage's
 * quality (90, the optimizedImageUrl default) reproduces that `src` exactly.
 */
const SRC_WIDTH = 2560;

/** The absolute URL of a listing image as MediaImage renders it in `src`. */
export function pageImageUrl(src: string) {
  const url = optimizedImageUrl(src, SRC_WIDTH);
  // With NEXT_PUBLIC_IMAGE_CDN=imagekit it is already an absolute ImageKit URL.
  return url.startsWith("/") ? absoluteUrl(url) : url;
}

/** Every screenshot of a listing, cover first (the uploaded file URLs). */
export function listingImageUrls(listing: Pick<PublicListing, "coverUrl" | "galleryUrls">) {
  return [listing.coverUrl, ...listing.galleryUrls].filter((src): src is string => !!src);
}

/** Caption for screenshot `i` of `count` ("Floema website, screenshot 2 of 5"). */
export function screenshotCaption(title: string, i: number, count: number) {
  return `${title} website, ${i === 0 ? "main screenshot" : `screenshot ${i + 1} of ${count}`}`;
}

/**
 * The listing's walkthrough video, described for search engines: VideoObject
 * data on the listing page and a <video:video> entry in the sitemap. Google
 * needs a title, a description, a thumbnail and the upload date; contentUrl is
 * the file itself (Cloudflare R2). Null when the listing has no video or no
 * cover to use as the thumbnail.
 */
export function listingVideo(
  listing: Pick<PublicListing, "videoUrl" | "coverUrl" | "title" | "creditName" | "tagline" | "publishedAt">,
) {
  if (!listing.videoUrl || !listing.coverUrl) return null;
  const tagline = listing.tagline.trim();
  return {
    name: `${listing.title} website walkthrough`,
    description: `A screen recording of the ${listing.title} website by ${listing.creditName}${
      tagline ? `: ${tagline}` : "."
    }`,
    thumbnailUrl: listing.coverUrl,
    contentUrl: listing.videoUrl,
    uploadDate: new Date(listing.publishedAt).toISOString(),
  };
}
