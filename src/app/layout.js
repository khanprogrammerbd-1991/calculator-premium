import "./globals.css";
import Link from "next/link";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "JBC Insurance Premium Calculator | জীবন বীমা কর্পোরেশন প্রিমিয়াম ক্যালকুলেটর",
    template: "%s | JBC Premium Calculator",
  },
  description:
    "Calculate Jiban Bima Corporation (JBC) life insurance premiums, maturity benefits, 2026 interim bonuses, and pension plans (Tables 03, 05, 06, 07, 09, 13, 15, 60) online.",
  keywords: [
    "JBC Premium Calculator",
    "Jiban Bima Corporation Calculator",
    "জীবন বীমা কর্পোরেশন প্রিমিয়াম ক্যালকুলেটর",
    "JBC Pension Calculator Table 13",
    "JBC Table 05 Three Stage Policy",
    "JBC Education Insurance Table 15",
    "Bangladesh Life Insurance Calculator",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "JBC Insurance Premium Calculator | জীবন বীমা কর্পোরেশন",
    description:
      "Instant premium, installment schedule, and 2026 bonus calculator for Jiban Bima Corporation policies.",
    url: siteUrl,
    siteName: "JBC Premium Calculator",
    locale: "bn_BD",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "JBC Insurance Premium Calculator",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    inLanguage: ["bn", "en"],
    description:
      "Online actuarial premium and bonus calculator for Jiban Bima Corporation (JBC) insurance plans.",
  };

  return (
    <html lang="bn" data-theme="light">
      <body className="min-h-screen flex flex-col bg-[#f4f7f9] text-slate-800 antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <header className="bg-[#1a365d] text-white shadow-sm">
          <nav
            aria-label="Primary Navigation"
            className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between"
          >
            <Link href="/" className="font-bold text-base sm:text-lg tracking-tight">
              JBC Premium Calculator
            </Link>
            <span className="text-xs text-slate-300 hidden sm:inline">
              জীবন বীমা কর্পোরেশন
            </span>
          </nav>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-white border-t border-slate-200 mt-10">
          <div className="max-w-5xl mx-auto px-4 py-4 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
            <p>Developed by A K KHAN</p>
            <p>Jiban Bima Corporation, Chattogram Regional Office, Chattogram</p>
          </div>
        </footer>
      </body>
    </html>
  );
}