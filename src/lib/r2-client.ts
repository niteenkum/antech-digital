"use client";

import { auth } from "@/lib/firebase";

export type UploadCategory = "logo" | "document" | "chat";

export interface UploadedR2File {
  key: string;
  publicUrl: string | null;
  name: string;
  size: number;
  contentType: string;
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB
const PROXY_UPLOAD_THRESHOLD = 4 * 1024 * 1024; // 4 MB — same-origin, zero CORS issues

async function getIdToken(): Promise<string> {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error("Please sign in to access files.");
  }
  return user.getIdToken();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val < 10 && idx > 0 ? val.toFixed(1) : Math.round(val)} ${
    units[idx]
  }`;
}

export async function uploadFileToR2(params: {
  file: File;
  category: UploadCategory;
  clientUid: string;
  projectId?: string;
  onProgress?: (percent: number) => void;
}): Promise<UploadedR2File> {
  const { file, category, clientUid, projectId, onProgress } = params;
  const maxBytes = category === "logo" ? MAX_LOGO_BYTES : MAX_UPLOAD_BYTES;
  if (file.size > maxBytes) {
    throw new Error(
      `File is too large. Max allowed is ${formatBytes(maxBytes)}.`
    );
  }

  const contentType = file.type || "application/octet-stream";
  const token = await getIdToken();

  // For files <= 4 MB (logos, images, PDFs, docs), upload via same-origin API
  // route so browser uploads never hit CORS errors and keep storage completely private.
  if (file.size <= PROXY_UPLOAD_THRESHOLD) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("clientUid", clientUid);
    formData.append("category", category);
    if (projectId) formData.append("projectId", projectId);

    return await new Promise<UploadedR2File>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/storage/upload", true);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        let data: {
          key?: string;
          publicUrl?: string | null;
          name?: string;
          size?: number;
          contentType?: string;
          error?: string;
        } = {};
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          // ignore
        }

        if (xhr.status >= 200 && xhr.status < 300 && data.key) {
          onProgress?.(100);
          resolve({
            key: data.key,
            publicUrl: data.publicUrl ?? null,
            name: data.name ?? file.name,
            size: data.size ?? file.size,
            contentType: data.contentType ?? contentType,
          });
        } else {
          reject(
            new Error(
              data.error ||
                `Upload could not be completed (${xhr.status}). Please try again.`
            )
          );
        }
      };

      xhr.onerror = () => {
        reject(
          new Error(
            "Network error while uploading file. Please check your connection and try again."
          )
        );
      };

      xhr.send(formData);
    });
  }

  const res = await fetch("/api/storage/upload-url", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      clientUid,
      projectId,
      category,
      fileName: file.name,
      contentType,
      size: file.size,
    }),
  });

  const data = (await res.json()) as {
    uploadUrl?: string;
    key?: string;
    publicUrl?: string | null;
    error?: string;
  };

  if (!res.ok || !data.uploadUrl || !data.key) {
    throw new Error(data.error || "Could not prepare file upload.");
  }

  // Upload directly to object storage using XHR for real progress tracking
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", data.uploadUrl!, true);
    xhr.setRequestHeader("Content-Type", contentType);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(
          new Error(
            `Upload could not be completed (${xhr.status}). Please try again.`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Network error while uploading file. Please check your connection and try again."
        )
      );
    };

    xhr.send(file);
  });

  return {
    key: data.key,
    publicUrl: data.publicUrl ?? null,
    name: file.name,
    size: file.size,
    contentType,
  };
}

export async function getR2DownloadUrl(
  key: string,
  options?: { download?: boolean; fileName?: string }
): Promise<string> {
  const token = await getIdToken();
  const res = await fetch("/api/storage/download-url", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      key,
      download: Boolean(options?.download),
      fileName: options?.fileName,
    }),
  });

  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || "Could not get secure file link.");
  }
  return data.url;
}

export async function deleteFileFromR2(key: string): Promise<void> {
  const token = await getIdToken();
  const res = await fetch("/api/storage/delete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ key }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Could not delete file from storage.");
  }
}
