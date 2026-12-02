"use client";

import Image, { type ImageProps } from "next/image";
import { imageKitResizes, imagekitLoader, imagekitOriginal, isImageKit } from "@/lib/imageLoader";

/**
 * next/image for listing media. Every file, ImageKit uploads included, goes
 * through Next's optimiser, so Vercel's image cache answers repeat views and
 * ImageKit is only fetched on a cache miss. With NEXT_PUBLIC_IMAGE_CDN=imagekit,
 * ImageKit files are resized by ImageKit instead (lib/imageLoader.ts). A client
 * component so server pages can use it (a loader function cannot be passed
 * from the server).
 *
 * Quality 90 unless a caller asks otherwise: listing covers are mostly
 * device mockups with small text on the screen, and Next's default 75
 * re-compresses them visibly soft. 90 is one of images.qualities in
 * next.config.ts.
 */
export const MEDIA_QUALITY = 90;

export function MediaImage(props: ImageProps) {
  const { alt, quality, src, ...rest } = props;
  const ik = isImageKit(src);
  const loader = imageKitResizes && ik ? imagekitLoader : rest.loader;
  // Next's optimiser gets the uploaded file itself (see imagekitOriginal).
  const source = ik && !imageKitResizes ? imagekitOriginal(src) : src;
  return <Image {...rest} src={source} alt={alt} quality={quality ?? MEDIA_QUALITY} loader={loader} />;
}
