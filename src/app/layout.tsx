import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Archivo, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Archivo({
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Recaply — Your Year, Decoded",
  description:
    "Your data tells a story. Let's unwrap yours. Prototype: WhatsApp, OPay and AI Wrapped stories with mock data.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050510",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="noise antialiased">{children}</body>
    </html>
  );
}
