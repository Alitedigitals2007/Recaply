import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Recaply — Your AI Wrapped",
  description: "Turn what your AI already knows about you into a story worth sharing.",
  openGraph: {
    title: "Recaply — Your AI Wrapped",
    description: "Turn what your AI already knows about you into a story worth sharing.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased bg-[#07080c] text-white min-h-screen selection:bg-violet-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
