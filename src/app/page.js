import Link from "next/link";

const popularPolicies = [
  { table: "Table-03", name: "মেয়াদী বীমা (Endowment)" },
  { table: "Table-05", name: "তিন কিস্তি বীমা (Three-Stage)" },
  { table: "Table-06", name: "বহু কিস্তি বীমা (Multi-Stage)" },
  { table: "Table-07", name: "ম্যারেজ এন্ডাওমেন্ট (Marriage)" },
  { table: "Table-09", name: "শিশু নিরাপত্তা বীমা (Child Protection)" },
  { table: "Table-13", name: "পেনশন বীমা (Pension Plan)" },
  { table: "Table-15", name: "শিক্ষা বীমা (Education Plan)" },
  { table: "Table-60", name: "মেয়াদী পেনশন বীমা - লাভসহ" },
];

export default function WelcomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-10">
      {/* Welcome Hero Card */}
      <section className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-10 text-center space-y-4">
        <h1 className="text-2xl sm:text-4xl font-bold text-[#1a365d] leading-snug">
          জীবন বীমা কর্পোরেশন (JBC) প্রিমিয়াম ক্যালকুলেটর
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
          মেয়াদী, তিন কিস্তি, বহু কিস্তি, শিক্ষা ও পেনশন বীমার (Table 03–60) প্রিমিয়াম এবং ২০২৬ বোনাস হিসাব করুন সহজেই।
        </p>

        {/* 3 Access Options: Sign Up, Login, Guest View */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto pt-4">
          {/* Option 1: Sign Up */}
          <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between bg-slate-50">
            <div className="space-y-1.5 mb-4">
              <h2 className="font-bold text-base text-[#1a365d]">১. রেজিস্টার (Sign Up)</h2>
              <p className="text-xs text-slate-600">
                নতুন একাউন্ট তৈরি করে আনলিমিটেড প্রিমিয়াম হিসাব ও কোটেশন সংরক্ষণ করুন।
              </p>
            </div>
            <Link href="/register" className="btn btn-primary w-full">
              Sign Up করুন
            </Link>
          </div>

          {/* Option 2: Login */}
          <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between bg-slate-50">
            <div className="space-y-1.5 mb-4">
              <h2 className="font-bold text-base text-[#1a365d]">২. লগইন (Login)</h2>
              <p className="text-xs text-slate-600">
                আগেই একাউন্ট থাকলে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করে পূর্ণ সুবিধা ব্যবহার করুন।
              </p>
            </div>
            <Link href="/login" className="btn btn-outline btn-primary w-full">
              Login করুন
            </Link>
          </div>

          {/* Option 3: Guest View */}
          <div className="border border-amber-300 rounded-xl p-5 flex flex-col justify-between bg-amber-50/60">
            <div className="space-y-1.5 mb-4">
              <h2 className="font-bold text-base text-amber-900">৩. গেস্ট ভিউ (Guest View)</h2>
              <p className="text-xs text-amber-800">
                লগইন ছাড়াই ক্যালকুলেটর যাচাই করুন (সর্বোচ্চ ৫ বার হিসাব করা যাবে)।
              </p>
            </div>
            <Link href="/calculator" className="btn btn-neutral w-full">
              Guest হিসেবে প্রবেশ করুন
            </Link>
          </div>
        </div>
      </section>

      {/* Popular JBC Policy Tables */}
      <section aria-label="Popular JBC Policy Tables" className="space-y-3">
        <h2 className="text-center text-sm font-semibold text-red-600">
          কর্পোরেশনের জনপ্রিয় পলিসিসমূহ (Popular JBC Policies)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {popularPolicies.map((policy) => (
            <div
              key={policy.table}
              className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-xs hover:border-blue-300 transition-colors"
            >
              <span className="badge badge-primary badge-outline badge-xs font-semibold">
                {policy.table}
              </span>
              <h3 className="text-xs sm:text-sm font-semibold text-[#1a365d] mt-1.5">
                {policy.name}
              </h3>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}