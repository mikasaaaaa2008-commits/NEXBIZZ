import type { Metadata } from "next";
import "./globals.css";

const fallbackUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";
const appUrl = process.env.NEXT_PUBLIC_APP_URL || fallbackUrl;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "NEXBIZ — One Platform. Every Business. Endless Possibilities.",
    template: "%s | NEXBIZ",
  },
  description:
    "NEXBIZ is an intelligent glassmorphism business operating system for local businesses, home-based founders, and independent sellers featuring Smart Khata, Digital Storefront, Inventory, Reports, and Jarvis AI.",
  keywords: [
    "NEXBIZ",
    "business operating system",
    "Smart Khata",
    "small business management",
    "online storefront",
    "inventory management",
    "Jarvis AI assistant",
    "GST invoice generator",
  ],
  openGraph: {
    title: "NEXBIZ — Intelligent Business Operating System",
    description:
      "Manage finances, understand customers, launch an online storefront, and collaborate with Jarvis AI on one dark glassmorphism platform.",
    url: appUrl,
    siteName: "NEXBIZ",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NEXBIZ — One Platform. Every Business. Endless Possibilities.",
    description:
      "Smart Khata, Online Storefront, Inventory, Business Health Score, and Jarvis AI Assistant.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050608] text-slate-100 antialiased selection:bg-slate-200 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
