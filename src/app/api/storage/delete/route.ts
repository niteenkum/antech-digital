import { NextRequest, NextResponse } from "next/server";
import { deleteR2Object, isR2Configured } from "@/lib/r2";
import {
  canAccessClientNamespace,
  extractClientUidFromKey,
  verifyFirebaseIdToken,
} from "@/lib/server-auth";

export async function POST(request: NextRequest) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json(
        { error: "File storage is temporarily unavailable." },
        { status: 503 }
      );
    }

    const user = await verifyFirebaseIdToken(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = (await request.json()) as { key?: string };
    const key = body.key?.trim() ?? "";
    if (!key || key.includes("..")) {
      return NextResponse.json({ error: "Invalid file key." }, { status: 400 });
    }

    const ownerUid = extractClientUidFromKey(key);
    if (!ownerUid || !canAccessClientNamespace(user, ownerUid)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    await deleteR2Object(key);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Storage delete error]", err);
    return NextResponse.json(
      { error: "Failed to delete file." },
      { status: 500 }
    );
  }
}
