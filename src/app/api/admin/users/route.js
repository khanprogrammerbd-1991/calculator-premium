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

  const { userId, role } = await request.json();
  if (!userId || !["member", "admin"].includes(role)) {
    return NextResponse.json({ error: "Invalid user ID or role." }, { status: 400 });
  }

  if (userId === session.user.id) {
    return NextResponse.json(
      { error: "আপনি নিজের অ্যাডমিন রোল পরিবর্তন করতে পারবেন না।" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const result = await db
    .collection("user")
    .updateOne(buildUserIdFilter(userId), { $set: { role, updatedAt: new Date() } });

  if (result.matchedCount === 0) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({ message: `Role updated to ${role}.`, role });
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