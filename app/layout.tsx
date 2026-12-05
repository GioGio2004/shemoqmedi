import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { Header } from "@/components/site/Header";
import { THEME_SCRIPT } from "@/components/site/ThemeSwitch";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

// Canonical host: lib/site.ts (www; Vercel redirects the apex there).
// The defaults below are the home page's: it sets no title of its own.
const title = "Shemoqmedi: Website Awards & Web Design Inspiration";
const description =
  "The best websites, scored by an independent jury. Web design inspiration and website awards: Site of the Day, Best Solo Creation, Honorable Mention.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description,
  applicationName: SITE_NAME,
  // Defaults for pages that set no openGraph: Next fills og:title and
  // og:description from the page's own title and description, and the image
  // comes from app/opengraph-image.png. No url, title or description here:
  // they would label every such page as the home page. A page that sets
  // openGraph replaces this whole object (Next merges metadata one key deep),
  // so it must repeat siteName, locale, type and images itself.
  openGraph: { type: "website", locale: "en_US", siteName: SITE_NAME },
  // Title, description and image are copied from each page's openGraph.
  twitter: { card: "summary_large_image" },
  // The crow. New file names (icons/crow-*) so search engines and browsers
  // fetch them fresh instead of keeping the old cached icon. Google wants a
  // square icon in a multiple of 48 px: the 192 px one.
  icons: {
    icon: [
      { url: "/icons/crow-favicon.ico", sizes: "any" },
      { url: "/icons/crow-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/crow-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/icons/crow-favicon.ico",
    apple: { url: "/icons/crow-180.png", sizes: "180x180" },
  },
  manifest: "/crow.webmanifest",
  // Search engines may show large previews of our screenshots. Pages that set
  // their own robots (noindex on account, sign-in, thin collections...)
  // replace this whole object, so it never reaches them.
  robots: { "max-image-preview": "large" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f1ea",
};

// No auth or data providers here: public pages ship no client JS of their
// own. Clerk + Convex are mounted only in the (auth) route group.
// The one Header lives here, above every route group, so the navbar (and
// the crow in it) stays put across all pages, log-in and account included.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior: Next turns the smooth scrolling from globals.css off
    // during page changes, so a new page opens at the top instead of gliding up.
    // suppressHydrationWarning: THEME_SCRIPT may set data-theme before React loads.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* The saved theme (navbar switch), applied before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={inter.variable}>
        <Header />
        {children}
      </body>
    </html>
  );
}
