"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Clock, ArrowLeft } from "lucide-react";

interface ResultData {
  attempt: {
    attempt_id: string;
    status: string;
    started_at: string;
    submitted_at: string | null;
  };
  exam: {
    exam_id: string;
    title: string;
    publish_results: boolean;
    show_discussion: boolean;
    passing_score?: number;
  };
  result: {
    correct_count: number;
    wrong_count: number;
    empty_count: number;
    auto_score: number;
    manual_score: number;
    max_score: number;
    final_score: number;
    status: string;
  } | null;
  breakdown: Array<{
    question_id: string;
    type: string;
    question_text: string;
    weight: number;
    selected_value: string;
    correct_option_id: string | null;
    explanation: string | null;
    manual_score: number | null;
    manual_note: string | null;
    options: Array<{ option_id: string; option_text: string }>;
  }>;
}

export default function PesertaResultPage() {
  const params = useParams<{ attemptId: string }>();
  const [data, setData] = useState<ResultData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/peserta/results/${params.attemptId}`)
      .then(async (res) => {
        if (!res.ok) {
          const d = await res.json();
          setError(d.error || "Gagal memuat hasil ujian.");
        } else {
          setData(await res.json());
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Gagal terhubung ke server.");
        setLoading(false);
      });
  }, [params.attemptId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-[#52645A]">
        Memuat status dan hasil ujian...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-md w-full border border-[#DCE5DD] rounded-md p-6 space-y-4">
          <div className="text-base font-semibold text-[#B42318]">
            {error || "Data tidak ditemukan"}
          </div>
          <Link
            href="/peserta"
            className="inline-flex h-10 px-4 rounded bg-[#103D2E] text-white text-sm font-medium items-center"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-[#DCE5DD]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/peserta"
            className="text-sm font-medium text-[#103D2E] inline-flex items-center gap-1.5 hover:underline"
          >
            <ArrowLeft size={15} />
            Kembali ke Dashboard
          </Link>
          <span className="text-xs text-[#52645A] font-mono">
            {data.attempt.attempt_id}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="border border-[#DCE5DD] rounded-md p-6 sm:p-8 bg-white space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE5DD] pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#24734D] mb-2">
                <CheckCircle2 size={15} />
                Ujian Berhasil Dikirim & Dikunci
              </div>
              <h1 className="text-2xl font-semibold text-[#183D30]">
                {data.exam.title}
              </h1>
              <p className="text-xs text-[#52645A] mt-1 tabular-nums">
                Waktu kumpul:{" "}
                {data.attempt.submitted_at
                  ? new Date(data.attempt.submitted_at).toLocaleString("id-ID")
                  : "-"}
              </p>
            </div>
            <span className="text-xs font-medium px-3 py-1 rounded bg-[#EAF0EA] text-[#103D2E]">
              {data.attempt.status === "pending_review"
                ? "Menunggu Koreksi Esai"
                : "Selesai"}
            </span>
          </div>

          {!data.exam.publish_results || !data.result ? (
            <div className="border border-[#DCE5DD] bg-[#EAF0EA]/40 rounded p-5 text-sm text-[#52645A] flex items-center gap-3">
              <Clock size={18} className="text-[#103D2E] shrink-0" />
              <span>
                Jawaban Anda telah tercatat dan dikunci oleh server. Hasil nilai
                akan diumumkan sesuai kebijakan penyelenggara ujian.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="border border-[#DCE5DD] rounded p-4">
                <div className="text-xs text-[#52645A]">Nilai Akhir</div>
                <div className="text-2xl font-semibold text-[#103D2E] tabular-nums mt-1">
                  {data.result.final_score} / {data.result.max_score}
                </div>
              </div>
              <div className="border border-[#DCE5DD] rounded p-4">
                <div className="text-xs text-[#52645A]">Benar / Salah / Kosong</div>
                <div className="text-lg font-semibold text-[#183D30] tabular-nums mt-1">
                  {data.result.correct_count} / {data.result.wrong_count} /{" "}
                  {data.result.empty_count}
                </div>
              </div>
              <div className="border border-[#DCE5DD] rounded p-4">
                <div className="text-xs text-[#52645A]">Nilai Otomatis</div>
                <div className="text-lg font-semibold text-[#183D30] tabular-nums mt-1">
                  {data.result.auto_score}
                </div>
              </div>
              <div className="border border-[#DCE5DD] rounded p-4">
                <div className="text-xs text-[#52645A]">Nilai Manual</div>
                <div className="text-lg font-semibold text-[#183D30] tabular-nums mt-1">
                  {data.result.manual_score}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Discussion if enabled by admin */}
        {data.exam.show_discussion && data.breakdown.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#183D30]">
              Pembahasan Soal
            </h2>
            <div className="space-y-4">
              {data.breakdown.map((q, idx) => (
                <div
                  key={q.question_id}
                  className="border border-[#DCE5DD] rounded-md p-5 bg-white space-y-3"
                >
                  <div className="text-xs font-semibold text-[#103D2E]">
                    Soal {idx + 1} (Bobot {q.weight})
                  </div>
                  <p className="text-sm text-[#183D30]">{q.question_text}</p>
                  {q.explanation && (
                    <div className="text-xs bg-[#EAF0EA]/60 border border-[#DCE5DD] rounded p-3 text-[#183D30]">
                      <strong>Pembahasan:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
