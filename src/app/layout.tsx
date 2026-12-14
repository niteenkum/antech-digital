import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  metadataBase: new URL("https://antechdigital.com"),
  title: "Antech Digital | Remote-First Web, App, AI & WordPress Studio",
  description:
    "Antech Digital (antechdigital.com) is a 100% remote-first engineering studio delivering Web Development, Mobile Apps, AI Automation, and WordPress websites across Nagpur, Pune, Maharashtra, Jamshedpur, Chandigarh, and Mohali.",
  keywords: [
    "Antech Digital",
    "antechdigital.com",
    "Remote Software Agency India",
    "AI Automation Agency India",
    "Web App Development Nagpur Pune",
    "Mobile App Development Chandigarh Mohali",
    "WordPress Development Agency India",
  ],
  openGraph: {
    title: "Antech Digital | Remote-First Web, App, AI & WordPress Studio",
    description:
      "Web Development, Mobile Apps, AI Automation & WordPress delivered remotely across Nagpur, Pune, Maharashtra, Jamshedpur, Chandigarh & Mohali.",
    url: "https://antechdigital.com",
    siteName: "Antech Digital",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf8f3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
