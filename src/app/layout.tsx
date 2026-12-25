import type { Metadata, Viewport } from "next";
import { Figtree, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_NAME, SITE_URL, organizationJsonLd, websiteJsonLd } from "@/lib/seo";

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

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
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
  title: {
    default: "SAFA NATURALS — Premium Edible Seeds",
    template: "%s | SAFA NATURALS",
  },
  description: "Premium pumpkin, chia and sunflower seeds from SAFA NATURALS. Pure, nutrient-rich edible seeds for daily nutrition, delivered across India.",
  keywords: ["SAFA NATURALS", "edible seeds", "pumpkin seeds", "chia seeds", "sunflower seeds", "buy seeds online India"],
  openGraph: {
    title: "SAFA NATURALS — Premium Edible Seeds",
    description: "Premium pumpkin, chia and sunflower seeds from SAFA NATURALS. Pure, nutrient-rich edible seeds for daily nutrition, delivered across India.",
    siteName: "SAFA NATURALS",
    locale: "en_IN",
    type: "website",
    url: SITE_URL,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "SAFA NATURALS — Premium Edible Seeds" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SAFA NATURALS — Premium Edible Seeds",
    description: "Premium pumpkin, chia and sunflower seeds from SAFA NATURALS. Pure, nutrient-rich edible seeds for daily nutrition, delivered across India.",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [
      { url: '/images/safa/leaf-icon.png', type: 'image/png', sizes: 'any' },
    ],
    shortcut: ['/images/safa/leaf-icon.png'],
    apple: [
      { url: '/images/safa/leaf-icon.png', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth" className={`${figtree.variable} ${sourceSerif.variable} h-full antialiased`}>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col font-sans bg-page text-forest selection:bg-forest-deep selection:text-white"
      >
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        {children}
      </body>
    </html>
  );
}
