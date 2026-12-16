"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";

export default function LoginPage() {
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
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk. Periksa kembali kredensial Anda.");
        setLoading(false);
        return;
      }
      if (data.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/peserta");
      }
    } catch {
      setError("Koneksi ke server gagal. Silakan coba lagi.");
      setLoading(false);
    }
  }

  function fillDemo(user: string, pass: string) {
    setIdentifier(user);
    setPassword(pass);
    setError("");
  }

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between">
      {/* Top Editorial Bar */}
      <header className="border-b border-[#DCE5DD]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#103D2E] text-white font-semibold text-sm tracking-wide">
              N
            </span>
            <div>
              <span className="font-semibold text-[#183D30] tracking-tight text-base">
                NALAR
              </span>
              <span className="hidden sm:inline text-[#52645A] text-sm ml-2 border-l border-[#DCE5DD] pl-2">
                Examination Platform
              </span>
            </div>
          </div>
          <Link
            href="/admin/login"
            className="text-sm text-[#52645A] hover:text-[#103D2E] font-medium transition-colors"
          >
            Panel Admin
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#103D2E] mb-2">
              Portal Ujian Daring
            </p>
            <h1 className="text-[28px] sm:text-[32px] font-semibold text-[#183D30] tracking-tight leading-tight">
              Masuk ke Akun Ujian
            </h1>
            <p className="mt-2 text-sm text-[#52645A] leading-relaxed">
              Gunakan username atau email yang diberikan oleh penyelenggara
              untuk mengakses ujian atau panel administrasi.
            </p>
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
                htmlFor="identifier"
                className="block text-sm font-medium text-[#183D30] mb-1.5"
              >
                Username atau Email
              </label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Contoh: peserta1 atau nama@nalar.ac.id"
                className="w-full h-11 px-3.5 rounded border border-[#DCE5DD] text-sm text-[#183D30] placeholder:text-[#68756C] focus:border-[#103D2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#183D30] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full h-11 pl-3.5 pr-11 rounded border border-[#DCE5DD] text-sm text-[#183D30] placeholder:text-[#68756C] focus:border-[#103D2E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#52645A] hover:text-[#103D2E]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded bg-[#103D2E] hover:bg-[#183D30] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? "Memverifikasi..." : "Masuk"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          {/* Quick Demo Credentials Box */}
          {/* <div className="mt-6 border border-[#DCE5DD] bg-[#EAF0EA]/60 rounded-md p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#183D30] mb-2.5">
              <ShieldCheck size={15} className="text-[#103D2E]" />
              Akun Demo Uji Coba
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => fillDemo("peserta1", "peserta123")}
                className="text-left border border-[#DCE5DD] bg-white hover:border-[#103D2E] rounded p-2.5 transition-colors cursor-pointer"
              >
                <div className="font-semibold text-[#183D30]">Peserta</div>
                <div className="text-[#52645A] mt-0.5 tabular-nums">
                  peserta1 / peserta123
                </div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin", "admin123")}
                className="text-left border border-[#DCE5DD] bg-white hover:border-[#103D2E] rounded p-2.5 transition-colors cursor-pointer"
              >
                <div className="font-semibold text-[#183D30]">Admin</div>
                <div className="text-[#52645A] mt-0.5 tabular-nums">
                  admin / admin123
                </div>
              </button>
            </div>
          </div> */}
        </div>
      </main>

      <footer className="border-t border-[#DCE5DD] py-4 px-6 text-center text-xs text-[#68756C]">
        NALAR Examination Platform &middot; Aturan ujian diverifikasi oleh
        server
      </footer>
    </div>
  );
}
