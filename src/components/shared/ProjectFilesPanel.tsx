"use client";

import { useEffect, useRef, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  Timestamp,
} from "firebase/firestore";
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  FileArchive,
  FileSpreadsheet,
  File as FileGeneric,
  Download,
  ExternalLink,
  Trash2,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import { db } from "@/lib/firebase";
import {
  deleteFileFromR2,
  formatBytes,
  getR2DownloadUrl,
  uploadFileToR2,
} from "@/lib/r2-client";
import type { ProjectFile } from "@/types/admin";

interface ProjectFilesPanelProps {
  projectId: string;
  clientUid: string;
  role: "admin" | "client";
  currentUserUid: string;
  currentUserName: string;
}

function getFileIcon(contentType: string, name: string) {
  const lower = name.toLowerCase();
  if (contentType.startsWith("image/")) {
    return <ImageIcon className="w-4 h-4 text-[#ee4412]" />;
  }
  if (contentType === "application/pdf" || lower.endsWith(".pdf")) {
    return <FileText className="w-4 h-4 text-rose-600" />;
  }
  if (
    contentType.includes("zip") ||
    contentType.includes("tar") ||
    lower.endsWith(".zip") ||
    lower.endsWith(".rar")
  ) {
    return <FileArchive className="w-4 h-4 text-amber-600" />;
  }
  if (
    contentType.includes("sheet") ||
    contentType.includes("excel") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".xlsx")
  ) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-600" />;
  }
  return <FileGeneric className="w-4 h-4 text-[#6b635b]" />;
}

function formatDate(d: Date | null): string {
  if (!d) return "Just now";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ProjectFilesPanel({
  projectId,
  clientUid,
  role,
  currentUserUid,
  currentUserName,
}: ProjectFilesPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadName, setUploadName] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    name: string;
    url: string;
  } | null>(null);

  const queryKey = `${projectId}:${clientUid}`;
  const loading = Boolean(db && loadedKey !== queryKey);

  useEffect(() => {
    if (!db || !projectId || !clientUid) return;

    const q = query(
      collection(db, "projectFiles"),
      where("projectId", "==", projectId),
      where("clientUid", "==", clientUid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ProjectFile[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          return {
            id: d.id,
            projectId: String(data.projectId ?? ""),
            clientUid: String(data.clientUid ?? ""),
            name: String(data.name ?? "file"),
            key: String(data.key ?? ""),
            size: typeof data.size === "number" ? data.size : 0,
            contentType: String(data.contentType ?? "application/octet-stream"),
            uploadedByRole:
              data.uploadedByRole === "admin" ? "admin" : "client",
            uploadedByName: String(data.uploadedByName ?? ""),
            uploadedByUid: String(data.uploadedByUid ?? ""),
            note: data.note ? String(data.note) : undefined,
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        rows.sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
        );
        setFiles(rows);
        setLoadedKey(queryKey);
      },
      (err) => {
        const msg = err.message || "";
        if (msg.toLowerCase().includes("permission")) {
          setError(
            role === "admin"
              ? "Publish the updated security rules from Admin → Settings to enable Documents."
              : "Documents vault is being activated for your workspace. Please check back shortly."
          );
        } else {
          setError("Could not load documents right now.");
        }
        setLoadedKey(queryKey);
      }
    );

    return () => unsub();
  }, [projectId, clientUid, queryKey, role]);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !db) return;
    setError("");
    setUploading(true);

    try {
      for (const file of Array.from(fileList)) {
        setUploadName(file.name);
        setUploadProgress(0);
        const uploaded = await uploadFileToR2({
          file,
          category: "document",
          clientUid,
          projectId,
          onProgress: setUploadProgress,
        });

        await addDoc(collection(db, "projectFiles"), {
          projectId,
          clientUid,
          name: uploaded.name,
          key: uploaded.key,
          size: uploaded.size,
          contentType: uploaded.contentType,
          uploadedByRole: role,
          uploadedByName: currentUserName,
          uploadedByUid: currentUserUid,
          note: note.trim(),
          createdAt: serverTimestamp(),
        });
      }
      setNote("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload document."
      );
    } finally {
      setUploading(false);
      setUploadName("");
      setUploadProgress(0);
    }
  }

  async function handleOpenFile(file: ProjectFile, download = false) {
    setBusyFileId(file.id);
    setError("");
    try {
      const url = await getR2DownloadUrl(file.key, {
        download,
        fileName: file.name,
      });

      if (!download && file.contentType.startsWith("image/")) {
        setPreviewImage({ name: file.name, url });
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open file link."
      );
    } finally {
      setBusyFileId(null);
    }
  }

  async function handleDeleteFile(file: ProjectFile) {
    if (!db) return;
    if (!window.confirm(`Delete "${file.name}" permanently?`)) return;
    setBusyFileId(file.id);
    setError("");
    try {
      await deleteDoc(doc(db, "projectFiles", file.id));
      deleteFileFromR2(file.key).catch(() => {});
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete file."
      );
    } finally {
      setBusyFileId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Compact Drag & Drop Upload Strip */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-4 transition-colors ${
          dragging
            ? "border-[#ee4412] bg-[#ee4412]/5"
            : "border-[#dfd5c7] bg-[#fbf8f3]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e8e0d4] text-[#ee4412]">
              <UploadCloud className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#14110f]">
                {role === "client"
                  ? "Share documents, brand assets, or references"
                  : "Upload deliverables, invoices, or client docs"}
              </p>
              <p className="text-[11px] text-[#6b635b]">
                Drag &amp; drop or choose files (PDF, images, DOC, ZIP — max 25 MB each). Private to your project workspace.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (e.g. Logo SVG)"
              className="flex-1 sm:w-48 rounded-full border border-[#e8e0d4] bg-white px-3.5 py-2 text-xs text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
            />
            <input
              ref={inputRef}
              type="file"
              multiple
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-xs shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer shrink-0"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {uploadProgress}%
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  Upload File
                </>
              )}
            </button>
          </div>
        </div>

        {uploading && (
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#6b635b]">
              <span className="truncate">Uploading {uploadName}...</span>
              <span className="font-bold text-[#14110f]">
                {uploadProgress}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#e8e0d4] overflow-hidden">
              <div
                style={{ width: `${uploadProgress}%` }}
                className="h-full rounded-full bg-[#ee4412] transition-all duration-150"
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Files List */}
      {loading ? (
        <div className="py-12 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#ee4412]" />
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-2xl border border-[#efe9df] bg-[#fbf8f3]/50 py-12 text-center">
          <FileText className="w-8 h-8 text-[#c9bfb0] mx-auto" />
          <p className="mt-2.5 text-xs font-semibold text-[#14110f]">
            No documents uploaded yet
          </p>
          <p className="mt-1 text-[11px] text-[#6b635b]">
            Files shared by you or the Antech team will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {files.map((file) => {
            const canDelete =
              role === "admin" || file.uploadedByUid === currentUserUid;
            const isBusy = busyFileId === file.id;

            return (
              <div
                key={file.id}
                className="rounded-2xl border border-[#e8e0d4] bg-white p-3.5 flex flex-col justify-between gap-3 hover:border-[#c9bfb0] transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3ede4]">
                    {getFileIcon(file.contentType, file.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      title={file.name}
                      className="text-xs font-bold text-[#14110f] truncate"
                    >
                      {file.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#6b635b]">
                      <span>{formatBytes(file.size)}</span>
                      <span>·</span>
                      <span>{formatDate(file.createdAt)}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-bold ${
                          file.uploadedByRole === "admin"
                            ? "bg-[#14110f] text-white"
                            : "bg-[#ee4412]/12 text-[#ee4412]"
                        }`}
                      >
                        {file.uploadedByRole === "admin" ? "Team" : "Client"}
                      </span>
                    </div>
                    {file.note && (
                      <p className="mt-1.5 text-[11px] text-[#3f3934] bg-[#fbf8f3] rounded-lg px-2 py-1 line-clamp-2">
                        {file.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f3ede4]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleOpenFile(file, false)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] hover:bg-[#e8e0d4] px-2.5 py-1 text-[11px] font-semibold text-[#14110f] cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ExternalLink className="w-3 h-3" />
                      )}
                      {file.contentType.startsWith("image/") ? "Preview" : "Open"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleOpenFile(file, true)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e8e0d4] hover:bg-[#f3ede4] px-2.5 py-1 text-[11px] font-semibold text-[#6b635b] hover:text-[#14110f] cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3 h-3" />
                      Save
                    </button>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteFile(file)}
                      aria-label={`Delete ${file.name}`}
                      className="rounded-full p-1.5 text-[#9a9189] hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-2xl bg-white p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-2 pb-2 border-b border-[#efe9df]">
              <p className="text-xs font-bold text-[#14110f] truncate">
                {previewImage.name}
              </p>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="rounded-full p-1.5 bg-[#f3ede4] hover:bg-[#e8e0d4] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2 max-h-[75vh] overflow-auto flex items-center justify-center bg-[#fbf8f3] rounded-xl p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[70vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
