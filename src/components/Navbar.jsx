"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";

export default function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  async function handleLogout() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="bg-[#1a365d] text-white shadow-sm">
      <nav
        aria-label="Primary Navigation"
        className="navbar max-w-5xl mx-auto px-4"
      >
        {/* Left: Brand Logo */}
        <div className="navbar-start">
          <Link href="/" className="font-bold text-base sm:text-lg tracking-tight">
            JBC Premium Calculator
          </Link>
        </div>

        {/* Right: Desktop Navigation */}
        <div className="navbar-end hidden md:flex items-center gap-2">
          <Link href="/calculator" className="btn btn-ghost btn-sm text-white">
            ক্যালকুলেটর
          </Link>

          {!isPending && session ? (
            <>
              {session.user?.role === "admin" && (
                <Link href="/admin" className="btn btn-warning btn-sm">
                  Admin Panel
                </Link>
              )}
              <span className="badge badge-outline text-xs text-slate-200 px-3 py-2">
                {session.user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-error btn-sm text-white"
              >
                লগআউট
              </button>
            </>
          ) : (
            !isPending && (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm text-white">
                  লগইন
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm">
                  রেজিস্টার
                </Link>
              </>
            )
          )}
        </div>

        {/* Right: Mobile Dropdown */}
        <div className="navbar-end md:hidden">
          <div className="dropdown dropdown-end">
            <button
              type="button"
              tabIndex={0}
              aria-label="Open Navigation Menu"
              className="btn btn-ghost btn-sm"
            >
              ☰
            </button>
            <ul
              tabIndex={0}
              className="menu menu-sm dropdown-content bg-[#1a365d] border border-white/15 rounded-box z-50 mt-3 w-52 p-2 shadow space-y-1"
            >
              <li>
                <Link href="/calculator">ক্যালকুলেটর</Link>
              </li>
              {!isPending && session ? (
                <>
                  <li className="px-3 py-1 text-xs text-slate-300">
                    {session.user.name}
                  </li>
                  {session.user?.role === "admin" && (
                    <li>
                      <Link href="/admin" className="text-amber-300 font-semibold">
                        Admin Panel
                      </Link>
                    </li>
                  )}
                  <li>
                    <button type="button" onClick={handleLogout} className="text-red-300">
                      লগআউট
                    </button>
                  </li>
                </>
              ) : (
                !isPending && (
                  <>
                    <li>
                      <Link href="/login">লগইন</Link>
                    </li>
                    <li>
                      <Link href="/register">রেজিস্টার</Link>
                    </li>
                  </>
                )
              )}
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
}