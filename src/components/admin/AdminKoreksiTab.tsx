"use client";

import React, { useEffect, useState } from "react";

interface GradingItem {
  attempt_id: string;
  exam_id: string;
  exam_title: string;
  user_id: string;
  user_name: string;
  question_id: string;
  question_text: string;
  weight: number;
  answer_value: string;
  manual_score: number | null;
  manual_note: string | null;
  submitted_at: string | null;
}

export function AdminKoreksiTab() {
  const [items, setItems] = useState<GradingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "graded">("all");
  const [scores, setScores] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function fetchItems() {
    setLoading(true);
    const res = await fetch("/api/admin/grading");
    const data = await res.json();
    const list: GradingItem[] = data.items || [];
    setItems(list);
    const sMap: Record<string, string> = {};
    const nMap: Record<string, string> = {};
    list.forEach((it) => {
      const key = `${it.attempt_id}__${it.question_id}`;
      sMap[key] = it.manual_score !== null ? String(it.manual_score) : "";
      nMap[key] = it.manual_note || "";
    });
    setScores(sMap);
    setNotes(nMap);
    setLoading(false);
  }

  useEffect(() => {
    fetchItems();
  }, []);

  async function saveGrade(item: GradingItem) {
    setError("");
    setMessage("");
    const key = `${item.attempt_id}__${item.question_id}`;
    const val = Number(scores[key]);
    if (Number.isNaN(val) || val < 0 || val > item.weight) {
      setError(`Nilai harus antara 0 dan ${item.weight}.`);
      return;
    }

    const res = await fetch("/api/admin/grading", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attempt_id: item.attempt_id,
        question_id: item.question_id,
        manual_score: val,
        manual_note: notes[key] || "",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menyimpan koreksi.");
      return;
    }
    setMessage(
      `Nilai untuk ${item.user_name} berhasil disimpan dan nilai akhir dihitung ulang.`
    );
    fetchItems();
  }

  const filtered = items.filter((it) => {
    if (filterStatus === "pending") return it.manual_score === null;
    if (filterStatus === "graded") return it.manual_score !== null;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Koreksi Jawaban
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Penilaian manual untuk soal esai atau jawaban terbuka.
          </p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) =>
            setFilterStatus(e.target.value as "all" | "pending" | "graded")
          }
          className="h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
        >
          <option value="all">Semua Jawaban Esai</option>
          <option value="pending">Menunggu Koreksi</option>
          <option value="graded">Sudah Dikoreksi</option>
        </select>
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

      {loading ? (
        <div className="py-10 text-sm text-[#52645A]">
          Memuat antrean koreksi...
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#DCE5DD] rounded-md p-8 text-center text-sm text-[#52645A]">
          Tidak ada jawaban esai yang perlu dikoreksi saat ini.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const key = `${item.attempt_id}__${item.question_id}`;
            return (
              <div
                key={key}
                className="border border-[#DCE5DD] rounded-md bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DCE5DD] pb-3">
                  <div>
                    <div className="text-sm font-semibold text-[#183D30]">
                      {item.user_name}
                    </div>
                    <div className="text-xs text-[#52645A]">
                      {item.exam_title} &middot; Bobot Maksimal: {item.weight}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded ${
                      item.manual_score !== null
                        ? "bg-[#EAF0EA] text-[#24734D]"
                        : "bg-[#B7791F]/10 text-[#B7791F]"
                    }`}
                  >
                    {item.manual_score !== null
                      ? `Dinilai: ${item.manual_score}/${item.weight}`
                      : "Menunggu Koreksi"}
                  </span>
                </div>

                <div className="text-sm text-[#183D30] font-medium">
                  {item.question_text}
                </div>

                <div className="border border-[#DCE5DD] bg-[#EAF0EA]/35 rounded p-3.5 text-sm text-[#183D30] whitespace-pre-wrap">
                  {item.answer_value || (
                    <span className="italic text-[#68756C]">
                      (Peserta tidak mengisi jawaban)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-[#183D30] mb-1">
                      Nilai (0 – {item.weight})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={item.weight}
                      value={scores[key] ?? ""}
                      onChange={(e) =>
                        setScores((p) => ({ ...p, [key]: e.target.value }))
                      }
                      className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#183D30] mb-1">
                      Catatan Koreksi (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes[key] ?? ""}
                      onChange={(e) =>
                        setNotes((p) => ({ ...p, [key]: e.target.value }))
                      }
                      placeholder="Catatan singkat untuk arsip"
                      className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => saveGrade(item)}
                    className="h-10 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
                  >
                    Simpan Nilai
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
