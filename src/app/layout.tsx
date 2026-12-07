import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { appUrl } from "@/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: "Recaply — Your year, recapped",
    template: "%s · Recaply",
  },
  description:
    "Turn your AI chats, social exports, chats and memories into a cinematic annual Wrapped. Calculated statistics, AI interpretations and premium collectible cards.",
  applicationName: "Recaply",
  keywords: [
    "wrapped",
    "year in review",
    "AI wrapped",
    "TikTok wrapped",
    "Instagram wrapped",
    "WhatsApp wrapped",
    "annual recap",
  ],
  openGraph: {
    title: "Recaply — Your year, recapped",
    description:
      "A cinematic, music-backed annual recap built from your real data. Create yours in minutes.",
    type: "website",
    siteName: "Recaply",
  },
  twitter: {
    card: "summary_large_image",
    title: "Recaply — Your year, recapped",
    description:
      "A cinematic, music-backed annual recap built from your real data.",
  },
};

export const viewport: Viewport = {
  themeColor: "#05030d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="relative min-h-dvh bg-background text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-violet focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-40 left-1/2 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-violet/20 blur-[140px]" />
          <div className="absolute right-[-10rem] top-[30%] h-[26rem] w-[26rem] rounded-full bg-cyan/10 blur-[130px]" />
          <div className="absolute bottom-[-14rem] left-[-8rem] h-[30rem] w-[30rem] rounded-full bg-fuchsia-500/10 blur-[150px]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.045),transparent_55%)]" />
        </div>
        {children}
      </body>
    </html>
  );
}
