"use client";

import { useEffect, useRef, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { Camera, Loader2 } from "lucide-react";
import { db } from "@/lib/firebase";
import {
  deleteFileFromR2,
  getR2DownloadUrl,
  uploadFileToR2,
} from "@/lib/r2-client";

interface ClientLogoAvatarProps {
  clientUid: string;
  name: string;
  logoKey?: string;
  logoUrl?: string;
  sizeClass?: string;
  editable?: boolean;
  onError?: (message: string) => void;
}

export function ClientLogoAvatar({
  clientUid,
  name,
  logoKey,
  logoUrl,
  sizeClass = "h-8 w-8",
  editable = false,
  onError,
}: ClientLogoAvatarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [signedState, setSignedState] = useState<{
    key: string;
    url: string;
  } | null>(null);
  const [publicFailedKey, setPublicFailedKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const initials = (name || "C")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const shouldUsePublic =
    Boolean(logoUrl) && (!logoKey || publicFailedKey !== logoKey);

  useEffect(() => {
    if (!logoKey || shouldUsePublic) return;
    let cancelled = false;
    getR2DownloadUrl(logoKey)
      .then((url) => {
        if (!cancelled) {
          setSignedState({ key: logoKey, url });
        }
      })
      .catch(() => {
        // Keep initials fallback if signed fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, [logoKey, shouldUsePublic]);

  const activeSrc = shouldUsePublic
    ? logoUrl
    : logoKey && signedState?.key === logoKey
    ? signedState.url
    : null;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !db) return;

    if (!file.type.startsWith("image/")) {
      onError?.("Please select a PNG, JPG, WebP, or SVG image.");
      return;
    }

    setUploading(true);
    try {
      const previousKey = logoKey;
      const uploaded = await uploadFileToR2({
        file,
        category: "logo",
        clientUid,
      });

      await updateDoc(doc(db, "clients", clientUid), {
        logoKey: uploaded.key,
        logoUrl: uploaded.publicUrl ?? "",
      });

      if (previousKey && previousKey !== uploaded.key) {
        deleteFileFromR2(previousKey).catch(() => {});
      }
      setPublicFailedKey(null);
      setSignedState(null);
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : "Could not upload logo."
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      <div
        className={`${sizeClass} rounded-xl border border-[#e8e0d4] bg-[#f3ede4] overflow-hidden flex items-center justify-center`}
      >
        {activeSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeSrc}
            alt={`${name} logo`}
            onError={() => {
              if (logoKey && shouldUsePublic) {
                setPublicFailedKey(logoKey);
              }
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-[11px] font-bold text-[#14110f]">
            {initials}
          </span>
        )}
      </div>

      {editable && (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            title="Upload client logo"
            aria-label="Upload client logo"
            className="absolute inset-0 rounded-xl bg-black/0 hover:bg-black/45 flex items-center justify-center text-white opacity-0 hover:opacity-100 focus:opacity-100 transition-all cursor-pointer disabled:opacity-100 disabled:bg-black/45"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
          </button>
        </>
      )}
    </div>
  );
}
