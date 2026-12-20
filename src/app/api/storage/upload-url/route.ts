import { NextRequest, NextResponse } from "next/server";
import {
  buildR2ObjectKey,
  createSignedUploadUrl,
  getR2PublicUrl,
  isR2Configured,
  type R2UploadCategory,
} from "@/lib/r2";
import {
  canAccessClientNamespace,
  verifyFirebaseIdToken,
} from "@/lib/server-auth";

const ALLOWED_CATEGORIES: R2UploadCategory[] = ["logo", "document", "chat"];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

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
      clientUid?: string;
      projectId?: string;
      category?: string;
      fileName?: string;
      contentType?: string;
      size?: number;
    };

    const clientUid = body.clientUid?.trim() ?? "";
    const projectId = body.projectId?.trim() ?? "";
    const category = body.category as R2UploadCategory;
    const fileName = body.fileName?.trim() ?? "";
    const contentType = body.contentType?.trim() || "application/octet-stream";
    const size = Number(body.size ?? 0);

    if (!clientUid || !fileName || !ALLOWED_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { error: "Missing or invalid upload parameters." },
        { status: 400 }
      );
    }

    if (!canAccessClientNamespace(user, clientUid)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (category === "logo" && !contentType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Logo must be an image file (PNG, JPG, WebP, SVG)." },
        { status: 400 }
      );
    }

    const maxBytes = category === "logo" ? MAX_LOGO_BYTES : MAX_FILE_BYTES;
    if (!Number.isFinite(size) || size <= 0 || size > maxBytes) {
      return NextResponse.json(
        {
          error: `File size must be between 1 byte and ${
            maxBytes / (1024 * 1024)
          } MB.`,
        },
        { status: 400 }
      );
    }

    const key = buildR2ObjectKey({
      clientUid,
      category,
      projectId: projectId || undefined,
      fileName,
    });

    const uploadUrl = await createSignedUploadUrl({
      key,
      contentType,
      expiresIn: 300,
    });

    const publicUrl = category === "logo" ? getR2PublicUrl(key) : null;

    return NextResponse.json({ uploadUrl, key, publicUrl });
  } catch (err) {
    console.error("[Storage upload-url error]", err);
    return NextResponse.json(
      { error: "Failed to prepare file upload." },
      { status: 500 }
    );
  }
}
