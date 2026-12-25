import type { Metadata, Viewport } from "next";
import { Figtree, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { JsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/site";
import { SITE_URL, organizationJsonLd, websiteJsonLd } from "@/lib/seo";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

export const viewport: Viewport = {
  themeColor: "#0B3D0B",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { brand, seo } = await getSite();
  const name = brand.siteName;

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: name,
    authors: [{ name, url: SITE_URL }],
    creator: name,
    publisher: name,
    category: "food",
    formatDetection: { telephone: true, email: true, address: true },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
      : {}),
    title: { default: seo.shareTitle, template: `%s | ${name}` },
    description: seo.shareDescription,
    keywords: seo.keywords.split(",").map((word) => word.trim()).filter(Boolean),
    openGraph: {
      title: seo.shareTitle,
      description: seo.shareDescription,
      siteName: name,
      locale: "en_IN",
      type: "website",
      url: SITE_URL,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: seo.shareTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.shareTitle,
      description: seo.shareDescription,
      images: ["/opengraph-image"],
    },
    icons: { icon: [{ url: brand.iconImage, type: "image/png", sizes: "any" }], shortcut: [brand.iconImage], apple: [{ url: brand.iconImage }] },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const site = await getSite();

  return (
    <html lang="en-IN" data-scroll-behavior="smooth" className={`${figtree.variable} ${sourceSerif.variable} h-full antialiased`}>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col font-sans bg-page text-forest selection:bg-forest-deep selection:text-white"
      >
        <JsonLd data={[organizationJsonLd(site), websiteJsonLd(site)]} />
        {children}
      </body>
    </html>
  );
}
