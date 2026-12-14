"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import ThemeToggle from "@/components/ThemeToggle";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending, refetch } = useSession();

  const user = session?.user || null;
  const isAdmin = user?.role === "admin";

  // Periodically re-verify active session so an open tab detects login on another device
  useEffect(() => {
    if (!user || typeof refetch !== "function") return;
    const interval = setInterval(() => {
      refetch();
    }, 30000);
    return () => clearInterval(interval);
  }, [user, refetch]);

  // Redirect protected pages immediately if logged out on another device
  useEffect(() => {
    if (isPending || user) return;
    if (
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/change-password")
    ) {
      router.replace("/login");
    }
  }, [isPending, user, pathname, router]);

  async function handleLogout() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="bg-[#1a365d] text-white shadow-md sticky top-0 z-40 no-print">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="text-base sm:text-lg font-bold tracking-tight text-white hover:text-slate-200"
        >
          JBC Premium Calculator
        </Link>

        <nav className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm">
          <Link
            href="/calculator"
            className={`px-2.5 py-1.5 rounded-md font-medium transition ${
              pathname === "/calculator"
                ? "bg-white/20 text-white font-semibold"
                : "text-slate-200 hover:text-white hover:bg-white/10"
            }`}
          >
            ক্যালকুলেটর
          </Link>

          {!isPending && user && (
            <>
              <Link
                href="/dashboard"
                className={`px-3 py-1.5 rounded-md font-semibold transition ${
                  pathname === "/dashboard"
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "bg-emerald-600/90 hover:bg-emerald-500 text-white"
                }`}
              >
                ড্যাশবোর্ড
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  className={`px-3 py-1.5 rounded-md font-semibold transition ${
                    pathname === "/admin"
                      ? "bg-amber-300 text-slate-900"
                      : "bg-amber-400 hover:bg-amber-300 text-slate-900"
                  }`}
                >
                  Admin Panel
                </Link>
              )}

              <Link
                href="/change-password"
                className={`px-2.5 py-1.5 rounded-md font-medium transition ${
                  pathname === "/change-password"
                    ? "bg-white/20 text-white font-semibold"
                    : "text-slate-200 hover:text-white hover:bg-white/10"
                }`}
              >
                পাসওয়ার্ড পরিবর্তন
              </Link>

              <Link
                href="/dashboard"
                className="px-3 py-1.5 rounded-md border border-sky-400/70 bg-sky-900/40 text-sky-100 text-xs font-medium hover:bg-sky-800/60"
                title="এজেন্ট ড্যাশবোর্ডে যান"
              >
                {user.name} ({user.role || "member"})
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-md border border-slate-400/60 hover:bg-white/10 text-white text-xs sm:text-sm font-medium transition"
              >
                লগআউট
              </button>
            </>
          )}

          {!isPending && !user && (
            <>
              <Link
                href="/login"
                className="px-2.5 py-1.5 rounded-md text-slate-200 hover:text-white font-medium"
              >
                লগইন
              </Link>
              <Link
                href="/register"
                className="btn btn-primary btn-xs sm:btn-sm text-white font-semibold"
              >
                রেজিস্টার
              </Link>
            </>
          )}

          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}