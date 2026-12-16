"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          expectedRole: "admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk ke Panel Admin.");
        setLoading(false);
        return;
      }
      router.push("/admin");
    } catch {
      setError("Koneksi ke server gagal.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between">
      <header className="border-b border-[#DCE5DD]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#103D2E] text-white font-semibold text-sm">
              N
            </span>
            <span className="font-semibold text-[#183D30] tracking-tight">
              NALAR
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-[#EAF0EA] text-[#103D2E] font-medium">
              Administrasi
            </span>
          </div>
          <Link
            href="/"
            className="text-sm text-[#52645A] hover:text-[#103D2E] inline-flex items-center gap-1.5"
          >
            <ArrowLeft size={15} />
            Login Peserta
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#103D2E] mb-2">
              Akses Terbatas
            </p>
            <h1 className="text-[28px] sm:text-[32px] font-semibold text-[#183D30] tracking-tight">
              Masuk ke Panel Admin
            </h1>
          </div>

          <form
            onSubmit={handleSubmit}
            className="border border-[#DCE5DD] rounded-md p-6 sm:p-8 bg-white space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="border border-[#B42318]/30 bg-[#B42318]/5 text-[#B42318] text-sm px-4 py-3 rounded"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="admin-identifier"
                className="block text-sm font-medium text-[#183D30] mb-1.5"
              >
                Email atau Username Admin
              </label>
              <input
                id="admin-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin atau admin@nalar.ac.id"
                className="w-full h-11 px-3.5 rounded border border-[#DCE5DD] text-sm text-[#183D30] focus:border-[#103D2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#183D30] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password admin"
                  className="w-full h-11 pl-3.5 pr-11 rounded border border-[#DCE5DD] text-sm text-[#183D30] focus:border-[#103D2E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Tampilkan atau sembunyikan password"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#52645A] hover:text-[#103D2E]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded bg-[#103D2E] hover:bg-[#183D30] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {loading ? "Memverifikasi..." : "Masuk ke Panel Admin"}
            </button>
          </form>
        </div>
      </main>

      <footer className="border-t border-[#DCE5DD] py-4 px-6 text-center text-xs text-[#68756C]">
        NALAR Examination Platform &middot; Panel Administrasi
      </footer>
    </div>
  );
}
