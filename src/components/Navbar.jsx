import Link from "next/link";

const navLinks = [
  { href: "/", label: "ক্যালকুলেটর" },
  { href: "/history", label: "সংরক্ষিত হিসাব" },
  { href: "/login", label: "লগইন" },
];

export default function Navbar() {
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

        {/* Right: Desktop Links */}
        <div className="navbar-end hidden md:flex">
          <ul className="menu menu-horizontal px-1 gap-1">
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-sm font-medium hover:bg-white/10">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Mobile Dropdown Menu */}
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
              className="menu menu-sm dropdown-content bg-[#1a365d] border border-white/15 rounded-box z-50 mt-3 w-48 p-2 shadow"
            >
              {navLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
}