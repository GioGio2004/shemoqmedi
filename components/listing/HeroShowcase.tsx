import { MediaImage as Image } from "@/components/site/MediaImage";
import Link from "next/link";
import type { PublicListing } from "@/convex-helpers-api";
import { PillLink } from "@/components/site/ui";
import { latestBsc, withRef } from "@/lib/listings";
import { SOTD_PATH, formatDay, todaysPick, utcToday, wonOn } from "@/lib/sotd";
import { outboundRel } from "@/lib/ref";
import { awardName } from "@/lib/collections";
import { AWARDS } from "@/lib/taxonomy";
import { AwardBadge, ScoreBadge } from "./Badges";

type Frame = { label: string; listing: PublicListing; href?: string };

/** The label for a site the admin chose: today's Site of the Day, else its best award, else "Featured". */
function chosenFrame(listing: PublicListing, today: string): Frame {
  if (wonOn(listing) === today) {
    return { label: `Site of the Day · ${formatDay(today, "short")}`, listing, href: SOTD_PATH };
  }
  const best = AWARDS.find((a) => a.slug !== "F100" && listing.awards.includes(a.slug));
  return { label: best ? best.name : "Featured", listing };
}

/** The automatic frames: today's Site of the Day (or the day's pick) and the latest Best Solo Creation. */
function automaticFrames(listings: PublicListing[], today: string): Frame[] {
  const bsc = latestBsc(listings);
  // Today's Site of the Day; on a day without one, a different featured site
  // each day (never a past winner), so this frame never sits on one site.
  const pick = todaysPick(listings, { today, exclude: bsc ? [bsc.slug] : [] });
  const out: Frame[] = [];
  if (pick?.kind === "sotd") {
    const both = bsc?.slug === pick.listing.slug;
    out.push({
      label: `Site of the Day${both ? " · Best Solo Creation" : ""} · ${formatDay(today, "short")}`,
      listing: pick.listing,
      href: SOTD_PATH,
    });
    if (both) return out;
  } else if (pick) {
    out.push({ label: "Featured today", listing: pick.listing });
  }
  if (bsc) out.push({ label: "Best Solo Creation", listing: bsc });
  return out;
}

/**
 * Two cards, left and right. The sites chosen on the admin's Featured page
 * come first; any empty card is filled automatically, and when there is no
 * Best Solo Creation yet a second featured site takes its place, so the
 * section never shows a single card while there are sites to show.
 */
export function showcaseFrames(listings: PublicListing[], today = utcToday()): Frame[] {
  const out: Frame[] = listings
    .filter((l) => l.showcaseRank && l.coverUrl)
    .sort((a, b) => (a.showcaseRank ?? 0) - (b.showcaseRank ?? 0))
    .slice(0, 2)
    .map((l) => chosenFrame(l, today));
  const shown = () => out.map((f) => f.listing.slug);
  for (const frame of automaticFrames(listings, today)) {
    if (out.length >= 2) break;
    if (!shown().includes(frame.listing.slug)) out.push(frame);
  }
  if (out.length < 2) {
    const extra = todaysPick(listings, { today, exclude: shown() });
    if (extra) out.push(extra.kind === "sotd" ? chosenFrame(extra.listing, today) : { label: "Featured", listing: extra.listing });
  }
  return out;
}

/**
 * The two headline sites side by side, right under the home header: the
 * admin's picks (Featured page), else today's Site of the Day (left) and the
 * latest Best Solo Creation (right). Server component, zero client JS of its own.
 * Below the fold (under the slider and the page heading), so its images load
 * lazily and leave the bandwidth to the slider's first slide.
 */
export function HeroShowcase({ listings }: { listings: PublicListing[] }) {
  const items = showcaseFrames(listings);
  if (items.length === 0) return null;

  return (
    <section aria-label="Featured websites" className="container-site pb-16 md:pb-24">
      <div className={items.length > 1 ? "grid gap-8 lg:grid-cols-2" : "grid gap-8"}>
        {items.map(({ label, listing, href }) => (
          <HeroFrame key={listing.slug} label={label} labelHref={href} listing={listing} wide={items.length === 1} />
        ))}
      </div>
    </section>
  );
}

export function HeroFrame({
  label,
  labelHref,
  listing,
  wide,
}: {
  label: string;
  /** Makes the label a link (the Site of the Day archive). */
  labelHref?: string;
  listing: PublicListing;
  wide: boolean;
}) {
  const scoreLabel = listing.status === "in_voting" ? "Live score" : "Score";
  // The label under the image already names the frame's award; don't say it twice.
  const badges = listing.awards.filter((a) => !label.includes(awardName(a)));

  return (
    <article className="flex flex-col rounded-3xl border border-black/10 p-3 md:p-4">
      <div className="group relative aspect-video overflow-hidden rounded-2xl border border-black/8 bg-white">
        <Link href={`/sites/${listing.slug}`} aria-label={listing.title} className="absolute inset-0 block">
          {listing.coverUrl && (
            <Image
              src={listing.coverUrl}
              alt={`${listing.title} website screenshot`}
              fill
              sizes={wide ? "(max-width: 1440px) 100vw, 1392px" : "(max-width: 1024px) 100vw, 50vw"}
              className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.015]"
            />
          )}
        </Link>
        {/* Outside the link so its aria-label does not hide the awards from screen readers. */}
        {badges.length > 0 && (
          <span className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
            {badges.map((a) => (
              <AwardBadge key={a} award={a} full />
            ))}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-6 px-2 pt-6 pb-2 md:px-3">
        <div className="flex items-start justify-between gap-6">
          {labelHref ? (
            <Link href={labelHref} className="eyebrow hover:underline hover:underline-offset-4">
              {label}
            </Link>
          ) : (
            <p className="eyebrow">{label}</p>
          )}
          {listing.finalScore !== null && (
            <p className="flex shrink-0 items-baseline gap-2">
              <span className="sr-only">{scoreLabel}:</span>
              <ScoreBadge score={listing.finalScore} outOf className="text-[13px]" />
            </p>
          )}
        </div>

        <div>
          <h2 className="text-[clamp(1.75rem,3.2vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.045em]">
            <Link href={`/sites/${listing.slug}`} className="hover:underline hover:underline-offset-[6px]">
              {listing.title}
            </Link>
          </h2>
          <p className="mt-2 text-sm text-black/55">
            by{" "}
            {listing.creator ? (
              <Link href={`/creators/${listing.creator.slug}`} className="text-black hover:underline hover:underline-offset-4">
                {listing.creditName}
              </Link>
            ) : (
              <span className="text-black">{listing.creditName}</span>
            )}
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          {listing.technologies.length > 0 ? (
            <ul aria-label="Technologies" className="flex flex-wrap gap-x-3 gap-y-1">
              {listing.technologies.slice(0, 4).map((t) => (
                <li key={t} className="font-mono text-[10px] tracking-[0.08em] text-black/55 uppercase">
                  {t}
                </li>
              ))}
            </ul>
          ) : (
            <span />
          )}
          <PillLink href={withRef(listing.url)} external rel={outboundRel(listing)} variant="outline" className="shrink-0 self-start sm:self-auto">
            Visit live site
          </PillLink>
        </div>
      </div>
    </article>
  );
}
