"use client";

import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Download, Search } from "lucide-react";

interface ResultRow {
  result_id: string;
  attempt_id: string;
  user_name: string;
  username: string;
  exam_title: string;
  correct_count: number;
  wrong_count: number;
  empty_count: number;
  auto_score: number;
  manual_score: number;
  max_score: number;
  final_score: number;
  status: "pending_review" | "graded";
  submitted_at: string | null;
}

export function AdminHasilTab() {
  const [results, setResults] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/results")
      .then((r) => r.json())
      .then((d) => {
        setResults(d.results || []);
        setLoading(false);
      });
  }, []);

  const filtered = results.filter(
    (r) =>
      r.user_name.toLowerCase().includes(search.toLowerCase()) ||
      r.exam_title.toLowerCase().includes(search.toLowerCase())
  );

  function exportExcel() {
    const rows = filtered.map((r) => ({
      ID_Hasil: r.result_id,
      Nama_Peserta: r.user_name,
      Username: r.username,
      Ujian: r.exam_title,
      Benar: r.correct_count,
      Salah: r.wrong_count,
      Kosong: r.empty_count,
      Nilai_Otomatis: r.auto_score,
      Nilai_Manual: r.manual_score,
      Nilai_Akhir: r.final_score,
      Skor_Maksimal: r.max_score,
      Status: r.status === "graded" ? "Selesai" : "Menunggu Koreksi",
      Waktu_Kumpul: r.submitted_at
        ? new Date(r.submitted_at).toLocaleString("id-ID")
        : "-",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Hasil Ujian");
    XLSX.writeFile(wb, "rekap-hasil-ujian-nalar.xlsx");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Hasil Ujian
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Rekapitulasi nilai otomatis, nilai manual, dan ekspor data Excel.
          </p>
        </div>
        <button
          type="button"
          onClick={exportExcel}
          className="h-9 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download size={14} />
          Ekspor Excel
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68756C]"
        />
        <input
          type="text"
          placeholder="Cari nama peserta atau ujian..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-10 pl-9 pr-3 rounded border border-[#DCE5DD] text-sm"
        />
      </div>

      <div className="border border-[#DCE5DD] rounded-md overflow-x-auto bg-white">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#EAF0EA]/60 border-b border-[#DCE5DD] text-xs uppercase tracking-wider text-[#52645A]">
            <tr>
              <th className="px-4 py-3">Peserta</th>
              <th className="px-4 py-3">Ujian</th>
              <th className="px-4 py-3">B / S / K</th>
              <th className="px-4 py-3">Otomatis</th>
              <th className="px-4 py-3">Manual</th>
              <th className="px-4 py-3">Nilai Akhir</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#52645A]">
                  Memuat hasil ujian...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#52645A]">
                  Belum ada data hasil ujian.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.result_id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#183D30]">
                      {r.user_name}
                    </div>
                    <div className="text-xs text-[#52645A]">{r.username}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#183D30]">
                    {r.exam_title}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-[#52645A]">
                    {r.correct_count} / {r.wrong_count} / {r.empty_count}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#52645A]">
                    {r.auto_score}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#52645A]">
                    {r.manual_score}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#183D30] tabular-nums">
                    {r.final_score} / {r.max_score}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded ${
                        r.status === "graded"
                          ? "bg-[#EAF0EA] text-[#24734D]"
                          : "bg-[#B7791F]/10 text-[#B7791F]"
                      }`}
                    >
                      {r.status === "graded" ? "Final" : "Menunggu Koreksi"}
                    </span>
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
