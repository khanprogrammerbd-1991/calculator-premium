import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth, revokeUserSessions } from "@/lib/auth";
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

export async function POST(request) {
  const session = await verifyAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const {
      name,
      email,
      password,
      role = "member",
      approved = true,
    } = await request.json();

    const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
    const cleanEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
    const cleanPassword = typeof password === "string" ? password.trim() : "";

    if (!cleanName || !cleanEmail || !cleanPassword) {
      return NextResponse.json(
        { error: "নাম, ইমেইল এবং পাসওয়ার্ড অবশ্যই দিতে হবে।" },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: "সঠিক ইমেইল ঠিকানা দিন।" },
        { status: 400 }
      );
    }

    if (cleanPassword.length < 8) {
      return NextResponse.json(
        { error: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }

    if (!["member", "admin"].includes(role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db.collection("user").findOne({ email: cleanEmail });
    if (existing) {
      return NextResponse.json(
        { error: "এই ইমেইল দিয়ে আগেই একটি একাউন্ট তৈরি করা আছে।" },
        { status: 409 }
      );
    }

    const created = await auth.api.signUpEmail({
      body: {
        name: cleanName,
        email: cleanEmail,
        password: cleanPassword,
      },
    });

    if (!created?.user) {
      return NextResponse.json(
        { error: "নতুন ব্যবহারকারী তৈরি করা সম্ভব হয়নি।" },
        { status: 500 }
      );
    }

    const finalApproved = role === "admin" ? true : Boolean(approved);

    await db.collection("user").updateOne(
      { email: cleanEmail },
      {
        $set: {
          role,
          approved: finalApproved,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json(
      {
        message: "নতুন ব্যবহারকারী সফলভাবে তৈরি করা হয়েছে।",
        user: {
          id: created.user.id,
          name: cleanName,
          email: cleanEmail,
          role,
          approved: finalApproved,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin Create User Error:", error);
    return NextResponse.json(
      {
        error:
          error?.body?.message ||
          error?.message ||
          "ব্যবহারকারী তৈরিতে সমস্যা হয়েছে।",
      },
      { status: error?.statusCode || 500 }
    );
  }
}

export async function PATCH(request) {
  const session = await verifyAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const { userId, role, approved, newPassword } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "User ID is required." }, { status: 400 });
    }

    if (String(userId) === String(session.user.id)) {
      return NextResponse.json(
        { error: "আপনি নিজের অ্যাডমিন একাউন্ট এখান থেকে পরিবর্তন করতে পারবেন না।" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const linkedUserIds = ObjectId.isValid(userId)
      ? [userId, new ObjectId(userId)]
      : [userId];

    // Admin password reset for a member who forgot their password
    if (newPassword !== undefined) {
      if (typeof newPassword !== "string" || newPassword.trim().length < 8) {
        return NextResponse.json(
          { error: "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" },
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
          { error: "এই ব্যবহারকারীর পাসওয়ার্ড একাউন্ট খুঁজে পাওয়া যায়নি।" },
          { status: 404 }
        );
      }

      await revokeUserSessions(userId);

      return NextResponse.json({ message: "পাসওয়ার্ড সফলভাবে রিসেট করা হয়েছে।" });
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
        return NextResponse.json(
          { error: "Invalid approval value." },
          { status: 400 }
        );
      }
      updates.approved = approved;
    }

    if (Object.keys(updates).length === 1) {
      return NextResponse.json(
        { error: "No valid fields to update." },
        { status: 400 }
      );
    }

    const result = await db
      .collection("user")
      .updateOne(buildUserIdFilter(userId), { $set: updates });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (updates.approved === false) {
      await revokeUserSessions(userId);
    }

    return NextResponse.json({
      message: "User updated successfully.",
      role: updates.role,
      approved: updates.approved,
    });
  } catch (error) {
    console.error("Admin Update User Error:", error);
    return NextResponse.json(
      { error: "ব্যবহারকারীর তথ্য আপডেট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const session = await verifyAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "User ID is required." }, { status: 400 });
    }

    if (String(userId) === String(session.user.id)) {
      return NextResponse.json(
        { error: "আপনি নিজের অ্যাডমিন একাউন্ট মুছে ফেলতে পারবেন না।" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const deleted = await db
      .collection("user")
      .deleteOne(buildUserIdFilter(userId));

    if (deleted.deletedCount === 0) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const linkedUserIds = ObjectId.isValid(userId)
      ? [userId, new ObjectId(userId)]
      : [userId];

    await Promise.all([
      revokeUserSessions(userId),
      db.collection("account").deleteMany({ userId: { $in: linkedUserIds } }),
    ]);

    return NextResponse.json({ message: "User deleted successfully." });
  } catch (error) {
    console.error("Admin Delete User Error:", error);
    return NextResponse.json(
      { error: "ব্যবহারকারী মুছে ফেলতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}