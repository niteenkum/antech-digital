import { NextRequest, NextResponse } from "next/server";
import {
  buildR2ObjectKey,
  getR2PublicUrl,
  isR2Configured,
  uploadBufferToR2,
  type R2UploadCategory,
} from "@/lib/r2";
import {
  canAccessClientNamespace,
  verifyFirebaseIdToken,
} from "@/lib/server-auth";

const ALLOWED_CATEGORIES: R2UploadCategory[] = ["logo", "document", "chat"];
const MAX_PROXY_BYTES = 4 * 1024 * 1024; // 4 MB (fits within serverless body limits)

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

    const formData = await request.formData();
    const file = formData.get("file");
    const clientUid = String(formData.get("clientUid") ?? "").trim();
    const projectId = String(formData.get("projectId") ?? "").trim();
    const category = String(formData.get("category") ?? "") as R2UploadCategory;

    if (
      !(file instanceof File) ||
      !clientUid ||
      !ALLOWED_CATEGORIES.includes(category)
    ) {
      return NextResponse.json(
        { error: "Missing or invalid upload parameters." },
        { status: 400 }
      );
    }

    if (!canAccessClientNamespace(user, clientUid)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const contentType = file.type || "application/octet-stream";
    if (category === "logo" && !contentType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Logo must be an image file (PNG, JPG, WebP, SVG)." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_PROXY_BYTES) {
      return NextResponse.json(
        { error: "File exceeds direct upload limit (4 MB)." },
        { status: 400 }
      );
    }

    const key = buildR2ObjectKey({
      clientUid,
      category,
      projectId: projectId || undefined,
      fileName: file.name,
    });

    const bytes = new Uint8Array(await file.arrayBuffer());
    await uploadBufferToR2({
      key,
      body: bytes,
      contentType,
    });

    const publicUrl = category === "logo" ? getR2PublicUrl(key) : null;

    return NextResponse.json({
      key,
      publicUrl,
      name: file.name,
      size: file.size,
      contentType,
    });
  } catch (err) {
    console.error("[Storage proxy upload error]", err);
    return NextResponse.json(
      { error: "Could not upload file right now. Please try again." },
      { status: 500 }
    );
  }
}
