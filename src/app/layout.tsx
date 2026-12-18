import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";
import { ToastProvider } from "@/components/toast";

const bigShoulders = Big_Shoulders({ subsets: ["latin"], weight: ["800", "900"], variable: "--font-big-shoulders", display: "swap" });
const schibsted = Schibsted_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-schibsted", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Word Has It: collect stories for your wedding speech", template: "%s · Word Has It" },
  description: "Send one link to the group chat, collect stories from the people who know them best, and turn them into a wedding speech in your own voice.",
  applicationName: "Word Has It",
  openGraph: { type: "website", siteName: "Word Has It", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F8FC" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0F33" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bigShoulders.variable} ${schibsted.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
