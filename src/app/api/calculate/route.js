import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { auth, resolveUserTier } from "@/lib/auth";
import { benefitsMap } from "@/data/policyMeta";
import { computeCalculation } from "@/lib/calculatePremium";

const GUEST_LIMIT = 2;
const GUEST_COOKIE_NAME = "jbc_guest_quota";

function signCount(count) {
  const secret = process.env.BETTER_AUTH_SECRET || "fallback-dev-secret";
  const sig = crypto
    .createHmac("sha256", secret)
    .update(String(count))
    .digest("hex")
    .slice(0, 24);
  return `${count}.${sig}`;
}

function readVerifiedGuestCount(rawCookie) {
  if (!rawCookie || typeof rawCookie !== "string") return 0;
  const [countStr, sig] = rawCookie.split(".");
  const count = parseInt(countStr, 10);
  if (Number.isNaN(count) || count < 0 || !sig) return 0;
  return signCount(count) === rawCookie ? count : GUEST_LIMIT;
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  const tier = resolveUserTier(session?.user);
  const isActiveMember = tier === "pro" || tier === "premium";

  if (isActiveMember) {
    return NextResponse.json({
      isGuest: false,
      tier,
      guestRemaining: null,
    });
  }

  const cookieStore = await cookies();
  const guestCount = readVerifiedGuestCount(
    cookieStore.get(GUEST_COOKIE_NAME)?.value
  );

  return NextResponse.json({
    isGuest: true,
    tier,
    guestRemaining: Math.max(0, GUEST_LIMIT - guestCount),
  });
}

export async function POST(request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const tier = resolveUserTier(session?.user);
    const isActiveMember = tier === "pro" || tier === "premium";

    const cookieStore = await cookies();
    let guestCount = 0;

    if (!isActiveMember) {
      guestCount = readVerifiedGuestCount(
        cookieStore.get(GUEST_COOKIE_NAME)?.value
      );

      if (guestCount >= GUEST_LIMIT) {
        return NextResponse.json(
          {
            error:
              tier === "expired"
                ? "আপনার সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে এবং গেস্ট সীমা (২টি হিসাব) পূর্ণ হয়েছে। পুনরায় ব্যবহার করতে সাবস্ক্রিপশন নবায়ন করুন।"
                : "গেস্ট মোডে সর্বোচ্চ ২টি হিসাবের সীমা শেষ হয়েছে। আনলিমিটেড হিসাব ও PDF ডাউনলোডের জন্য লগইন বা রেজিস্টার করুন।",
            code: "GUEST_LIMIT_REACHED",
            guestRemaining: 0,
            tier,
          },
          { status: 403 }
        );
      }
    }

    const body = await request.json().catch(() => ({}));
    const result = computeCalculation(body);
    const tableKey = String(body?.tableType || "table_05");
    const benefits = benefitsMap[tableKey] || benefitsMap.table_03;

    if (!result || result.error) {
      return NextResponse.json(
        {
          error: result?.error || "হিসাব করতে সমস্যা হয়েছে।",
          guestRemaining: isActiveMember
            ? null
            : Math.max(0, GUEST_LIMIT - guestCount),
        },
        { status: 400 }
      );
    }

    const nextGuestCount = isActiveMember ? 0 : guestCount + 1;
    const guestRemaining = isActiveMember
      ? null
      : Math.max(0, GUEST_LIMIT - nextGuestCount);

    const response = NextResponse.json({
      result,
      benefits,
      tier,
      guestRemaining,
    });

    // Update signed httpOnly cookie ONLY for guest/expired users (zero DB writes)
    if (!isActiveMember) {
      response.cookies.set(GUEST_COOKIE_NAME, signCount(nextGuestCount), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (error) {
    console.error("Calculation API error:", error);
    return NextResponse.json(
      { error: "হিসাব করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}