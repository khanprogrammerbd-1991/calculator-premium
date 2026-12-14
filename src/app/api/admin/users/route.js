import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth, isPlanExpired, revokeUserSessions } from "@/lib/auth";
import { db } from "@/lib/db";

const VALID_PAYMENT_MEDIA = new Set([
  "",
  "bKash",
  "Nagad",
  "Rocket",
  "Upay",
  "Bank",
  "Cash",
]);

function sanitizeMedia(raw) {
  const val = String(raw || "").trim().slice(0, 40);
  return VALID_PAYMENT_MEDIA.has(val) ? val : val;
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await db
    .collection("user")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  const sanitized = users.map((u) => {
    const idStr = String(u._id);
    return {
      _id: idStr,
      id: idStr,
      name: u.name || "",
      email: u.email || "",
      mobile: u.mobile || "",
      designation: u.designation || "",
      role: u.role || "member",
      approved: Boolean(u.approved),
      plan: u.plan || "pro",
      planExpiresAt: u.planExpiresAt || "",
      expired: u.role !== "admin" && isPlanExpired(u.planExpiresAt),
      paymentAmount: Number(u.paymentAmount || 0),
      paymentMedia: u.paymentMedia || "",
      paymentUpdatedAt: u.paymentUpdatedAt || "",
      createdAt: u.createdAt || null,
    };
  });

  return NextResponse.json({ users: sanitized });
}

export async function POST(request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));

  const name = String(body.name || "").trim().slice(0, 80);
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const mobile = String(body.mobile || "")
    .replace(/[\s-]+/g, "")
    .trim();
  const designation = String(body.designation || "")
    .trim()
    .slice(0, 80);
  const plan = body.plan === "premium" ? "premium" : "pro";
  const approved = body.approved !== false;

  const rawAmount = String(body.paymentAmount ?? "").trim();
  const paymentAmount = rawAmount ? Number(rawAmount) : 0;
  const paymentMedia = sanitizeMedia(body.paymentMedia);

  if (!name || !email || !password || !mobile) {
    return NextResponse.json(
      { error: "Name, Email, Password, and Mobile are required." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(mobile)) {
    return NextResponse.json(
      { error: "Enter a valid 11-digit mobile number (e.g., 017XXXXXXXX)." },
      { status: 400 }
    );
  }

  if (!Number.isFinite(paymentAmount) || paymentAmount < 0) {
    return NextResponse.json(
      { error: "Payment amount must be a valid non-negative number." },
      { status: 400 }
    );
  }

  let planExpiresAt = "";
  if (typeof body.planExpiresAt === "string" && body.planExpiresAt.trim()) {
    const parsed = new Date(body.planExpiresAt.trim());
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(
        { error: "Please enter a valid expiry date/time." },
        { status: 400 }
      );
    }
    planExpiresAt = parsed.toISOString();
  }

  const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const existing = await db.collection("user").findOne({
    email: { $regex: `^${escapedEmail}$`, $options: "i" },
  });

  if (existing) {
    return NextResponse.json(
      { error: "A user with this email already exists." },
      { status: 409 }
    );
  }

  try {
    // Create user + hashed password account via Better Auth (autoSignIn is false)
    await auth.api.signUpEmail({
      body: {
        name,
        email,
        password,
        mobile,
        designation,
      },
    });
  } catch (err) {
    const msg =
      err?.body?.message ||
      err?.message ||
      "Failed to create user account.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const nowIso = new Date().toISOString();
  await db.collection("user").updateOne(
    { email: { $regex: `^${escapedEmail}$`, $options: "i" } },
    {
      $set: {
        approved,
        plan,
        planExpiresAt,
        paymentAmount,
        paymentMedia,
        ...(paymentAmount > 0 || paymentMedia
          ? { paymentUpdatedAt: nowIso }
          : {}),
      },
    }
  );

  return NextResponse.json({ success: true }, { status: 201 });
}

export async function PATCH(request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const targetId = String(body.userId || "").trim();

  if (!targetId) {
    return NextResponse.json({ error: "User ID required" }, { status: 400 });
  }

  // Prevent admin from locking themselves out
  if (targetId === String(session.user.id)) {
    return NextResponse.json(
      { error: "You cannot modify your own account." },
      { status: 400 }
    );
  }

  const filter = ObjectId.isValid(targetId)
    ? { _id: new ObjectId(targetId) }
    : { _id: targetId };

  const updates = {};

  if (typeof body.approved === "boolean") {
    updates.approved = body.approved;
  }

  if (body.plan === "pro" || body.plan === "premium") {
    updates.plan = body.plan;
  }

  if (typeof body.planExpiresAt === "string") {
    const trimmed = body.planExpiresAt.trim();
    if (!trimmed) {
      updates.planExpiresAt = "";
    } else {
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Please enter a valid expiry date/time." },
          { status: 400 }
        );
      }
      updates.planExpiresAt = parsed.toISOString();
    }
  }

  if (body.paymentAmount !== undefined) {
    const rawAmt = String(body.paymentAmount).trim();
    const parsedAmt = rawAmt === "" ? 0 : Number(rawAmt);
    if (!Number.isFinite(parsedAmt) || parsedAmt < 0) {
      return NextResponse.json(
        { error: "Payment amount must be a valid non-negative number." },
        { status: 400 }
      );
    }
    updates.paymentAmount = parsedAmt;
    updates.paymentUpdatedAt = new Date().toISOString();
  }

  if (body.paymentMedia !== undefined) {
    updates.paymentMedia = sanitizeMedia(body.paymentMedia);
    updates.paymentUpdatedAt = new Date().toISOString();
  }

  await db.collection("user").updateOne(filter, { $set: updates });

  // Immediately kick out user if unapproved or subscription expiry is in the past
  if (
    updates.approved === false ||
    (updates.planExpiresAt && isPlanExpired(updates.planExpiresAt))
  ) {
    await revokeUserSessions(targetId);
  }

  return NextResponse.json({ success: true });
}