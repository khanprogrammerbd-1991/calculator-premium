import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, resolveUserTier } from "@/lib/auth";
import AgentDashboard from "@/components/AgentDashboard";

async function DashboardContent() {
  let session = null;
  try {
    session = await auth.api.getSession({ headers: await headers() });
  } catch (err) {
    console.error("Dashboard getSession failed:", err);
  }

  const tier = resolveUserTier(session?.user);

  if (tier === "guest") {
    redirect("/login");
  }

  if (tier === "expired") {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white rounded-xl shadow-md border border-red-200 p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-red-700">
            সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে (Pay Subscription)
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            আপনার একাউন্টের সাবস্ক্রিপশনের মেয়াদ শেষ হয়ে গেছে। ড্যাশবোর্ড ও
            আনলিমিটেড ক্যালকুলেটর পুনরায় চালু করতে অনুগ্রহ করে অ্যাডমিনের সাথে
            যোগাযোগ করে সাবস্ক্রিপশন ফি পরিশোধ করুন।
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link href="/calculator" className="btn btn-outline btn-sm">
              ক্যালকুলেটরে ফিরে যান
            </Link>
            <Link href="/login" className="btn btn-primary btn-sm">
              লগইন পেজ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AgentDashboard
      user={{
        name: session.user.name || "",
        designation: session.user.designation || "",
        mobile: session.user.mobile || "",
        role: session.user.role || "member",
        plan: tier,
        planExpiresAt: session.user.planExpiresAt || "",
      }}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-10 text-center text-sm text-slate-500">
          ড্যাশবোর্ড লোড হচ্ছে...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}