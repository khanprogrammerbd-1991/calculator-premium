import Link from "next/link";

export default function WelcomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-10">
      {/* Welcome Hero Card */}
      <section className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-10 text-center space-y-5">
        <span className="badge badge-primary badge-outline text-xs font-semibold px-3 py-3">
          Jiban Bima Corporation (JBC) • ২০২৬ আপডেট রেট ও বোনাস
        </span>

        <h1 className="text-2xl sm:text-4xl font-bold text-[#1a365d] leading-snug">
          স্বাগতম! জীবন বীমা কর্পোরেশন (JBC) প্রিমিয়াম ক্যালকুলেটরে
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          মেয়াদী বীমা (Table-03), তিন কিস্তি (Table-05), বহু কিস্তি (Table-06), ম্যারেজ এন্ডাওমেন্ট (Table-07), শিশু নিরাপত্তা (Table-09), শিক্ষা বীমা (Table-15) এবং পেনশন বীমার (Table-13 ও Table-60) প্রিমিয়াম ও ২০২৬ অন্তর্বর্তীকালীন বোনাস নির্ভুলভাবে হিসাব করুন।
        </p>

        {/* 3 Access Options: Sign Up, Login, Guest View */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto pt-4">
          {/* Option 1: Sign Up */}
          <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between bg-slate-50">
            <div className="space-y-1.5 mb-4">
              <h2 className="font-bold text-base text-[#1a365d]">১. রেজিস্টার (Sign Up)</h2>
              <p className="text-xs text-slate-600">
                নতুন একাউন্ট তৈরি করে আনলিমিটেড প্রিমিয়াম হিসাব ও কোটেশন সংরক্ষণ করুন।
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
                আগেই একাউন্ট থাকলে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করে পূর্ণ সুবিধা ব্যবহার করুন।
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
                লগইন ছাড়াই ক্যালকুলেটর যাচাই করুন (সর্বোচ্চ ৫ বার হিসাব করা যাবে)।
              </p>
            </div>
            <Link href="/calculator" className="btn btn-neutral w-full">
              Guest হিসেবে প্রবেশ করুন
            </Link>
          </div>
        </div>
      </section>

      {/* SEO Policy Summary Cards */}
      <section
        aria-label="Supported JBC Policy Tables"
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <article className="bg-white p-5 rounded-xl border border-slate-200">
          <h2 className="font-semibold text-[#1a365d] text-sm mb-1.5">
            মেয়াদী ও কিস্তি বীমা (Table 03, 05, 06)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            বার্ষিক প্রিমিয়ামে রেট থেকে ৪ এবং ষাণ্মাসিক প্রিমিয়ামে ৩.৫ রিবেটসহ মেয়াদোত্তর বোনাস ও কিস্তির বিস্তারিত হিসাব।
          </p>
        </article>

        <article className="bg-white p-5 rounded-xl border border-slate-200">
          <h2 className="font-semibold text-[#1a365d] text-sm mb-1.5">
            পেনশন পরিকল্পনা (Table 13 ও Table 60)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            ৫৫ থেকে ৬৫ বছর বয়সে অবসর পেনশন, ১০–২০ বছরের গ্যারান্টিকৃত পেনশন ফ্যাক্টর এবং মরণোত্তর দাবীর হিসাব।
          </p>
        </article>

        <article className="bg-white p-5 rounded-xl border border-slate-200">
          <h2 className="font-semibold text-[#1a365d] text-sm mb-1.5">
            শিক্ষা ও পারিবারিক সুরক্ষা (Table 07, 09, 15)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            সন্তানের উচ্চশিক্ষা, বিবাহ ও নিরাপত্তার জন্য ত্রৈমাসিক শিক্ষাবৃত্তি, প্রিমিয়াম মওকুফ এবং ক্রিটিক্যাল ইলনেস সুবিধা।
          </p>
        </article>
      </section>
    </div>
  );
}