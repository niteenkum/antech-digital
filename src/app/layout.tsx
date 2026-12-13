import type { Metadata } from "next";
import "./globals.css";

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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#ffffff] text-[#1d1d1f] selection:bg-[#0071e3]/15 selection:text-[#0071e3]">
        {children}
      </body>
    </html>
  );
}
