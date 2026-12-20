import type { NextRequest } from "next/server";

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

function getAllowedAdminEmails(): string[] {
  const raw = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.trim() ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Verifies a Firebase ID token from the Authorization Bearer header using
 * Google's Identity Toolkit REST lookup endpoint (no service account JSON needed).
 */
export async function verifyFirebaseIdToken(
  request: NextRequest
): Promise<VerifiedFirebaseUser | null> {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };

    const user = data.users?.[0];
    if (!user?.localId) return null;

    const email = (user.email ?? "").toLowerCase();
    const emailVerified = Boolean(user.emailVerified);
    const allowedAdmins = getAllowedAdminEmails();
    const isAdmin =
      emailVerified &&
      allowedAdmins.length > 0 &&
      allowedAdmins.includes(email);

    return {
      uid: user.localId,
      email,
      emailVerified,
      isAdmin,
    };
  } catch {
    return null;
  }
}

export function canAccessClientNamespace(
  user: VerifiedFirebaseUser,
  clientUid: string
): boolean {
  if (!clientUid) return false;
  return user.isAdmin || user.uid === clientUid;
}

export function extractClientUidFromKey(key: string): string | null {
  const match = key.match(/^clients\/([^/]+)\//);
  return match?.[1] ?? null;
}
