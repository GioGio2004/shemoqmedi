/**
 * The one canonical origin for metadata, canonicals, sitemap, robots and
 * JSON-LD. Vercel redirects the apex to www, so www is the host that serves
 * 200s. NEXT_PUBLIC_URL may override it (e.g. a staging domain); an empty
 * value or a trailing slash is tolerated.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_URL?.trim() || "https://www.shemoqmedi.space").replace(/\/+$/, "");

export const SITE_NAME = "Shemoqmedi";

/** Alt text of the default share picture (app/opengraph-image.png, its .alt.txt says the same). */
export const DEFAULT_SHARE_ALT =
  "Shemoqmedi award badges: Honorable Mention, Site of the Day, Site of the Month, Site of the Year, Best Solo Creation and First 100";

/**
 * The default share picture (og:image, and X's image through Next's copy):
 * the six award badges on white, 1200 x 630, the size Facebook, LinkedIn,
 * X, WhatsApp, Telegram, Slack and Discord all show as a large card. The
 * badges sit 48 px in from the sides and 64 px from the top and bottom, so
 * X's 2:1 crop cuts nothing. Every page without an image of its own uses it:
 * the ones with an openGraph object of their own name it here, because their
 * object replaces the root one. Networks keep a picture for days by its URL,
 * so a new picture needs a new file name (and this url).
 */
export const DEFAULT_SHARE_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, type: "image/png", alt: DEFAULT_SHARE_ALT };

/** Absolute URL for a site path ("/sites/x" → "https://www.shemoqmedi.space/sites/x"). */
export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Official social profiles. Shown in the footer and listed as the
 * Organization's sameAs, which tells search engines these accounts and this
 * site are the same "Shemoqmedi" (and not the monastery of the same name).
 */
export const SOCIAL_PROFILES: { label: string; href: string }[] = [
  { label: "Instagram", href: "https://www.instagram.com/shemoqmedi.voloostudio/" },
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61587244665349" },
];
