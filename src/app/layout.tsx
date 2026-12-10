import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SITE } from "@/content/site";
import "@/styles/site.css";

// Geist for words, Geist Mono for the workshop's readouts (labels, figures, the hero's HUD).
const sans = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "DreamForge — Not just developed. Engineered.", template: "%s · DreamForge" },
  description: SITE.line,
  icons: { icon: "/brand/icon.png", apple: "/brand/icon.png" },
  openGraph: { siteName: "DreamForge", type: "website", images: ["/assets/forge/share.jpg"] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f2ece1" }, { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" }],
  colorScheme: "dark light",
  viewportFit: "cover",
};

// Set the saved theme before the first paint, so a day visitor never sees a flash of night.
const THEME_BOOT = `try{var t=localStorage.getItem("df-theme");document.documentElement.dataset.theme=t==="day"?"day":"night"}catch(e){document.documentElement.dataset.theme="night"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="night" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} /></head>
      <body>{children}</body>
    </html>
  );
}
