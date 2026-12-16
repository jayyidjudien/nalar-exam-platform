"use client";

import React from "react";
import { RefreshCw } from "lucide-react";

export interface OverviewData {
  stats: {
    totalPeserta: number;
    activePeserta: number;
    activeExams: number;
    finishedExams: number;
    ongoingAttempts: number;
    submittedAttempts: number;
    pendingCorrections: number;
    totalQuestions: number;
  };
  activeAttemptDetails: Array<{
    attempt_id: string;
    user_name: string;
    username: string;
    exam_title: string;
    started_at: string;
    deadline_at: string;
    answered: number;
    total_questions: number;
  }>;
  recentLogs: Array<{
    log_id: string;
    actor_name: string;
    actor_role: string;
    action: string;
    detail: string;
    server_timestamp: string;
  }>;
  recentResults: Array<{
    result_id: string;
    user_name: string;
    exam_title: string;
    final_score: number;
    max_score: number;
    status: string;
    calculated_at: string;
  }>;
}

export function AdminOverviewTab({
  data,
  onNavigate,
  onRefresh,
}: {
  data: OverviewData | null;
  onNavigate: (tab: string) => void;
  onRefresh: () => void;
}) {
  if (!data) {
    return (
      <div className="py-12 text-sm text-[#52645A]">
        Memuat ringkasan sistem...
      </div>
    );
  }

  const { stats } = data;

  return (
    <div className="space-y-8">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Overview
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Ringkasan operasional peserta, ujian berjalan, dan antrean koreksi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="h-9 px-3.5 rounded border border-[#DCE5DD] bg-white hover:bg-[#EAF0EA] text-sm text-[#183D30] inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw size={14} />
            Segarkan
          </button>
          <button
            type="button"
            onClick={() => onNavigate("peserta")}
            className="h-9 px-4 rounded border border-[#103D2E] text-[#103D2E] hover:bg-[#EAF0EA] text-sm font-medium cursor-pointer"
          >
            Tambah Peserta
          </button>
          <button
            type="button"
            onClick={() => onNavigate("ujian")}
            className="h-9 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
          >
            Buat Ujian
          </button>
        </div>
      </div>

      {/* Key Metrics - Editorial Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE5DD] rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[#DCE5DD] bg-white">
        <div className="p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[#52645A]">
            Peserta Terdaftar
          </div>
          <div className="mt-2 text-3xl font-semibold text-[#183D30] tabular-nums">
            {stats.totalPeserta}
          </div>
          <div className="mt-1 text-xs text-[#24734D]">
            {stats.activePeserta} akun aktif
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[#52645A]">
            Ujian Aktif / Terjadwal
          </div>
          <div className="mt-2 text-3xl font-semibold text-[#183D30] tabular-nums">
            {stats.activeExams}
          </div>
          <div className="mt-1 text-xs text-[#52645A]">
            {stats.finishedExams} ujian selesai
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[#52645A]">
            Sedang Mengerjakan
          </div>
          <div className="mt-2 text-3xl font-semibold text-[#103D2E] tabular-nums">
            {stats.ongoingAttempts}
          </div>
          <div className="mt-1 text-xs text-[#52645A]">
            {stats.submittedAttempts} telah dikumpulkan
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[#52645A]">
            Menunggu Koreksi
          </div>
          <div className="mt-2 text-3xl font-semibold text-[#B7791F] tabular-nums">
            {stats.pendingCorrections}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("koreksi")}
            className="mt-1 text-xs text-[#103D2E] underline underline-offset-2 cursor-pointer"
          >
            Buka antrean koreksi
          </button>
        </div>
      </div>

      {/* Two-Column Activity & Ongoing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ongoing Attempts */}
        <section className="border border-[#DCE5DD] rounded-md bg-white">
          <div className="px-5 py-3.5 border-b border-[#DCE5DD] bg-[#EAF0EA]/50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#183D30]">
              Peserta Sedang Mengerjakan
            </h2>
            <span className="text-xs text-[#52645A] tabular-nums">
              {data.activeAttemptDetails.length} aktif
            </span>
          </div>
          {data.activeAttemptDetails.length === 0 ? (
            <div className="p-6 text-sm text-[#52645A]">
              Belum ada peserta yang sedang mengerjakan ujian saat ini.
            </div>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.activeAttemptDetails.map((att) => (
                <div
                  key={att.attempt_id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-medium text-[#183D30]">
                      {att.user_name}{" "}
                      <span className="text-xs text-[#52645A]">
                        ({att.username})
                      </span>
                    </div>
                    <div className="text-xs text-[#52645A] mt-0.5">
                      {att.exam_title}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-[#103D2E] tabular-nums">
                      {att.answered}/{att.total_questions} soal
                    </div>
                    <div className="text-xs text-[#52645A] tabular-nums">
                      Batas:{" "}
                      {new Date(att.deadline_at).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Results */}
        <section className="border border-[#DCE5DD] rounded-md bg-white">
          <div className="px-5 py-3.5 border-b border-[#DCE5DD] bg-[#EAF0EA]/50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#183D30]">
              Hasil Ujian Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("hasil")}
              className="text-xs text-[#103D2E] font-medium hover:underline cursor-pointer"
            >
              Lihat semua
            </button>
          </div>
          {data.recentResults.length === 0 ? (
            <div className="p-6 text-sm text-[#52645A]">
              Belum ada hasil ujian yang tercatat.
            </div>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.recentResults.map((res) => (
                <div
                  key={res.result_id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-medium text-[#183D30]">
                      {res.user_name}
                    </div>
                    <div className="text-xs text-[#52645A] mt-0.5">
                      {res.exam_title}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-[#183D30] tabular-nums">
                      {res.final_score} / {res.max_score}
                    </div>
                    <span
                      className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded mt-0.5 ${
                        res.status === "graded"
                          ? "bg-[#EAF0EA] text-[#24734D]"
                          : "bg-[#B7791F]/10 text-[#B7791F]"
                      }`}
                    >
                      {res.status === "graded" ? "Selesai" : "Perlu Koreksi"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Logs */}
      <section className="border border-[#DCE5DD] rounded-md bg-white">
        <div className="px-5 py-3.5 border-b border-[#DCE5DD] bg-[#EAF0EA]/50 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#183D30]">
            Log Aktivitas Terbaru
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("pengaturan")}
            className="text-xs text-[#103D2E] font-medium hover:underline cursor-pointer"
          >
            Buka log lengkap
          </button>
        </div>
        <div className="divide-y divide-[#DCE5DD]">
          {data.recentLogs.slice(0, 6).map((log) => (
            <div
              key={log.log_id}
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#EAF0EA] text-[#103D2E]">
                  {log.action}
                </span>
                <span className="text-[#183D30] font-medium">
                  {log.actor_name}
                </span>
                <span className="text-[#52645A]">{log.detail}</span>
              </div>
              <span className="text-[#68756C] tabular-nums">
                {new Date(log.server_timestamp).toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
