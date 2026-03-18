"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@/lib/supabase-browser";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = createBrowserClient();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/login");
      } else {
        setUserEmail(data.session.user.email ?? null);
      }
      setChecking(false);
    });
  }, [router, supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    document.cookie = "sb-auth-token=; path=/; max-age=0";
    router.push("/login");
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Lädt…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Nav */}
      <header className="bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-gray-900">Onboarding</span>
        </Link>

        <div className="flex items-center gap-4">
          {userEmail && (
            <span className="text-sm text-gray-500 hidden sm:block">{userEmail}</span>
          )}
          <Link href="/onboarding" target="_blank" className="btn-secondary text-sm py-1.5">
            + Neuer Kunde
          </Link>
          <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-gray-600">
            Abmelden
          </button>
        </div>
      </header>

      <div className="flex-1">{children}</div>
    </div>
  );
}
