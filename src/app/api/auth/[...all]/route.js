import { auth } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";

const handler = toNextJsHandler(auth);

export async function GET(request) {
  try {
    await clientPromise;
    return await handler.GET(request);
  } catch (error) {
    console.error("Auth GET Error:", error);
    return NextResponse.json(
      { message: error?.message || "Database or Auth GET error" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await clientPromise;
    return await handler.POST(request);
  } catch (error) {
    console.error("Auth POST Error:", error);
    return NextResponse.json(
      { message: error?.message || "Database or Auth POST error" },
      { status: 500 }
    );
  }
}