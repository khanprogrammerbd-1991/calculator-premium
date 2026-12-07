import PremiumCalculator from "@/components/PremiumCalculator";

export const metadata = {
  title: "Premium Calculator",
  description:
    "Calculate Jiban Bima Corporation (JBC) insurance premiums, installments, and 2026 interim bonuses.",
};

export default function CalculatorPage() {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      <h1 className="text-xl sm:text-2xl font-bold text-[#1a365d]">
        জেবিসি প্রিমিয়াম ক্যালকুলেটর (JBC Premium Calculator)
      </h1>
      <PremiumCalculator />
    </div>
  );
}