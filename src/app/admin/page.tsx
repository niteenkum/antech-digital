"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Loader2 } from "lucide-react";
import {
  auth,
  isFirebaseConfigured,
  isAllowedAdminEmail,
} from "@/lib/firebase";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() =>
    Boolean(isFirebaseConfigured && auth)
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      router.replace("/login");
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        setUser(null);
        router.replace("/login");
        return;
      }

      if (!isAllowedAdminEmail(currentUser.email)) {
        router.replace("/client");
        return;
      }

      setUser(currentUser);
      setChecking(false);
    });

    return () => unsubscribe();
  }, [router]);

  if (checking || !user) {
    return (
      <div className="min-h-screen bg-[#f3ede4] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#ee4412]" />
      </div>
    );
  }

  return <AdminDashboard user={user} />;
}
