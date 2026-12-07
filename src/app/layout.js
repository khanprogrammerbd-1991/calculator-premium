import "./globals.css";
import Navbar from "@/components/Navbar";

function getSiteUrl() {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/^["']|["']$/g, "");
  if (!raw) return new URL("http://localhost:3000");
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(withProtocol);
  } catch {
    return new URL("http://localhost:3000");
  }
}

const siteUrl = getSiteUrl();

export const metadata = {
  metadataBase: siteUrl,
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
    url: siteUrl.toString(),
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

        <Navbar />

        <main className="flex-1">{children}</main>

        <footer className="bg-white border-t border-slate-200 mt-10">
          <div className="max-w-5xl mx-auto px-4 py-4 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
            <p>জেবিসি অফিসিয়াল রেট চার্ট ও ১৭/০৯/২০২৬ তারিখের বোনাস আদেশ অনুসারে প্রস্তুত।</p>
            <p>Jiban Bima Corporation Policy Estimator</p>
          </div>
        </footer>
      </body>
    </html>
  );
}