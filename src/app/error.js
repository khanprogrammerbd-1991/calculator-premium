"use client";

import Link from "next/link";

export default function GlobalError({ reset }) {
  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl shadow-md border border-red-200 p-6 sm:p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-red-700">
          সাময়িক ত্রুটি হয়েছে (Something went wrong)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।
        </p>

        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-primary btn-sm"
          >
            আবার চেষ্টা করুন (Try Again)
          </button>
          <Link href="/calculator" className="btn btn-outline btn-sm">
            ক্যালকুলেটরে যান
          </Link>
        </div>
      </div>
    </div>
  );
}