import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, resolveUserTier } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  PLAN_POLICYHOLDER_LIMITS,
  computeDueInfo,
  deriveInitialNextDueDate,
} from "@/lib/policyholderHelper";

const VALID_MODES = new Set(["yearly", "half_yearly", "monthly", "single"]);

export async function GET(request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const tier = resolveUserTier(session?.user);

  if (tier !== "pro" && tier !== "premium") {
    return NextResponse.json(
      { error: "শুধুমাত্র সক্রিয় Pro এবং Premium সদস্যদের জন্য প্রযোজ্য।" },
      { status: 403 }
    );
  }

  const userId = String(session.user.id);
  const { searchParams } = new URL(request.url);
  const q = String(searchParams.get("q") || "").trim();

  const filter = { userId };
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: escaped, $options: "i" };
    filter.$or = [
      { policyholderName: regex },
      { policyholderMobile: regex },
      { policyNo: regex },
    ];
  }

  const docs = await db
    .collection("policyholders")
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(1000)
    .toArray();

  const totalCount = await db
    .collection("policyholders")
    .countDocuments({ userId });

  const items = docs.map((doc) => ({
    ...doc,
    _id: String(doc._id),
    dueInfo: computeDueInfo(doc),
  }));

  const maxLimit = PLAN_POLICYHOLDER_LIMITS[tier] ?? 30;

  return NextResponse.json({
    items,
    totalCount,
    plan: tier,
    limit: maxLimit === Infinity ? null : maxLimit,
  });
}

export async function POST(request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const tier = resolveUserTier(session?.user);

  if (tier !== "pro" && tier !== "premium") {
    return NextResponse.json(
      { error: "পলিসিহোল্ডার যোগ করতে সক্রিয় Pro বা Premium প্ল্যান প্রয়োজন।" },
      { status: 403 }
    );
  }

  const userId = String(session.user.id);
  const maxLimit = PLAN_POLICYHOLDER_LIMITS[tier] ?? 30;

  const currentCount = await db
    .collection("policyholders")
    .countDocuments({ userId });

  if (currentCount >= maxLimit) {
    return NextResponse.json(
      {
        error: `Pro প্ল্যানে সর্বোচ্চ ${maxLimit} জন পলিসিহোল্ডার সংরক্ষণ করা যায়। আনলিমিটেড যোগ করতে Premium প্ল্যানে আপগ্রেড করুন।`,
      },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));

  // 4 Compulsory inputs: Name, Policy No, Premium, Mobile
  const policyholderName = String(body.policyholderName || "")
    .trim()
    .slice(0, 80);
  const policyNo = String(body.policyNo || "").trim().slice(0, 40);
  const premium = Number(body.premium);
  const policyholderMobile = String(body.policyholderMobile || "")
    .replace(/[\s-]+/g, "")
    .trim();

  // 4 Optional inputs: Commencement Date, Table, Term, Mode
  const commencementDate = String(body.commencementDate || "").trim();
  const table = String(body.table || "").trim().slice(0, 60);
  const rawTerm = String(body.term || "").trim();
  const term = rawTerm ? Number(rawTerm) : null;
  const paymentMode = VALID_MODES.has(String(body.paymentMode || "").trim())
    ? String(body.paymentMode).trim()
    : "yearly";

  if (!policyholderName || !policyNo || !policyholderMobile) {
    return NextResponse.json(
      { error: "নাম, পলিসি নং, প্রিমিয়াম এবং মোবাইল নম্বর অবশ্যই দিতে হবে।" },
      { status: 400 }
    );
  }

  if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(policyholderMobile)) {
    return NextResponse.json(
      { error: "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।" },
      { status: 400 }
    );
  }

  if (!Number.isFinite(premium) || premium <= 0) {
    return NextResponse.json(
      { error: "সঠিক প্রিমিয়ামের পরিমাণ দিন।" },
      { status: 400 }
    );
  }

  if (commencementDate && !/^\d{4}-\d{2}-\d{2}$/.test(commencementDate)) {
    return NextResponse.json(
      { error: "সঠিক Commencement Date নির্বাচন করুন।" },
      { status: 400 }
    );
  }

  if (term !== null && (!Number.isFinite(term) || term < 1 || term > 60)) {
    return NextResponse.json(
      { error: "সঠিক বীমার মেয়াদ (Term) দিন।" },
      { status: 400 }
    );
  }

  const duplicate = await db
    .collection("policyholders")
    .findOne({ userId, policyNo });

  if (duplicate) {
    return NextResponse.json(
      { error: "এই পলিসি নং ইতিমধ্যে আপনার তালিকায় যুক্ত আছে।" },
      { status: 409 }
    );
  }

  const nextDueDate = deriveInitialNextDueDate(commencementDate, paymentMode);
  const now = new Date().toISOString();

  const newDoc = {
    userId,
    policyholderName,
    policyNo,
    premium,
    policyholderMobile,
    commencementDate,
    table,
    term,
    paymentMode,
    nextDueDate,
    createdAt: now,
    updatedAt: now,
  };

  const inserted = await db.collection("policyholders").insertOne(newDoc);

  return NextResponse.json(
    {
      item: {
        ...newDoc,
        _id: String(inserted.insertedId),
        dueInfo: computeDueInfo(newDoc),
      },
    },
    { status: 201 }
  );
}