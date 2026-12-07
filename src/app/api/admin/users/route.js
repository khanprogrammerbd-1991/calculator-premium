import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";

function buildUserIdFilter(userId) {
  if (ObjectId.isValid(userId)) {
    return { _id: new ObjectId(userId) };
  }
  return { _id: userId };
}

async function verifyAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user?.role !== "admin") {
    return null;
  }
  return session;
}

export async function PATCH(request) {
  const session = await verifyAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { userId, role, approved, newPassword } = await request.json();
  if (!userId) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }

  if (userId === session.user.id) {
    return NextResponse.json(
      { error: "আপনি নিজের অ্যাডমিন একাউন্ট এখান থেকে পরিবর্তন করতে পারবেন না।" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const linkedUserIds = ObjectId.isValid(userId)
    ? [userId, new ObjectId(userId)]
    : [userId];

  // Handle Admin Password Reset for a member who forgot their password
  if (newPassword !== undefined) {
    if (typeof newPassword !== "string" || newPassword.trim().length < 6) {
      return NextResponse.json(
        { error: "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }

    const ctx = await auth.$context;
    const hashedPassword = await ctx.password.hash(newPassword.trim());

    const accountUpdate = await db.collection("account").updateOne(
      { userId: { $in: linkedUserIds }, providerId: "credential" },
      { $set: { password: hashedPassword, updatedAt: new Date() } }
    );

    if (accountUpdate.matchedCount === 0) {
      return NextResponse.json(
        { error: "এই ব্যবহারকারীর পাসওয়ার্ড একাউন্ট খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    await db.collection("session").deleteMany({ userId: { $in: linkedUserIds } });

    return NextResponse.json({ message: "পাসওয়ার্ড সফলভাবে রিসেট করা হয়েছে।" });
  }

  const updates = { updatedAt: new Date() };

  if (role !== undefined) {
    if (!["member", "admin"].includes(role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }
    updates.role = role;
    if (role === "admin") {
      updates.approved = true;
    }
  }

  if (approved !== undefined) {
    if (typeof approved !== "boolean") {
      return NextResponse.json({ error: "Invalid approval value." }, { status: 400 });
    }
    updates.approved = approved;
  }

  if (Object.keys(updates).length === 1) {
    return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
  }

  const result = await db
    .collection("user")
    .updateOne(buildUserIdFilter(userId), { $set: updates });

  if (result.matchedCount === 0) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (updates.approved === false) {
    await db.collection("session").deleteMany({ userId: { $in: linkedUserIds } });
  }

  return NextResponse.json({
    message: "User updated successfully.",
    role: updates.role,
    approved: updates.approved,
  });
}

export async function DELETE(request) {
  const session = await verifyAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { userId } = await request.json();
  if (!userId) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }

  if (userId === session.user.id) {
    return NextResponse.json(
      { error: "আপনি নিজের অ্যাডমিন একাউন্ট মুছে ফেলতে পারবেন না।" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const deleted = await db.collection("user").deleteOne(buildUserIdFilter(userId));

  if (deleted.deletedCount === 0) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const linkedUserIds = ObjectId.isValid(userId)
    ? [userId, new ObjectId(userId)]
    : [userId];

  await Promise.all([
    db.collection("session").deleteMany({ userId: { $in: linkedUserIds } }),
    db.collection("account").deleteMany({ userId: { $in: linkedUserIds } }),
  ]);

  return NextResponse.json({ message: "User deleted successfully." });
}