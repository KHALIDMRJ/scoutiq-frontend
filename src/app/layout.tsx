import type { Metadata, Viewport } from "next";
import { Syne, DM_Sans } from "next/font/google";
import { Providers } from "@/components/Providers";
import { PWARegister } from "@/components/PWARegister";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070d0a" },
    { media: "(prefers-color-scheme: light)", color: "#f6faf7" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "ScoutIQ — AI Football Intelligence",
    template: "%s | ScoutIQ",
  },
  description:
    "ScoutIQ uses AI to scout players, decode tactics, and turn match footage into actionable intelligence. xG, xT, VAEP, and AI scouting reports in seconds.",
  keywords: ["football analytics", "xG", "xT", "VAEP", "AI scouting", "match analysis", "StatsBomb"],
  authors: [{ name: "ScoutIQ" }],
  creator: "ScoutIQ",
  metadataBase: new URL("https://scoutiq.app"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://scoutiq.app",
    siteName: "ScoutIQ",
    title: "ScoutIQ — AI Football Intelligence",
    description:
      "Upload match data. Get xG, xT, VAEP, tactical analysis, and AI scouting reports — in seconds.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "ScoutIQ — AI Football Intelligence Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ScoutIQ — AI Football Intelligence",
    description: "Upload match data. Get xG, xT, VAEP and AI scouting reports in seconds.",
    images: ["/og-image.png"],
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ScoutIQ",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className="dark"
      suppressHydrationWarning
    >
      <body
        className={`${syne.variable} ${dmSans.variable} font-body bg-surface text-text antialiased`}
      >
        <Providers>{children}</Providers>
        <PWARegister />
      </body>
    </html>
  );
}
