import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { benefitsMap } from "@/data/policyMeta";
import { computeCalculation } from "@/lib/calculatePremium";

const GUEST_LIMIT = 5;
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
  if (session?.user) {
    return NextResponse.json({ isGuest: false, guestRemaining: null });
  }

  const cookieStore = await cookies();
  const guestCount = readVerifiedGuestCount(
    cookieStore.get(GUEST_COOKIE_NAME)?.value
  );

  return NextResponse.json({
    isGuest: true,
    guestRemaining: Math.max(0, GUEST_LIMIT - guestCount),
  });
}

export async function POST(request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const isGuest = !session?.user;

    if (
      session?.user &&
      session.user.role !== "admin" &&
      session.user.approved !== true
    ) {
      return NextResponse.json(
        { error: "আপনার একাউন্টটি এখনো অনুমোদিত নয়।" },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    let guestCount = 0;

    if (isGuest) {
      guestCount = readVerifiedGuestCount(
        cookieStore.get(GUEST_COOKIE_NAME)?.value
      );
      if (guestCount >= GUEST_LIMIT) {
        return NextResponse.json(
          {
            code: "GUEST_LIMIT_REACHED",
            error:
              "গেস্ট হিসেবে আপনার ৫টি ফ্রি হিসাব শেষ হয়েছে। অনুগ্রহ করে Sign Up করুন।",
            guestRemaining: 0,
          },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const sanitizedInputs = {
      ...body,
      policyholderName:
        typeof body.policyholderName === "string"
          ? body.policyholderName.trim().slice(0, 80)
          : "",
    };

    const result = computeCalculation(sanitizedInputs);
    const benefits =
      benefitsMap[sanitizedInputs.tableType] || benefitsMap.table_03;

    const nextGuestCount =
      isGuest && !result.error ? guestCount + 1 : guestCount;
    const guestRemaining = isGuest
      ? Math.max(0, GUEST_LIMIT - nextGuestCount)
      : null;

    const response = NextResponse.json({
      result,
      benefits,
      guestRemaining,
    });

    if (isGuest && !result.error) {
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
    console.error("Calculate API Error:", error);
    return NextResponse.json(
      { error: "প্রিমিয়াম হিসাব করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}