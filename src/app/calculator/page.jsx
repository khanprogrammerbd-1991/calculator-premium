import { Suspense } from "react";
import PremiumCalculator from "@/components/PremiumCalculator";

export const metadata = {
  title: "জেবিসি প্রিমিয়াম ক্যালকুলেটর | JBC Premium Calculator",
  description:
    "জীবন বীমা কর্পোরেশনের (JBC) প্রিমিয়াম, বোনাস ও মেয়াদপূর্তি সুবিধা হিসাব করুন।",
};

export default function CalculatorPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#1a365d] text-center">
        জেবিসি প্রিমিয়াম ক্যালকুলেটর (JBC Premium Calculator)
      </h1>

      <Suspense
        fallback={
          <div className="bg-white rounded-xl shadow-lg p-8 text-center text-sm text-slate-500">
            ক্যালকুলেটর লোড হচ্ছে...
          </div>
        }
      >
        <PremiumCalculator />
      </Suspense>
    </div>
  );
}