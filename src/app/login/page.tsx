"use client";

import { useEffect, useRef, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  Lock,
  Mail,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
  Terminal,
  Copy,
  Check,
} from "lucide-react";
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  isAllowedAdminEmail,
} from "@/lib/firebase";
import { COMPANY } from "@/data/antech";
import { Logo } from "@/components/Logo";

const ENV_SNIPPET = `NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_ADMIN_EMAILS=you@antechdigital.com`;

export default function UnifiedLoginPage() {
  const router = useRouter();
  const handlingSubmitRef = useRef(false);

  const [checking, setChecking] = useState(() =>
    Boolean(isFirebaseConfigured && auth)
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function routeAuthenticatedUser(
    currentUser: User,
    verifyGoogleClient = false
  ): Promise<boolean> {
    if (isAllowedAdminEmail(currentUser.email)) {
      router.replace("/admin");
      return true;
    }

    if (verifyGoogleClient && db) {
      try {
        const snap = await getDoc(doc(db, "clients", currentUser.uid));
        if (!snap.exists()) {
          if (auth) await signOut(auth);
          setError(
            `No workspace account found for ${
              currentUser.email || "this account"
            }. Please sign in with the credentials shared by Antech Digital.`
          );
          return false;
        }
      } catch {
        // Proceed to /client which handles empty state cleanly
      }
    }

    router.replace("/client");
    return true;
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (handlingSubmitRef.current) return;
      if (currentUser) {
        await routeAuthenticatedUser(currentUser, false);
        return;
      }
      setChecking(false);
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function handleEmailSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!auth) return;
    setLoading(true);
    setError("");
    handlingSubmitRef.current = true;
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      await routeAuthenticatedUser(cred.user, false);
    } catch {
      handlingSubmitRef.current = false;
      setError("Invalid email or password. Please check your credentials.");
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!auth) return;
    setLoading(true);
    setError("");
    handlingSubmitRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const ok = await routeAuthenticatedUser(cred.user, true);
      if (!ok) {
        handlingSubmitRef.current = false;
        setLoading(false);
      }
    } catch (err) {
      handlingSubmitRef.current = false;
      const msg = err instanceof Error ? err.message : "";
      if (!msg.includes("popup-closed-by-user")) {
        setError(
          "Google sign-in could not be completed. Please try again or use email and password."
        );
      }
      setLoading(false);
    }
  }

  function handleCopyEnv() {
    navigator.clipboard.writeText(ENV_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#f3ede4] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#ee4412]" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#fbf8f3] flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-[#ee4412] via-[#ffb52e] to-[#d4ff3a]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid absolute inset-x-0 top-0 h-[620px]" />
        <div className="blob-a absolute -top-24 left-[10%] h-[380px] w-[460px] rounded-full bg-[#ee4412]/18 blur-[120px]" />
        <div className="blob-b absolute bottom-0 right-[8%] h-[340px] w-[420px] rounded-full bg-[#ffb52e]/20 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6b635b] hover:text-[#14110f] mb-5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to {COMPANY.domain}
        </Link>

        <div className="rounded-[28px] bg-white/90 backdrop-blur-2xl border border-[#e8e0d4] p-7 sm:p-8 shadow-[0_24px_60px_-22px_rgba(20,17,15,0.16)]">
          {/* Unified Brand Header */}
          <div className="flex flex-col gap-1.5">
            <Logo />
            <p className="text-xs text-[#6b635b] mt-1">
              Sign in with your email and password — you&apos;ll be taken directly to your workspace.
            </p>
          </div>

          {!isFirebaseConfigured ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-[#f3ede4] border border-[#e8e0d4] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#14110f]">
                  <Terminal
                    className="w-4 h-4 text-[#ee4412]"
                    aria-hidden="true"
                  />
                  Connect Your Firebase Project
                </div>
                <p className="mt-1.5 text-xs text-[#6b635b] leading-relaxed">
                  Paste your Firebase Web App credentials into{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-[#14110f] border border-[#e8e0d4]">
                    .env.local
                  </code>{" "}
                  and restart the dev server.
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
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <form onSubmit={handleEmailSignIn} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-[#6b635b] mb-1"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-10 pr-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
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
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-10 pr-10 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9a9189] hover:text-[#14110f] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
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
                  className="btn-shine bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-[0_14px_32px_-10px_rgba(238,68,18,0.55)] w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-5 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign In"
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

              <p className="text-center text-[11px] text-[#9a9189]">
                Need access? Contact{" "}
                <a
                  href={`mailto:${COMPANY.email}`}
                  className="text-[#ee4412] hover:underline"
                >
                  {COMPANY.email}
                </a>
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
