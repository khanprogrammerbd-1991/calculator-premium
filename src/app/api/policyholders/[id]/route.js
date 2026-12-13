import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth, resolveUserTier } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  advanceDueDateByOneCycle,
  computeDueInfo,
  deriveInitialNextDueDate,
} from "@/lib/policyholderHelper";

const VALID_MODES = new Set(["yearly", "half_yearly", "monthly", "single"]);

export async function PATCH(request, context) {
  const session = await auth.api.getSession({ headers: await headers() });
  const tier = resolveUserTier(session?.user);

  if (tier !== "pro" && tier !== "premium") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const userId = String(session.user.id);
  const filter = { _id: new ObjectId(id), userId };
  const existing = await db.collection("policyholders").findOne(filter);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));

  if (body.action === "mark_paid") {
    const nextDueDate = advanceDueDateByOneCycle(existing);
    const updatedAt = new Date().toISOString();
    await db
      .collection("policyholders")
      .updateOne(filter, { $set: { nextDueDate, updatedAt } });

    const updated = { ...existing, nextDueDate, updatedAt };
    return NextResponse.json({
      item: {
        ...updated,
        _id: String(updated._id),
        dueInfo: computeDueInfo(updated),
      },
    });
  }

  const policyholderName = String(
    body.policyholderName ?? existing.policyholderName
  )
    .trim()
    .slice(0, 80);
  const policyNo = String(body.policyNo ?? existing.policyNo)
    .trim()
    .slice(0, 40);
  const premium = Number(body.premium ?? existing.premium);
  const policyholderMobile = String(
    body.policyholderMobile ?? existing.policyholderMobile
  )
    .replace(/[\s-]+/g, "")
    .trim();

  const commencementDate = String(
    body.commencementDate ?? existing.commencementDate ?? ""
  ).trim();
  const table = String(body.table ?? existing.table ?? "")
    .trim()
    .slice(0, 60);
  const rawTerm =
    body.term !== undefined ? String(body.term).trim() : String(existing.term ?? "");
  const term = rawTerm ? Number(rawTerm) : null;
  const paymentMode = VALID_MODES.has(
    String(body.paymentMode ?? existing.paymentMode).trim()
  )
    ? String(body.paymentMode ?? existing.paymentMode).trim()
    : "yearly";

  if (
    !policyholderName ||
    !policyNo ||
    !/^(?:\+?88)?01[3-9]\d{8}$/.test(policyholderMobile) ||
    !Number.isFinite(premium) ||
    premium <= 0
  ) {
    return NextResponse.json(
      { error: "নাম, পলিসি নং, প্রিমিয়াম এবং মোবাইল নম্বর সঠিকভাবে দিন।" },
      { status: 400 }
    );
  }

  const nextDueDate =
    commencementDate !== existing.commencementDate ||
    paymentMode !== existing.paymentMode
      ? deriveInitialNextDueDate(commencementDate, paymentMode)
      : existing.nextDueDate || "";

  const updatedFields = {
    policyholderName,
    policyNo,
    premium,
    policyholderMobile,
    commencementDate,
    table,
    term,
    paymentMode,
    nextDueDate,
    updatedAt: new Date().toISOString(),
  };

  await db
    .collection("policyholders")
    .updateOne(filter, { $set: updatedFields });

  const merged = { ...existing, ...updatedFields };
  return NextResponse.json({
    item: {
      ...merged,
      _id: String(merged._id),
      dueInfo: computeDueInfo(merged),
    },
  });
}

export async function DELETE(_request, context) {
  const session = await auth.api.getSession({ headers: await headers() });
  const tier = resolveUserTier(session?.user);

  if (tier !== "pro" && tier !== "premium") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const result = await db.collection("policyholders").deleteOne({
    _id: new ObjectId(id),
    userId: String(session.user.id),
  });

  if (result.deletedCount === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}