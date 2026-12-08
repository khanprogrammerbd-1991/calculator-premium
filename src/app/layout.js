import { Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata = {
  title: "JBC Premium Calculator | জীবন বীমা কর্পোরেশন প্রিমিয়াম ক্যালকুলেটর",
  description:
    "জীবন বীমা কর্পোরেশনের (Jiban Bima Corporation) অফিসিয়াল রেট চার্ট অনুযায়ী প্রিমিয়াম, বোনাস ও মেয়াদপূর্তি সুবিধা হিসাব করুন।",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="bn"
      className={`${jakarta.variable} ${hindSiliguri.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans antialiased">
        {/* Sticky Top Navbar across all pages */}
        <div className="sticky top-0 z-50 shadow-md no-print">
          <Navbar />
        </div>

        {/* Main Page Content (pb-14 leaves space above the fixed footer) */}
        <main className="flex-1 pb-14">{children}</main>

        {/* Fixed Bottom Footer across all pages */}
        <Footer />
      </body>
    </html>
  );
}