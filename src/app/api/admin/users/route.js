import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth, isPlanExpired, revokeUserSessions } from "@/lib/auth";
import { db } from "@/lib/db";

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

  const sanitized = users.map((u) => ({
    _id: String(u._id),
    name: u.name || "",
    email: u.email || "",
    mobile: u.mobile || "",
    designation: u.designation || "",
    role: u.role || "member",
    approved: Boolean(u.approved),
    plan: u.plan || "pro",
    planExpiresAt: u.planExpiresAt || "",
    expired: u.role !== "admin" && isPlanExpired(u.planExpiresAt),
    createdAt: u.createdAt || null,
  }));

  return NextResponse.json({ users: sanitized });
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
      { error: "নিজের অ্যাডমিন একাউন্ট পরিবর্তন করা যাবে না।" },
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
          { error: "সঠিক Expiry তারিখ/সময় দিন।" },
          { status: 400 }
        );
      }
      updates.planExpiresAt = parsed.toISOString();
    }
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