import PremiumCalculator from "@/components/PremiumCalculator";

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-8">
      {/* Semantic Hero Section for SEO */}
      <section className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1a365d]">
          জীবন বীমা কর্পোরেশন (JBC) প্রিমিয়াম ক্যালকুলেটর
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
          মেয়াদী বীমা, তিন কিস্তি (Table-05), বহু কিস্তি (Table-06), ম্যারেজ এন্ডাওমেন্ট, শিশু নিরাপত্তা, শিক্ষা বীমা ও পেনশন পলিসির প্রিমিয়াম এবং ২০২৬ অন্তর্বর্তীকালীন বোনাস হিসাব করুন।
        </p>
      </section>

      {/* Interactive Calculator Component */}
      <section aria-label="Insurance Premium Calculator Tool">
        <PremiumCalculator />
      </section>

      {/* SEO Policy Reference Articles */}
      <section
        aria-label="Supported JBC Policy Tables"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2"
      >
        <article className="bg-white p-4 rounded-lg border border-slate-200">
          <h2 className="font-semibold text-[#1a365d] text-sm mb-1">
            মেয়াদী ও কিস্তি বীমা (Table 03, 05, 06)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            বার্ষিক প্রিমিয়ামে রেট থেকে ৪ এবং ষাণ্মাসিক প্রিমিয়ামে ৩.৫ রিবেটসহ মেয়াদোত্তর বোনাস ও কিস্তির হিসাব।
          </p>
        </article>

        <article className="bg-white p-4 rounded-lg border border-slate-200">
          <h2 className="font-semibold text-[#1a365d] text-sm mb-1">
            পেনশন পরিকল্পনা (Table 13 ও Table 60)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            ৫৫ থেকে ৬৫ বছর বয়সে অবসর পেনশন, ১০–২০ বছরের গ্যারান্টিকৃত পেনশন ফ্যাক্টর এবং মরণোত্তর দাবীর হিসাব।
          </p>
        </article>

        <article className="bg-white p-4 rounded-lg border border-slate-200">
          <h2 className="font-semibold text-[#1a365d] text-sm mb-1">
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