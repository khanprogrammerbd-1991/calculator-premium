"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";

export default function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  async function handleLogout() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="bg-[#1a365d] text-white shadow-md">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className="font-bold text-base sm:text-lg tracking-tight">
          JBC Premium Calculator
        </Link>

        <nav aria-label="Primary Navigation" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <Link href="/calculator" className="btn btn-ghost btn-xs sm:btn-sm text-white">
            ক্যালকুলেটর
          </Link>

          {!isPending && user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="btn btn-warning btn-xs sm:btn-sm font-semibold"
                >
                  Admin Panel
                </Link>
              )}

              <Link
                href="/change-password"
                className="btn btn-ghost btn-xs sm:btn-sm text-blue-100"
              >
                পাসওয়ার্ড পরিবর্তন
                
              </Link>

              <span className="hidden md:inline-block bg-blue-900/70 border border-blue-700 px-2.5 py-1 rounded-md text-xs">
                {user.name} ({user.role})
              </span>

              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline btn-xs sm:btn-sm text-white border-white/40 hover:bg-white hover:text-[#1a365d]"
              >
                লগআউট
              </button>
            </>
          ) : !isPending ? (
            <>
              <Link href="/login" className="btn btn-ghost btn-xs sm:btn-sm text-white">
                লগইন
              </Link>
              <Link href="/register" className="btn btn-primary btn-xs sm:btn-sm">
                রেজিস্টার
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}