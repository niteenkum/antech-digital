"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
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
  Send,
  Paperclip,
  Loader2,
  X,
  FileText,
  Image as ImageIcon,
  Download,
  Trash2,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import { db } from "@/lib/firebase";
import {
  deleteFileFromR2,
  formatBytes,
  getR2DownloadUrl,
  uploadFileToR2,
} from "@/lib/r2-client";
import { markChatSeen } from "@/lib/chat-unread";
import type { ChatAttachment, ProjectMessage } from "@/types/admin";

interface ProjectChatPanelProps {
  projectId: string;
  clientUid: string;
  role: "admin" | "client";
  currentUserUid: string;
  currentUserName: string;
  heightClass?: string;
  /** Strip outer card border/radius when rendered inside a floating popover */
  embedded?: boolean;
}

function formatTime(d: Date | null): string {
  if (!d) return "Sending...";
  const now = new Date();
  const sameDay =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const time = d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (sameDay) return time;
  return `${d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })}, ${time}`;
}

function attachmentsEqual(a: ChatAttachment[], b: ChatAttachment[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].key !== b[i].key ||
      a[i].name !== b[i].name ||
      a[i].size !== b[i].size ||
      a[i].contentType !== b[i].contentType
    ) {
      return false;
    }
  }
  return true;
}

function messageEqual(a: ProjectMessage, b: ProjectMessage): boolean {
  return (
    a.id === b.id &&
    a.text === b.text &&
    a.senderRole === b.senderRole &&
    a.senderName === b.senderName &&
    (a.createdAt?.getTime() ?? 0) === (b.createdAt?.getTime() ?? 0) &&
    attachmentsEqual(a.attachments, b.attachments)
  );
}

interface ChatMessageBubbleProps {
  msg: ProjectMessage;
  isMine: boolean;
  canDelete: boolean;
  showSenderHeader: boolean;
  isOpeningAttachment: boolean;
  onOpenAttachment: (att: ChatAttachment) => void;
  onDelete: (msg: ProjectMessage) => void;
}

/**
 * Memoized message bubble so typing in the composer or receiving a single new
 * message NEVER re-renders older messages in the conversation list.
 */
const ChatMessageBubble = memo(function ChatMessageBubble({
  msg,
  isMine,
  canDelete,
  showSenderHeader,
  isOpeningAttachment,
  onOpenAttachment,
  onDelete,
}: ChatMessageBubbleProps) {
  return (
    <div
      className={`flex ${isMine ? "justify-end" : "justify-start"} ${showSenderHeader ? "mt-2.5" : "mt-1"
        } group`}
    >
      <div
        className={`max-w-[82%] sm:max-w-[68%] rounded-2xl px-3.5 py-2 shadow-2xs ${isMine
          ? `bg-[#14110f] text-white ${showSenderHeader ? "rounded-tr-md" : ""
          } rounded-br-sm`
          : `bg-white text-[#14110f] border border-[#e8e0d4] ${showSenderHeader ? "rounded-tl-md" : ""
          } rounded-bl-sm`
          }`}
      >
        {showSenderHeader && (
          <div
            className={`flex items-center justify-between gap-4 text-[10px] mb-1 ${isMine ? "text-white/55" : "text-[#9a9189]"
              }`}
          >
            <span className="font-semibold">
              {isMine
                ? "You"
                : msg.senderName ||
                (msg.senderRole === "admin" ? "Antech Team" : "Client")}
            </span>
            <span className="flex items-center gap-1.5">
              <span>{formatTime(msg.createdAt)}</span>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(msg)}
                  aria-label="Delete message"
                  className={`opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${isMine ? "hover:text-rose-300" : "hover:text-rose-600"
                    }`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </span>
          </div>
        )}

        <div className="flex items-end gap-2">
          {msg.text && (
            <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words flex-1 min-w-0">
              {msg.text}
            </p>
          )}
          {!showSenderHeader && (
            <span
              className={`inline-flex items-center gap-1 text-[9.5px] shrink-0 pb-0.5 ${isMine ? "text-white/45" : "text-[#b0a69b]"
                }`}
            >
              <span>{formatTime(msg.createdAt)}</span>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(msg)}
                  aria-label="Delete message"
                  className={`opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${isMine ? "hover:text-rose-300" : "hover:text-rose-600"
                    }`}
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              )}
            </span>
          )}
        </div>

        {msg.attachments.length > 0 && (
          <div className={`space-y-1.5 ${msg.text ? "mt-2" : ""}`}>
            {msg.attachments.map((att) => (
              <button
                key={att.key}
                type="button"
                disabled={isOpeningAttachment}
                onClick={() => onOpenAttachment(att)}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-[11px] transition-colors cursor-pointer ${isMine
                  ? "bg-white/10 hover:bg-white/18 text-white"
                  : "bg-[#f3ede4] hover:bg-[#e8e0d4] text-[#14110f]"
                  }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {att.contentType.startsWith("image/") ? (
                    <ImageIcon className="w-3.5 h-3.5 shrink-0 text-[#ee4412]" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate font-medium">{att.name}</span>
                  <span
                    className={`shrink-0 text-[10px] ${isMine ? "text-white/55" : "text-[#6b635b]"
                      }`}
                  >
                    {formatBytes(att.size)}
                  </span>
                </span>
                {isOpeningAttachment ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0 opacity-70" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export function ProjectChatPanel({
  projectId,
  clientUid,
  role,
  currentUserUid,
  currentUserName,
  heightClass = "h-[calc(100vh-250px)] min-h-[420px]",
  embedded = false,
}: ProjectChatPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const cacheRef = useRef<Map<string, ProjectMessage>>(new Map());
  const prevCountRef = useRef<number>(0);

  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState("");
  const [openingMsgId, setOpeningMsgId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const queryKey = `${projectId}:${clientUid}`;
  const loading = Boolean(db && loadedKey !== queryKey);

  useEffect(() => {
    if (!db || !projectId || !clientUid) return;

    cacheRef.current = new Map();
    prevCountRef.current = 0;

    // Immediately mark conversation as seen when chat panel is mounted/visible
    markChatSeen(role, projectId, Date.now());

    const q = query(
      collection(db, "projectMessages"),
      where("projectId", "==", projectId),
      where("clientUid", "==", clientUid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const nextCache = new Map<string, ProjectMessage>();
        let changed = false;
        let maxTs = Date.now();

        const rows: ProjectMessage[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const rawAtts = Array.isArray(data.attachments)
            ? data.attachments
            : [];
          const createdAt = ts?.toDate ? ts.toDate() : null;
          if (createdAt) maxTs = Math.max(maxTs, createdAt.getTime());

          const fresh: ProjectMessage = {
            id: d.id,
            projectId: String(data.projectId ?? ""),
            clientUid: String(data.clientUid ?? ""),
            text: String(data.text ?? ""),
            attachments: rawAtts.map((a) => ({
              name: String((a as ChatAttachment).name ?? "file"),
              key: String((a as ChatAttachment).key ?? ""),
              size:
                typeof (a as ChatAttachment).size === "number"
                  ? (a as ChatAttachment).size
                  : 0,
              contentType: String(
                (a as ChatAttachment).contentType ?? "application/octet-stream"
              ),
            })),
            senderRole: data.senderRole === "admin" ? "admin" : "client",
            senderName: String(data.senderName ?? ""),
            senderUid: String(data.senderUid ?? ""),
            createdAt,
          };

          // Preserve object identity for unchanged messages so memo() skips re-renders
          const prev = cacheRef.current.get(d.id);
          if (prev && messageEqual(prev, fresh)) {
            nextCache.set(d.id, prev);
            return prev;
          }

          changed = true;
          nextCache.set(d.id, fresh);
          return fresh;
        });

        if (nextCache.size !== cacheRef.current.size) {
          changed = true;
        }

        if (changed) {
          rows.sort(
            (a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0)
          );
          cacheRef.current = nextCache;
          setMessages(rows);
        }

        // Keep seen timestamp fresh while user is actively viewing this chat
        markChatSeen(role, projectId, maxTs);
        setLoadedKey(queryKey);
      },
      (err) => {
        const msg = err.message || "";
        if (msg.toLowerCase().includes("permission")) {
          setError(
            role === "admin"
              ? "Publish the updated security rules from Admin → Settings to enable Chat."
              : "Live chat is being activated for your workspace. Please check back shortly."
          );
        } else {
          setError("Could not load messages right now.");
        }
        setLoadedKey(queryKey);
      }
    );

    return () => unsub();
  }, [projectId, clientUid, queryKey, role]);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({
        behavior: prevCountRef.current === 0 ? "auto" : "smooth",
      });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  function addPendingFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    setPendingFiles((prev) => [...prev, ...incoming].slice(0, 5));
  }

  async function handleSend() {
    if (!db) return;
    const trimmed = text.trim();
    if (!trimmed && pendingFiles.length === 0) return;

    setSending(true);
    setError("");
    const uploadedAttachments: ChatAttachment[] = [];

    try {
      for (let i = 0; i < pendingFiles.length; i++) {
        const file = pendingFiles[i];
        setStatusLabel(
          `Uploading ${file.name} (${i + 1}/${pendingFiles.length})...`
        );
        const uploaded = await uploadFileToR2({
          file,
          category: "chat",
          clientUid,
          projectId,
        });
        uploadedAttachments.push({
          name: uploaded.name,
          key: uploaded.key,
          size: uploaded.size,
          contentType: uploaded.contentType,
        });
      }

      setStatusLabel("Sending...");
      await addDoc(collection(db, "projectMessages"), {
        projectId,
        clientUid,
        text: trimmed,
        attachments: uploadedAttachments,
        senderRole: role,
        senderName: currentUserName,
        senderUid: currentUserUid,
        createdAt: serverTimestamp(),
      });

      markChatSeen(role, projectId, Date.now());
      setText("");
      setPendingFiles([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send message."
      );
      for (const att of uploadedAttachments) {
        deleteFileFromR2(att.key).catch(() => { });
      }
    } finally {
      setSending(false);
      setStatusLabel("");
    }
  }

  const handleOpenAttachment = useCallback(async (att: ChatAttachment) => {
    setOpeningMsgId(att.key);
    setError("");
    try {
      const url = await getR2DownloadUrl(att.key, {
        download:
          !att.contentType.startsWith("image/") &&
          att.contentType !== "application/pdf",
        fileName: att.name,
      });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open attachment."
      );
    } finally {
      setOpeningMsgId(null);
    }
  }, []);

  const handleDeleteMessage = useCallback(async (msg: ProjectMessage) => {
    if (!db) return;
    if (!window.confirm("Delete this message?")) return;
    try {
      await deleteDoc(doc(db, "projectMessages", msg.id));
      for (const att of msg.attachments) {
        deleteFileFromR2(att.key).catch(() => { });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete message."
      );
    }
  }, []);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        addPendingFiles(e.dataTransfer.files);
      }}
      className={`flex flex-col overflow-hidden transition-colors ${embedded
        ? `h-full ${dragging ? "bg-[#ee4412]/5" : "bg-[#fbf8f3]"}`
        : `rounded-2xl border ${dragging
          ? "border-[#ee4412] bg-[#ee4412]/5"
          : "border-[#e8e0d4] bg-[#fbf8f3]"
        } ${heightClass}`
        }`}
    >
      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-3">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#ee4412]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white border border-[#e8e0d4] text-[#ee4412]">
              <MessageSquare className="w-5 h-5" />
            </span>
            <p className="mt-3 text-sm font-bold text-[#14110f]">
              Start the project conversation
            </p>
            <p className="mt-1 text-xs text-[#6b635b] max-w-xs">
              Send quick updates, feedback, screenshots, or documents. Everything
              stays organized right here in real time.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const prev = idx > 0 ? messages[idx - 1] : null;
            const showSenderHeader =
              !prev ||
              prev.senderRole !== msg.senderRole ||
              prev.senderUid !== msg.senderUid;
            const isOpening = msg.attachments.some(
              (a) => a.key === openingMsgId
            );

            return (
              <ChatMessageBubble
                key={msg.id}
                msg={msg}
                isMine={msg.senderRole === role}
                canDelete={role === "admin" || msg.senderUid === currentUserUid}
                showSenderHeader={showSenderHeader}
                isOpeningAttachment={isOpening}
                onOpenAttachment={handleOpenAttachment}
                onDelete={handleDeleteMessage}
              />
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mx-3 mb-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Pending Attachments */}
      {pendingFiles.length > 0 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1.5">
          {pendingFiles.map((file, idx) => (
            <span
              key={`${file.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#e8e0d4] px-2.5 py-1 text-[11px] text-[#14110f]"
            >
              {file.type.startsWith("image/") ? (
                <ImageIcon className="w-3 h-3 text-[#ee4412]" />
              ) : (
                <FileText className="w-3 h-3 text-[#6b635b]" />
              )}
              <span className="max-w-[140px] truncate">{file.name}</span>
              <button
                type="button"
                onClick={() =>
                  setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                }
                aria-label="Remove attachment"
                className="text-[#9a9189] hover:text-rose-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="border-t border-[#e8e0d4] bg-white p-2.5 sm:p-3 flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={(e) => {
            addPendingFiles(e.target.files);
            e.target.value = "";
          }}
          className="hidden"
        />
        <button
          type="button"
          disabled={sending}
          onClick={() => fileInputRef.current?.click()}
          title="Attach files (max 5, 25MB each)"
          aria-label="Attach files"
          className="rounded-full p-2.5 border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] text-[#6b635b] hover:text-[#14110f] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <textarea
          rows={1}
          name="chat-message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={
            statusLabel || "Write a message... (Enter to send, Shift+Enter new line)"
          }
          disabled={sending}
          className="flex-1 resize-none rounded-2xl border border-[#e8e0d4] bg-[#fbf8f3] px-3.5 py-2.5 text-xs sm:text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none max-h-28"
        />

        <button
          type="button"
          disabled={sending || (!text.trim() && pendingFiles.length === 0)}
          onClick={handleSend}
          aria-label="Send message"
          className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-xs shadow-[#ee4412]/20 inline-flex items-center justify-center rounded-full h-10 w-10 text-white disabled:opacity-45 cursor-pointer shrink-0"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
}
