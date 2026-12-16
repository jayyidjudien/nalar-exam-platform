"use client";

import React, { useEffect, useState } from "react";
import { Plus, Eye } from "lucide-react";

interface ExamRow {
  exam_id: string;
  title: string;
  description: string;
  instructions: string;
  start_at: string;
  end_at: string;
  duration_minutes: number;
  status: "draft" | "scheduled" | "published" | "finished" | "archived";
  publish_results: boolean;
  show_discussion: boolean;
  shuffle_questions: boolean;
  passing_score: number;
  question_count: number;
  attempt_count: number;
  active_attempt_count: number;
}

interface MonitorParticipant {
  user_id: string;
  name: string;
  username: string;
  attempt_status: string;
  answered_count: number;
  total_questions: number;
  final_score: number | null;
  max_score: number | null;
}

export function AdminUjianTab() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState(
    "1. Kerjakan dengan jujur.\n2. Timer berjalan sesuai waktu server."
  );
  const [startAt, setStartAt] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [endAt, setEndAt] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [duration, setDuration] = useState(60);
  const [publishResults, setPublishResults] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);

  // Monitor modal
  const [monitoringExam, setMonitoringExam] = useState<ExamRow | null>(null);
  const [monitorList, setMonitorList] = useState<MonitorParticipant[]>([]);

  async function fetchExams() {
    setLoading(true);
    const res = await fetch("/api/admin/exams");
    const data = await res.json();
    setExams(data.exams || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchExams();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const res = await fetch("/api/admin/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        instructions,
        start_at: startAt,
        end_at: endAt,
        duration_minutes: duration,
        publish_results: publishResults,
        shuffle_questions: shuffleQuestions,
        status: "draft",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal membuat ujian.");
      return;
    }
    setMessage(
      "Ujian berhasil dibuat sebagai Draft. Tambahkan soal di Bank Soal lalu publikasikan."
    );
    setShowCreate(false);
    setTitle("");
    setDescription("");
    fetchExams();
  }

  async function changeStatus(examId: string, status: ExamRow["status"]) {
    setError("");
    setMessage("");
    const res = await fetch("/api/admin/exams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exam_id: examId, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal mengubah status ujian.");
      return;
    }
    setMessage(`Status ujian diperbarui menjadi '${status}'.`);
    fetchExams();
  }

  async function openMonitor(exam: ExamRow) {
    setMonitoringExam(exam);
    const res = await fetch(`/api/admin/exams/${exam.exam_id}/monitor`);
    const data = await res.json();
    setMonitorList(data.participants || []);
  }

  const statusBadge: Record<ExamRow["status"], string> = {
    draft: "bg-[#68756C]/15 text-[#68756C]",
    scheduled: "bg-[#B7791F]/15 text-[#B7791F]",
    published: "bg-[#EAF0EA] text-[#24734D]",
    finished: "bg-[#183D30]/10 text-[#183D30]",
    archived: "bg-[#68756C]/10 text-[#68756C]",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Manajemen Ujian
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Atur jadwal, durasi, publikasi, dan pantau progres peserta secara
            langsung.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="h-9 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus size={15} />
          Buat Ujian
        </button>
      </div>

      {message && (
        <div className="border border-[#24734D]/30 bg-[#EAF0EA] text-[#24734D] text-sm px-4 py-3 rounded">
          {message}
        </div>
      )}
      {error && (
        <div className="border border-[#B42318]/30 bg-[#B42318]/5 text-[#B42318] text-sm px-4 py-3 rounded">
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="border border-[#DCE5DD] rounded-md p-5 bg-[#EAF0EA]/30 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#183D30]">
            Buat Ujian Baru
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Judul Ujian
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Ujian Tengah Semester Bahasa Inggris"
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Waktu Mulai
              </label>
              <input
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Waktu Selesai
              </label>
              <input
                type="datetime-local"
                required
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Durasi Pengerjaan (Menit)
              </label>
              <input
                type="number"
                min={1}
                required
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm tabular-nums"
              />
            </div>
            <div className="flex items-center gap-6 pt-4">
              <label className="inline-flex items-center gap-2 text-xs text-[#183D30]">
                <input
                  type="checkbox"
                  checked={publishResults}
                  onChange={(e) => setPublishResults(e.target.checked)}
                  className="accent-[#103D2E]"
                />
                Tampilkan hasil ke peserta
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#183D30]">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="accent-[#103D2E]"
                />
                Acak urutan soal
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Deskripsi Singkat
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Instruksi Ujian
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full p-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-9 px-4 rounded border border-[#DCE5DD] bg-white text-sm cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded bg-[#103D2E] text-white text-sm font-medium cursor-pointer"
            >
              Simpan sebagai Draft
            </button>
          </div>
        </form>
      )}

      {/* Monitor Panel */}
      {monitoringExam && (
        <div className="border border-[#103D2E] rounded-md p-5 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE5DD] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#183D30]">
                Pemantauan Peserta — {monitoringExam.title}
              </h2>
              <p className="text-xs text-[#52645A]">
                Status percobaan dan progres jawaban real-time dari server.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMonitoringExam(null)}
              className="h-8 px-3 rounded border border-[#DCE5DD] text-xs cursor-pointer"
            >
              Tutup
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#EAF0EA]/60 border-b border-[#DCE5DD]">
                <tr>
                  <th className="px-3 py-2">Peserta</th>
                  <th className="px-3 py-2">Status Percobaan</th>
                  <th className="px-3 py-2">Progres</th>
                  <th className="px-3 py-2">Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5DD]">
                {monitorList.map((p) => (
                  <tr key={p.user_id}>
                    <td className="px-3 py-2 font-medium text-[#183D30]">
                      {p.name} ({p.username})
                    </td>
                    <td className="px-3 py-2">{p.attempt_status}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {p.answered_count} / {p.total_questions}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {p.final_score !== null
                        ? `${p.final_score}/${p.max_score}`
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Exams Table */}
      <div className="border border-[#DCE5DD] rounded-md overflow-x-auto bg-white">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#EAF0EA]/60 border-b border-[#DCE5DD] text-xs uppercase tracking-wider text-[#52645A]">
            <tr>
              <th className="px-4 py-3">Nama Ujian</th>
              <th className="px-4 py-3">Jadwal</th>
              <th className="px-4 py-3">Durasi & Soal</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#52645A]">
                  Memuat daftar ujian...
                </td>
              </tr>
            ) : (
              exams.map((ex) => (
                <tr key={ex.exam_id}>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-[#183D30]">{ex.title}</div>
                    <div className="text-xs text-[#52645A] font-mono">
                      {ex.exam_id}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#52645A] tabular-nums">
                    <div>
                      Mulai: {new Date(ex.start_at).toLocaleString("id-ID")}
                    </div>
                    <div>
                      Selesai: {new Date(ex.end_at).toLocaleString("id-ID")}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-[#183D30]">
                    <div>{ex.duration_minutes} menit</div>
                    <div className="text-[#52645A]">
                      {ex.question_count} soal &middot; {ex.attempt_count}{" "}
                      percobaan
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded capitalize ${statusBadge[ex.status]}`}
                    >
                      {ex.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openMonitor(ex)}
                      className="text-xs text-[#103D2E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye size={13} />
                      Pantau
                    </button>
                    {ex.status !== "published" && (
                      <button
                        type="button"
                        onClick={() => changeStatus(ex.exam_id, "published")}
                        className="text-xs px-2.5 py-1 rounded bg-[#103D2E] text-white cursor-pointer"
                      >
                        Publikasikan
                      </button>
                    )}
                    {ex.status === "published" && (
                      <button
                        type="button"
                        onClick={() => changeStatus(ex.exam_id, "finished")}
                        className="text-xs px-2.5 py-1 rounded border border-[#DCE5DD] text-[#52645A] cursor-pointer"
                      >
                        Tutup Ujian
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
