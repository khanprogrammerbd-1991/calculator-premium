import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl shadow-md border border-slate-200 p-6 sm:p-8 text-center space-y-4">
        <div className="text-5xl font-extrabold text-[#1a365d]">404</div>
        <h1 className="text-xl font-bold text-slate-900">
          পৃষ্ঠাটি খুঁজে পাওয়া যায়নি (Page Not Found)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          আপনি যে লিংকটি খুঁজছেন তা সরানো হয়েছে অথবা ঠিকানাটি সঠিক নয়।
        </p>

        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link href="/calculator" className="btn btn-primary btn-sm">
            প্রিমিয়াম ক্যালকুলেটর
          </Link>
          <Link href="/dashboard" className="btn btn-outline btn-sm">
            ড্যাশবোর্ড
          </Link>
        </div>
      </div>
    </div>
  );
}