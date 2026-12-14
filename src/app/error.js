"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";

export default function GlobalError({ error, reset }) {
  // Never catch Next.js redirect() or notFound() signals as crashes
  unstable_rethrow(error);

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl shadow-md border border-red-200 p-6 sm:p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-red-700">
          সাময়িক ত্রুটি হয়েছে (Something went wrong)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।
        </p>

        {error?.digest && (
          <p className="text-[11px] font-mono text-slate-400">
            Error Digest: {error.digest}
          </p>
        )}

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