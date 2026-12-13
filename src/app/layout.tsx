import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SITE_TAGLINE } from "@/components/Marketing/brand";

// Archivo for display and body (variable: 400/500/700/900 are all used),
// JetBrains Mono for labels, numbers, shortcuts and metadata.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const SITE_DESCRIPTION =
  "Throughline is a planning board for product work. User jobs and business objectives form a protected foundation; every spec, interaction and screen above it traces back down, so a change to the foundation shows exactly what it affects.";

function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `Throughline — ${SITE_TAGLINE}`,
    template: "%s · Throughline",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Throughline",
  openGraph: {
    type: "website",
    siteName: "Throughline",
    title: `Throughline — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: `Throughline — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
};

// The workspace canvas handles its own pinch-zoom, so the app disables
// browser zoom by default; ordinary pages re-enable it in their own layouts.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#f1efea",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${archivo.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
