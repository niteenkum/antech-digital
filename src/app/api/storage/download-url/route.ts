import { NextRequest, NextResponse } from "next/server";
import { createSignedDownloadUrl, isR2Configured } from "@/lib/r2";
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

    const body = (await request.json()) as {
      key?: string;
      download?: boolean;
      fileName?: string;
    };

    const key = body.key?.trim() ?? "";
    if (!key || key.includes("..")) {
      return NextResponse.json({ error: "Invalid file key." }, { status: 400 });
    }

    const ownerUid = extractClientUidFromKey(key);
    if (!ownerUid || !canAccessClientNamespace(user, ownerUid)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const url = await createSignedDownloadUrl({
      key,
      fileName: body.fileName,
      download: Boolean(body.download),
      expiresIn: 900,
    });

    return NextResponse.json({ url });
  } catch (err) {
    console.error("[Storage download-url error]", err);
    return NextResponse.json(
      { error: "Failed to generate file link." },
      { status: 500 }
    );
  }
}
