"use client";

const EVENT_NAME = "antech-chat-seen-updated";

function storageKey(role: "admin" | "client", projectId: string): string {
  return `antech_chat_seen_${role}_${projectId}`;
}

export function getChatLastSeen(
  role: "admin" | "client",
  projectId: string
): number {
  if (typeof window === "undefined" || !projectId) return 0;
  const raw = window.localStorage.getItem(storageKey(role, projectId));
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function markChatSeen(
  role: "admin" | "client",
  projectId: string,
  timestampMs = Date.now()
): void {
  if (typeof window === "undefined" || !projectId) return;
  const current = getChatLastSeen(role, projectId);
  const next = Math.max(current, timestampMs);
  window.localStorage.setItem(storageKey(role, projectId), String(next));
  window.dispatchEvent(
    new CustomEvent(EVENT_NAME, { detail: { role, projectId, timestampMs: next } })
  );
}

export function subscribeChatSeenChanges(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener("storage", handler);
  };
}

let audioCtx: AudioContext | null = null;

/**
 * Plays a very soft subtle Web Audio chime when a new chat message arrives.
 * Silently no-ops if browser autoplay policy blocks audio before interaction.
 */
export function playMessageChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // Ignore audio errors
  }
}
