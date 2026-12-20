"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  Lock,
  Mail,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Terminal,
  Copy,
  Check,
} from "lucide-react";
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  isAllowedAdminEmail,
} from "@/lib/firebase";

const ENV_SNIPPET = `NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_ADMIN_EMAILS=you@antechdigital.com`;

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleEmailSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!isAllowedAdminEmail(cred.user.email)) {
        await signOut(auth);
        setError("This account is not authorized to access Antech Admin.");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Invalid email or password.";
      setError(
        msg.includes("auth/")
          ? "Invalid credentials or Firebase Email/Password auth is disabled."
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAllowedAdminEmail(cred.user.email)) {
        await signOut(auth);
        setError("This Google account is not in NEXT_PUBLIC_ADMIN_EMAILS.");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Google sign-in failed.";
      if (!msg.includes("popup-closed-by-user")) {
        setError("Google sign-in failed. Make sure Google provider is enabled in Firebase Auth.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleCopyEnv() {
    navigator.clipboard.writeText(ENV_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-[#f3ede4] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Back link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6b635b] hover:text-[#14110f] mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to antechdigital.com
        </Link>

        <div className="rounded-[28px] bg-white border border-[#e8e0d4] p-7 sm:p-8 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)]">
          {/* Brand Header */}
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#14110f] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M12 3L20 12L12 21L4 12L12 3Z"
                  fill="currentColor"
                  opacity="0.95"
                />
                <circle cx="12" cy="12" r="3" fill="#ffffff" />
              </svg>
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#14110f] leading-none">
                Antech<span className="text-[#ee4412]">.</span> Admin
              </h1>
              <p className="text-xs text-[#6b635b] mt-0.5">
                Firebase Workspace Portal
              </p>
            </div>
          </div>

          {!isFirebaseConfigured ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-[#f3ede4] border border-[#e8e0d4] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#14110f]">
                  <Terminal className="w-4 h-4 text-[#ee4412]" aria-hidden="true" />
                  Connect Your Firebase Project
                </div>
                <p className="mt-1.5 text-xs text-[#6b635b] leading-relaxed">
                  Paste your Firebase Web App credentials into{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-[#14110f] border border-[#e8e0d4]">
                    .env.local
                  </code>{" "}
                  (and Vercel Environment Variables), then restart the dev server.
                </p>

                <div className="relative mt-3">
                  <pre className="rounded-xl bg-[#14110f] text-white/90 p-3 text-[11px] font-mono overflow-x-auto leading-relaxed">
                    {ENV_SNIPPET}
                  </pre>
                  <button
                    type="button"
                    onClick={handleCopyEnv}
                    className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-[10px] font-semibold text-white cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <ol className="text-xs text-[#6b635b] space-y-1.5 list-decimal list-inside">
                <li>Create a Firebase project &amp; Web App at console.firebase.google.com</li>
                <li>Enable Authentication (Email/Password and/or Google)</li>
                <li>Enable Cloud Firestore &amp; paste rules from <code className="text-[#14110f]">firestore.rules</code></li>
              </ol>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <form onSubmit={handleEmailSignIn} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-medium text-[#6b635b] mb-1"
                  >
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@antechdigital.com"
                      className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-10 pr-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-[#6b635b] mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-10 pr-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/20"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-5 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign In to Admin"
                  )}
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <span className="w-full border-t border-[#e8e0d4]" />
                <span className="bg-white px-3 text-[11px] font-medium text-[#9a9189] shrink-0">
                  or
                </span>
                <span className="w-full border-t border-[#e8e0d4]" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] py-2.5 px-5 text-sm font-semibold text-[#14110f] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
