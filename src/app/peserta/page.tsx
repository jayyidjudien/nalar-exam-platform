"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, FileText, LogOut, User, CheckCircle2, AlertCircle } from "lucide-react";

interface ExamItem {
  exam_id: string;
  title: string;
  description: string;
  instructions: string;
  start_at: string;
  end_at: string;
  duration_minutes: number;
  status: string;
  availability: "upcoming" | "open" | "closed";
  publish_results: boolean;
  question_count: number;
  attempt: {
    attempt_id: string;
    status: "in_progress" | "submitted" | "expired" | "pending_review" | "graded";
    started_at: string;
    deadline_at: string;
    submitted_at: string | null;
  } | null;
  result: {
    final_score: number;
    max_score: number;
    status: string;
  } | null;
}

export default function PesertaDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; username: string; email?: string } | null>(null);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"tersedia" | "riwayat" | "profil">("tersedia");
  const [selectedExam, setSelectedExam] = useState<ExamItem | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/peserta/dashboard")])
      .then(async ([meRes, dashRes]) => {
        if (!meRes.ok) {
          router.replace("/");
          return;
        }
        const meData = await meRes.json();
        if (meData.user?.role !== "peserta") {
          router.replace("/admin");
          return;
        }
        setUser(meData.user);
        if (dashRes.ok) {
          const dashData = await dashRes.json();
          setExams(dashData.exams || []);
        }
        setLoading(false);
      })
      .catch(() => router.replace("/"));
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  const availableExams = exams.filter(
    (e) => !e.attempt || e.attempt.status === "in_progress"
  );
  const historyExams = exams.filter(
    (e) => e.attempt && e.attempt.status !== "in_progress"
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-[#52645A]">
        Memuat dashboard peserta...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-[#DCE5DD] bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#103D2E] text-white font-semibold text-sm">
              N
            </span>
            <div>
              <div className="font-semibold text-sm text-[#183D30]">NALAR</div>
              <div className="text-[11px] text-[#52645A]">Portal Peserta</div>
            </div>
          </div>

          <nav className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab("tersedia")}
              className={`px-3.5 py-2 rounded text-sm font-medium cursor-pointer ${
                tab === "tersedia"
                  ? "bg-[#EAF0EA] text-[#103D2E]"
                  : "text-[#52645A] hover:text-[#183D30]"
              }`}
            >
              Ujian Tersedia
            </button>
            <button
              type="button"
              onClick={() => setTab("riwayat")}
              className={`px-3.5 py-2 rounded text-sm font-medium cursor-pointer ${
                tab === "riwayat"
                  ? "bg-[#EAF0EA] text-[#103D2E]"
                  : "text-[#52645A] hover:text-[#183D30]"
              }`}
            >
              Riwayat Ujian
            </button>
            <button
              type="button"
              onClick={() => setTab("profil")}
              className={`px-3.5 py-2 rounded text-sm font-medium cursor-pointer ${
                tab === "profil"
                  ? "bg-[#EAF0EA] text-[#103D2E]"
                  : "text-[#52645A] hover:text-[#183D30]"
              }`}
            >
              Profil
            </button>
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="h-9 px-3 rounded border border-[#DCE5DD] hover:border-[#B42318] hover:text-[#B42318] text-xs font-medium text-[#52645A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 pb-24 sm:pb-12 space-y-8">
        {/* Greeting */}
        <section className="border-b border-[#DCE5DD] pb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#103D2E]">
            Selamat Datang
          </p>
          <h1 className="text-[24px] sm:text-[32px] font-semibold text-[#183D30] tracking-tight mt-1">
            {user?.name}
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Pastikan koneksi internet stabil sebelum memulai ujian. Timer
            mengikuti waktu server dan berjalan terus setelah ujian dimulai.
          </p>
        </section>

        {/* Detail & Instructions Modal/Panel */}
        {selectedExam && (
          <section className="border-2 border-[#103D2E] rounded-md p-6 bg-white space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#DCE5DD] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#103D2E]">
                  Instruksi & Aturan Ujian
                </p>
                <h2 className="text-xl font-semibold text-[#183D30] mt-1">
                  {selectedExam.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExam(null)}
                className="text-xs px-3 py-1.5 rounded border border-[#DCE5DD] text-[#52645A] cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm border-b border-[#DCE5DD] pb-4">
              <div>
                <div className="text-xs text-[#52645A]">Durasi</div>
                <div className="font-semibold text-[#183D30] tabular-nums">
                  {selectedExam.duration_minutes} menit
                </div>
              </div>
              <div>
                <div className="text-xs text-[#52645A]">Jumlah Soal</div>
                <div className="font-semibold text-[#183D30] tabular-nums">
                  {selectedExam.question_count} butir
                </div>
              </div>
              <div>
                <div className="text-xs text-[#52645A]">Batas Jadwal</div>
                <div className="font-semibold text-[#183D30] text-xs tabular-nums">
                  {new Date(selectedExam.end_at).toLocaleString("id-ID")}
                </div>
              </div>
            </div>

            <div className="bg-[#EAF0EA]/50 border border-[#DCE5DD] rounded p-4 text-sm text-[#183D30] whitespace-pre-line leading-relaxed">
              {selectedExam.instructions ||
                "1. Satu percobaan per peserta.\n2. Pemutaran audio maksimal 2 kali per soal.\n3. Timer tidak dapat direset dengan refresh."}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedExam(null)}
                className="h-10 px-4 rounded border border-[#DCE5DD] text-sm text-[#52645A] cursor-pointer"
              >
                Kembali
              </button>
              <Link
                href={`/peserta/ujian/${selectedExam.exam_id}`}
                className="h-10 px-6 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center"
              >
                {selectedExam.attempt?.status === "in_progress"
                  ? "Lanjutkan Ujian"
                  : "Mulai Ujian Sekarang"}
              </Link>
            </div>
          </section>
        )}

        {/* Tab: Ujian Tersedia */}
        {tab === "tersedia" && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#183D30]">
              Ujian Tersedia
            </h2>
            {availableExams.length === 0 ? (
              <div className="border border-[#DCE5DD] rounded-md p-8 text-center text-sm text-[#52645A]">
                Tidak ada ujian aktif yang tersedia untuk saat ini.
              </div>
            ) : (
              <div className="divide-y divide-[#DCE5DD] border border-[#DCE5DD] rounded-md bg-white">
                {availableExams.map((ex) => {
                  const inProgress = ex.attempt?.status === "in_progress";
                  const canOpen = ex.availability === "open" || inProgress;
                  return (
                    <div
                      key={ex.exam_id}
                      className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {inProgress ? (
                            <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-[#B7791F]/15 text-[#B7791F]">
                              Sedang Berlangsung
                            </span>
                          ) : ex.availability === "open" ? (
                            <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-[#EAF0EA] text-[#24734D]">
                              Tersedia
                            </span>
                          ) : ex.availability === "upcoming" ? (
                            <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-[#68756C]/15 text-[#68756C]">
                              Terjadwal
                            </span>
                          ) : (
                            <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-[#68756C]/15 text-[#68756C]">
                              Ditutup
                            </span>
                          )}
                          <span className="text-xs text-[#52645A] tabular-nums">
                            {ex.duration_minutes} menit &middot;{" "}
                            {ex.question_count} soal
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[#183D30]">
                          {ex.title}
                        </h3>
                        <p className="text-sm text-[#52645A]">
                          {ex.description}
                        </p>
                        <div className="text-xs text-[#68756C] tabular-nums">
                          Jadwal:{" "}
                          {new Date(ex.start_at).toLocaleString("id-ID")} —{" "}
                          {new Date(ex.end_at).toLocaleString("id-ID")}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {canOpen ? (
                          <button
                            type="button"
                            onClick={() => setSelectedExam(ex)}
                            className="w-full sm:w-auto h-10 px-5 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
                          >
                            {inProgress ? "Lanjutkan Ujian" : "Lihat Detail"}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#68756C] border border-[#DCE5DD] px-3 py-2 rounded">
                            <AlertCircle size={14} />
                            {ex.availability === "upcoming"
                              ? "Belum Dibuka"
                              : "Sudah Berakhir"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Tab: Riwayat Ujian */}
        {tab === "riwayat" && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#183D30]">
              Riwayat Ujian
            </h2>
            {historyExams.length === 0 ? (
              <div className="border border-[#DCE5DD] rounded-md p-8 text-center text-sm text-[#52645A]">
                Anda belum memiliki riwayat ujian yang selesai.
              </div>
            ) : (
              <div className="divide-y divide-[#DCE5DD] border border-[#DCE5DD] rounded-md bg-white">
                {historyExams.map((ex) => (
                  <div
                    key={ex.exam_id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#24734D] font-medium">
                        <CheckCircle2 size={14} />
                        {ex.attempt?.status === "pending_review"
                          ? "Menunggu Koreksi Esai"
                          : "Selesai / Dikumpulkan"}
                      </div>
                      <h3 className="text-base font-semibold text-[#183D30]">
                        {ex.title}
                      </h3>
                      <div className="text-xs text-[#52645A] tabular-nums">
                        Dikumpulkan:{" "}
                        {ex.attempt?.submitted_at
                          ? new Date(ex.attempt.submitted_at).toLocaleString(
                              "id-ID"
                            )
                          : "-"}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {ex.result && (
                        <div className="text-right">
                          <div className="text-xs text-[#52645A]">Nilai</div>
                          <div className="text-lg font-semibold text-[#183D30] tabular-nums">
                            {ex.result.final_score} / {ex.result.max_score}
                          </div>
                        </div>
                      )}
                      <Link
                        href={`/peserta/hasil/${ex.attempt?.attempt_id}`}
                        className="h-9 px-4 rounded border border-[#103D2E] text-[#103D2E] hover:bg-[#EAF0EA] text-sm font-medium inline-flex items-center"
                      >
                        Lihat Status & Hasil
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab: Profil */}
        {tab === "profil" && (
          <section className="border border-[#DCE5DD] rounded-md p-6 bg-white max-w-lg space-y-4">
            <h2 className="text-lg font-semibold text-[#183D30]">
              Profil Akun Peserta
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs text-[#52645A]">Nama Lengkap</div>
                <div className="font-medium text-[#183D30]">{user?.name}</div>
              </div>
              <div>
                <div className="text-xs text-[#52645A]">Username</div>
                <div className="font-mono text-[#183D30]">{user?.username}</div>
              </div>
              <div>
                <div className="text-xs text-[#52645A]">Email</div>
                <div className="text-[#183D30]">{user?.email || "-"}</div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 border-t border-[#DCE5DD] bg-white grid grid-cols-3 h-16">
        <button
          type="button"
          onClick={() => setTab("tersedia")}
          className={`flex flex-col items-center justify-center gap-1 text-xs ${
            tab === "tersedia" ? "text-[#103D2E] font-semibold" : "text-[#52645A]"
          }`}
        >
          <FileText size={18} />
          Ujian
        </button>
        <button
          type="button"
          onClick={() => setTab("riwayat")}
          className={`flex flex-col items-center justify-center gap-1 text-xs ${
            tab === "riwayat" ? "text-[#103D2E] font-semibold" : "text-[#52645A]"
          }`}
        >
          <Clock size={18} />
          Riwayat
        </button>
        <button
          type="button"
          onClick={() => setTab("profil")}
          className={`flex flex-col items-center justify-center gap-1 text-xs ${
            tab === "profil" ? "text-[#103D2E] font-semibold" : "text-[#52645A]"
          }`}
        >
          <User size={18} />
          Profil
        </button>
      </nav>
    </div>
  );
}
